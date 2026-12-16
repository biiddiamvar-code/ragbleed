---
caseId: "257"
title: "vLLM's RMSNorm, FP8 layer-norm and AllSpark GEMM kernels computed row offsets in 32-bit arithmetic, so a batch past 2^32 elements wrapped one request's reads and writes onto another user's hidden states"
filed: "2026-12-16"
filedDisplay: "16 Dec 2026"
firstObserved: "20 Aug 2026"
severity: medium
category: "Access control / cross-tenant leakage"
status: "Patched"
affectedSystems: "vLLM (>=0.0.1, <0.35.0; verified on 0.27.1), rms_norm and layer-norm quantization kernels on essentially all serving paths, and the AllSpark W8A16 GEMM backend"
cve: "No CVE assigned as of writing; tracked as GHSA-mcj5-2fwq-8jq4 (CVSS 3.1 5.3); same pattern as CVE-2026-73558 (GHSA-7m6h-x95x-82q5)"
readTime: "4 min read"
related: ["113", "208", "243"]
---

## Summary

vLLM's CUDA normalization kernels located each token's row in the batch buffer by multiplying the block index by the hidden size in 32-bit unsigned arithmetic. When the number of tokens in a batch multiplied by the hidden size reached 2^32, the product wrapped, and kernel blocks read and wrote the rows of other requests in the same batch. This was the same flaw already fixed in the activation kernel in vLLM 0.27.0 (case 113). It remained in other kernels that run on nearly every inference path.

## What was observed

The vLLM maintainers published GHSA-mcj5-2fwq-8jq4 on 8 Dec 2026 together with the vLLM 0.35.0 release, crediting kexinoh and jperezdealgaba. The fix, pull request #53131, was opened on 20 Aug 2026 and merged on 21 Nov 2026. The advisory states that the original report verified the issue on vLLM 0.27.1. That release already contained the activation-kernel fix, so this was a separate exposure and not a regression.

The normalization kernels are launched with one CUDA block per token row. Each block found its row with expressions such as `out + blockIdx.x * hidden_size` and `residual[blockIdx.x * hidden_size + ...]`. CUDA's `blockIdx.x` is a 32-bit unsigned integer, so the multiplication was done in 32 bits and wrapped at 2^32. With a hidden size of 8192, that happens at about 524,288 tokens in one kernel launch.

```
// before (rms_norm_kernel and siblings)
scalar_t* out_row = out + blockIdx.x * hidden_size;   // 32-bit product, wraps at 2^32

// after (PR #53131)
const int64_t token_idx = blockIdx.x;
scalar_t* out_row = out + token_idx * hidden_size;    // 64-bit product
```

The fix pull request lists the affected kernels as `rms_norm_kernel` (marked confirmed exploitable with a proof of concept), the FP8 `rms_norm_static_fp8_quant_kernel` and `fused_add_rms_norm_static_fp8_quant_kernel`, the MoE `moeSoftmax`, `moeSigmoid` and `moeTopK` routing kernels, and the AllSpark W8A16 GEMM tiles. The advisory notes that the RMSNorm code exists in supported serving paths going back to vLLM 0.0.1, which is why the affected range starts there. AllSpark was later removed from the codebase entirely.

Because continuous batching puts requests from unrelated callers into the same forward pass, a wrapped offset pointed at another user's hidden state rather than at unused memory. The kernel had no bounds check to catch it. A block whose offset wrapped read another request's activations as its input, or wrote its normalized output over another request's row. As a result, one caller's prompt could shape what another caller was generating. The advisory scores this CVSS 3.1 5.3 with high attack complexity and user interaction required. The trigger depends on the total token count in a single launch, so a deployment's exposure scales with how many tokens its scheduler packs into one batch and with the model's hidden size.

This site rates the mechanism medium, consistent with case 113. The leak crosses tenant boundaries on a default execution path. However, the attacker cannot choose which co-batched request their rows overlap, and the batch has to be large enough to cross the 2^32 threshold.

## Mitigation

Upgrade vLLM to 0.35.0 or later, which widens the row-offset arithmetic to 64 bits in all of the listed kernels. Until then, operators serving mutually untrusted tenants from one engine can keep the product of the scheduler's maximum batched-token budget and the model's hidden size below 2^32, or run a separate engine for each tenant.

The first fix patched only the kernel named in the report, and the same multiplication remained in the kernels beside it. When a report identifies a bug class rather than a one-off mistake, the fix needs a search of the entire codebase for that pattern.
