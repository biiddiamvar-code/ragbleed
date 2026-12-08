---
caseId: "243"
title: "vLLM's suffix speculative decoding drafted from one corpus of finished responses shared across tenants, and lossy verifiers could commit those drafts into another tenant's output"
filed: "2026-12-09"
filedDisplay: "09 Dec 2026"
firstObserved: "09 Nov 2026"
severity: medium
category: "Access control / cross-tenant leakage"
status: "Disclosed, patch guidance pending"
affectedSystems: "vLLM (through 0.34.0 per the CVE record; reproduced on 0.31.0), V2 GPU model runner with speculative method=\"suffix\", the cross-request suffix corpus enabled (the default for that method), and rejection_sample_method=\"fly\" or \"synthetic\""
cve: "CVE-2026-144770 (CWE-200 / CWE-668; CVSS 3.1 4.3)"
readTime: "4 min read"
related: ["195", "151", "236"]
---

## Summary

vLLM's V2 GPU `SuffixSpeculator` kept the tail of every finished request's prompt and its full response in a single device-resident corpus and drafted later requests' tokens from it. The corpus was not partitioned by `cache_salt` or LoRA adapter. Under the default lossless verifier those drafts cannot change output, but with the opt-in lossy verifiers `fly` or `synthetic`, rejected draft tokens could be committed, placing one tenant's response text in another tenant's output. The mechanism comes from the reporter's analysis and reproduction; maintainers had not confirmed it, and no fix had merged, at the time of filing.

## What was observed

Issue #66629, "Cross-Request Prompt Leakage in vLLM Suffix Speculative Decoding," was opened on 9 Nov 2026 against vLLM 0.31.0. CVE-2026-144770 was published on 4 Dec 2026 through VulDB, citing the issue and fix PR #66658. The CVE record names `SuffixSpeculator` in `vllm/v1/worker/gpu/spec_decode/suffix/speculator.py` and lists versions through 0.34.0.

According to the report, finished requests were appended to a shared corpus (default `suffix_decoding_corpus_tokens = 1 << 20`) indexed by 2- and 4-token hashes with no namespace component. A later request whose trailing tokens matched an indexed entry drafted continuations from it, and a longer corpus match took priority over the request's own history. The worker never received `cache_salt` or the adapter ID, so tenant separation enforced elsewhere in vLLM's caches did not apply here.

The corpus was not a leak on its own. vLLM's documentation stated that drafts never change the output distribution, which holds under lossless rejection sampling. `SpeculativeConfig` nonetheless accepted `method="suffix"` together with two lossy verifiers without warning. The report described `fly` committing a rejected draft token when the following window of drafts was accepted at a high-entropy position, and `synthetic` accepting drafts at a fixed probability independent of the target model.

```
# reported sequence, shared corpus + rejection_sample_method="fly"
# tenant A completes a templated reply containing a private value -> corpus
# tenant B reaches the same template prefix -> corpus drafts A's value tokens
# target rejects the first value token but is uncertain there,
#   then agrees with the template tokens that follow
# FLy accepts the window and emits A's tokens in B's stream
```

The reporter stated that the leaked tokens appeared in the visible output, not only as a timing signal, and that it held across distinct `cache_salt` values and distinct LoRA adapters. The root-cause write-up was disclosed as AI-assisted, and its author asked that it be treated as a suggestion. PR #66658 included a before-and-after reproduction. No maintainer comment confirming or disputing the analysis appeared on the issue or the PR as of filing.

The CVE carries CVSS 4.3. This file rates it medium: the trigger required an opt-in lossy verifier, which is an uncommon configuration, but where it held, the data exposed was other tenants' generated content, and the reported mechanism required nothing from the attacker beyond sending prompts that reach a shared template prefix.

## Mitigation

No patched release existed at filing. Do not combine `method="suffix"` with `rejection_sample_method="fly"` or `"synthetic"` on any server that handles requests from more than one trust domain. Either use a lossless verifier (`standard` or `block`) or disable the cross-request corpus by setting `suffix_decoding_corpus_tokens` or `suffix_decoding_max_cached_requests` to 0. PR #66658, open at filing, adds a config-time `ValueError` for exactly that combination; a follow-up, PR #71053, proposes scoping the corpus per tenant.

The broader point concerns where isolation is enforced. vLLM salted its prefix cache per tenant, but a second cache of past outputs, added for speed, did not inherit that key. Every cache that stores one request's tokens and serves them to another is a tenant boundary, whether or not it was built as one, and its safety cannot rest on a verifier that the operator is allowed to make lossy.
