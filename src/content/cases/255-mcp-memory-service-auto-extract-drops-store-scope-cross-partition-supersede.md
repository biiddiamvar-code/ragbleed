---
caseId: "255"
title: "mcp-memory-service checked the store grant on memory_store but dropped the store argument on the auto-extract path, so a credential scoped to one store could insert and supersede memories in the default partition"
filed: "2026-12-15"
filedDisplay: "15 Dec 2026"
firstObserved: "20 Nov 2026"
severity: medium
category: "Access control / cross-tenant leakage"
status: "Patched"
affectedSystems: "mcp-memory-service (PyPI, doobidoo/mcp-memory-service, >=12.4.0, <=12.10.0; fixed in 12.11.0), store-scoped write credentials with auto_extract enabled per call or via MCP_AUTO_EXTRACT_DEFAULT"
cve: "CVE-2026-151186 (GHSA-989p-hfjf-q97q, CWE-863, CVSS 3.1 7.1)"
readTime: "4 min read"
related: ["076", "148", "131"]
---

## Summary

mcp-memory-service is a semantic memory layer that agents read from and write to over MCP, with memories partitioned into named stores and credentials that can be scoped to individual stores. The transport-level scope gate correctly limited a `write:<store>` holder to that store on `memory_store`, but when auto-extraction was enabled the handler invoked the capture pipeline without passing the store. Every downstream call fell back to its default argument, `"default"`, so extracted memories were written to, and existing memories superseded in, a partition the credential was never granted.

## What was observed

The maintainer published GHSA-989p-hfjf-q97q on 20 Nov 2026, crediting RISCON-Labs, with the fix in 12.11.0. CVE-2026-151186 was published on 14 Dec 2026.

In the affected versions, `handle_store_memory` called `AutoCaptureService.capture()` with the content but not the target store. From there the store value was lost at each step: `_try_evolve` retrieved candidate memories from the default partition, `MemoryService.evolve_memory` superseded the matching default-partition memory and wrote its replacement there, and when nothing matched, `store_memory` inserted the new memories with its default store argument. The NLI contradiction check, `detect_contradictions_nli`, was called without the store both in `handle_store_memory` and in `_run_on_store_checks`.

```
# shape of the defect (illustrative)
# gate:    scope "write:projectA" permits memory_store(store="projectA")  -> pass
# handler: AutoCaptureService.capture(content)        # store not passed
#          -> _try_evolve()       searches "default"
#          -> evolve_memory()     supersedes a "default" row
#          -> store_memory(..., store="default")      # fallback
```

The advisory's proof of concept seeded active memories in the default and `projectB` partitions, issued a credential holding only `read:projectA write:projectA`, and called `memory_store` with `store` set to `projectA`, `auto_extract` true, and content semantically close to a default-partition memory. On unpatched versions the default row was superseded or new auto-capture rows landed in default; the patched version left both partitions untouched. The advisory notes that on backends where retrieval is unscoped by default, supersession could reach across partitions.

Impact was on integrity, with a lesser availability effect: superseded memories dropped out of default active retrieval, and attacker-chosen content was placed where agents holding broader grants would later retrieve it as their own memory. No confidentiality impact was reported. Exploitation required an authenticated store-scoped credential and the ability to trigger auto-extract, either per call or through the `MCP_AUTO_EXTRACT_DEFAULT` server setting. This case is rated medium rather than following the advisory's High score: it requires a valid credential, applies only to deployments that partition memory by store and issue scoped grants, and discloses nothing.

## Mitigation

Upgrade mcp-memory-service to 12.11.0 or later. The fix threads `store` through `evolve_memory`, `_try_evolve`, `AutoCaptureService.capture`, `detect_contradictions_nli` and both handlers, and fails closed on backends that cannot scope hash lookups by store when a non-default store is requested. Until upgraded, disable `MCP_AUTO_EXTRACT_DEFAULT` and treat store-scoped write grants as global write grants. Deployments that relied on store scoping should review recent supersessions in the default partition.

Agent memory is a retrieval corpus, and a write into it is an indirect-injection channel for every agent that later recalls from it. A partition boundary enforced at the API entry point and then carried through secondary code paths by convenience defaults holds only on the paths someone remembered to thread it through.
