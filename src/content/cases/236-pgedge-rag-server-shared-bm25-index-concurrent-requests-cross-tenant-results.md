---
caseId: "236"
title: "pgEdge RAG Server rebuilt one shared BM25 keyword index per request under separate locks, letting concurrent queries search a corpus filtered for another caller"
filed: "2026-12-03"
filedDisplay: "03 Dec 2026"
firstObserved: "03 Sep 2026"
severity: high
category: "Access control / cross-tenant leakage"
status: "Patched"
affectedSystems: "github.com/pgEdge/pgedge-rag-server (Go module, v1.0.0 and all 1.0.0 alpha/beta pre-releases; fixed in 2.0.0 / pseudo-version 1.0.1-0.20260729020411-a09d4872356b); deployments with hybrid search enabled, the default"
cve: "CVE-2026-125325 (GHSA-w437-9mwm-j6vq, CWE-362 / CWE-488, CVSS 3.1 5.9)"
readTime: "3 min read"
related: ["214", "182", "208"]
---

## Summary

pgEdge RAG Server held the BM25 keyword index for hybrid search as a single object per pipeline, shared by every request. Each query cleared it, refilled it from its own filtered corpus and searched it, taking a separate lock for each step. Under ordinary concurrent load the steps of different requests interleaved, and a search could run against documents loaded under another request's filter. Fixed in 2.0.0.

## What was observed

pgEdge published GHSA-w437-9mwm-j6vq on 3 Sep 2026; the GitHub-reviewed advisory and CVE-2026-125325 followed on 12 Nov 2026. The fix, PR #44, was merged on 29 Jul 2026 together with a bound on the same corpus read, filed separately as GHSA-5qg5-rgp6-j5m5.

The defect was a check-then-act race on shared state. Each of the three operations was individually synchronized; the sequence was not.

```
# one index object per pipeline, three separately locked steps per request
req A (filter tenant=a): clear(idx)  -> fill(idx, docs_a) ...............  search(idx)
req B (filter tenant=b):                      clear(idx) -> fill(idx, docs_b)
# A's keyword search now ranks tenant b's documents and returns them to A
```

Applications that passed a customer or tenant identifier as a search filter relied on that filter to separate data. The race defeated it without injection or malformed input; the advisory stated that normal load was enough. The query endpoint in affected versions was unauthenticated, with middleware applying only logging, panic recovery and optional CORS, so both the caller whose documents leaked and the caller receiving them could be anonymous. The fix PR noted that hybrid search was on by default and that no request could opt out of it before the change.

The advisory also stated that affected responses could not be identified from the server's own logs, so no retrospective check exists.

The published CVSS score is 5.9, driven by high attack complexity. This file rates the issue high: the configuration was the default, the data exposed was retrieved documents from other tenants, and the precondition for the race was concurrent traffic rather than attacker skill.

## Mitigation

Upgrade pgedge-rag-server to 2.0.0 or later; the index is now built per request, and the regression is pinned by `TestSearch_ConcurrentRequestsDoNotShareKeywordIndex`. Where an upgrade is not immediate, set `hybrid_enabled: false` on the pipeline to skip the keyword arm and its shared index. Applications that scoped tenants by filter on an affected version should treat any response served under concurrent load as possibly containing another tenant's documents. Request-scoped retrieval state belongs to the request; a lock on each step does not make the sequence atomic.
