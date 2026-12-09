---
caseId: "244"
title: "vLLM's multimodal SHM cache trusted caller-supplied address and monotonic_id pairs, letting a forged handle reach pickle.loads() in the worker"
filed: "2026-12-09"
filedDisplay: "09 Dec 2026"
firstObserved: "20 Oct 2026"
severity: medium
category: "Configuration / default-settings failure"
status: "Patched"
affectedSystems: "vLLM (versions before 0.32.0; confirmed on 0.25.1) with the multimodal processor cache set to shared memory (--mm-processor-cache-type shm)"
cve: "CVE-2026-115912 (GHSA-6757-hggm-hp2w, PYSEC-2026-4345, CWE-502; advisory body scores CVSS 3.1 8.8, the advisory metadata 7.5)"
readTime: "4 min read"
related: ["168", "152", "163"]
---

## Summary

When vLLM's multimodal processor cache was backed by shared memory, a cached item was referenced by an `(address, monotonic_id)` pair, and the worker dereferenced any such pair it was handed without checking who issued it or which cache key it belonged to. The public scale-out route accepted caller-supplied `features.kwargs_data` and forwarded it to the engine with the handles intact. The SHM deserializer called `pickle.loads()` on chunks tagged as bytes, so an authenticated caller who could stage bytes in shared memory and then point a forged handle at them obtained Python execution in the worker. The flaw did not require `VLLM_ALLOW_INSECURE_SERIALIZATION=1`. It was fixed in vLLM 0.32.0.

## What was observed

GHSA-6757-hggm-hp2w was published on 20 Oct 2026 and the CVE record on 28 Oct 2026. The finding was reported by Patch the Planet, a Trail of Bits and OpenAI collaboration, and the advisory states it was found with GPT-5.5-Cyber. The fix landed in PR #59357.

The advisory traced the path through three files. `vllm/entrypoints/scale_out/token_in_token_out/serving.py` decoded public `kwargs_data` without authenticating any SHM handle inside it. `get_and_update_item` in `vllm/multimodal/cache.py` dereferenced the supplied pair as if the server had issued it. `deserialize` in `vllm/distributed/device_communicators/shm_object_storage.py` then unpickled the bytes found at that location.

The handle carried authority it had never been granted. Nothing bound an address to the request, the cache key or the issuing process, so possession of a well-formed pair was treated as the right to read and deserialize that region of shared memory. The project's opt-in for unsafe deserialization, `VLLM_ALLOW_INSECURE_SERIALIZATION`, did not need to be set for this path to unpickle.

```
# reported proof sequence (benign marker payload)
# 1. POST /v1/chat/completions/render  -> obtain a valid feature envelope
# 2. POST /v1/chat/completions         -> stage attacker bytes into the SHM ring
# 3. POST /inference/v1/generate       -> submit envelope with forged (address, monotonic_id)
#    worker: cache lookup -> shm deserialize -> pickle.loads(attacker bytes)
```

The proof used a harmless marker gadget. After the forged request, the EngineCore health endpoint dropped from 200 to 503.

The advisory is internally inconsistent on scoring: its description gives CVSS 3.1 8.8 with low attack complexity, while its metadata shows 7.5 with high attack complexity. This file rates the case medium. The SHM cache type is an explicit operator choice, and the advisory does not state that it is the default, which narrows exposure below a stock deployment. Where it was enabled, the result was arbitrary code in the worker process that holds every tenant's prompts, multimodal inputs and outputs, reachable by any API key holder.

## Mitigation

Upgrade to vLLM 0.32.0 or later. On older versions, do not run `--mm-processor-cache-type shm` on any server whose API is reachable by callers outside a single trust domain; use a cache type that does not place items in shared memory, and do not expose the `/inference/v1/generate` scale-out route to untrusted clients.

The remediation proposed in the advisory describes the general fix: SHM handles become server-issued capabilities, HMAC-signed over cache key, address and monotonic ID, with the secret rotated whenever the cache is cleared, and validated both at the public boundary and again in the worker before any dereference. A pointer that crosses a trust boundary is an object reference, and an object reference that the caller can write is an access-control decision the server has handed to the caller.
