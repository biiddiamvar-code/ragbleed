---
caseId: "242"
title: "pgEdge RAG Server read the full filtered corpus and rebuilt its BM25 index on every unauthenticated query, letting cheap requests drive database and CPU cost proportional to corpus size"
filed: "2026-12-09"
filedDisplay: "09 Dec 2026"
firstObserved: "29 Jul 2026"
severity: medium
category: "Denial of service / resource exhaustion"
status: "Patched"
affectedSystems: "github.com/pgEdge/pgedge-rag-server (Go module, v1.0.0 and all 1.0.0 alpha/beta pre-releases; fixed in 2.0.0 / pseudo-version 1.0.1-0.20260729020411-a09d4872356b); deployments with hybrid search enabled, the default"
cve: "CVE-2026-125327 (GHSA-5qg5-rgp6-j5m5 / GO-2026-6971; CWE-405 / CWE-770; CVSS 3.1 7.5)"
readTime: "3 min read"
related: ["236", "214", "179"]
---

## Summary

pgEdge RAG Server's keyword-search arm loaded every document matching a pipeline's filter, with no row limit, and rebuilt an in-memory BM25 index from them on each query. Hybrid search was enabled by default and the query endpoint carried no authentication or rate limiting, so the cost of a single anonymous request scaled with table size rather than with the number of results returned. Fixed in 2.0.0.

## What was observed

The fix landed in PR #44 on 29 Jul 2026, the same change that closed the shared-index race filed as case 236. The GitHub-reviewed advisory GHSA-5qg5-rgp6-j5m5 and CVE-2026-125327 were published on 12 Nov 2026.

The advisory located the defect in three places. The corpus query in `internal/database/search.go` had no `LIMIT`, and `FetchDocuments` accepted no limit parameter at all. `HybridEnabled` defaulted to true in `internal/config/loader.go`, and the setting was per pipeline, so a caller could not opt out of the keyword arm. The middleware in `internal/server/middleware.go` applied logging, panic recovery and optional CORS, and nothing else.

```
# per query, hybrid path (pre-2.0.0)
docs = SELECT ... FROM corpus WHERE <pipeline filter>   -- no LIMIT
idx  = build_bm25(docs)                                  -- rebuilt from scratch
hits = idx.search(query)                                 -- top-k discarded the rest
```

The work per request was therefore a full scan of the filtered corpus, a transfer of every matching row to the server, and an index build over all of it, regardless of how few results the caller asked for. The advisory stated that inexpensive repeated requests from an unauthenticated caller could exhaust database and server resources, and that larger corpora were more exposed. Impact was limited to availability; no data was disclosed through this path.

The published CVSS score is 7.5. This file rates the issue medium: the configuration was the default and the endpoint was anonymous, but the consequence was degraded or denied service, with no confidentiality or integrity impact.

## Mitigation

Upgrade pgedge-rag-server to 2.0.0 or later. The release adds a per-pipeline `search.bm25_max_documents` setting, defaulting to 10000, applied as a parameterized `LIMIT`; non-positive values are rejected at config load, and queries that reach the cap are logged. A request field, `disable_hybrid`, lets callers skip the keyword arm but cannot enable it. The advisory warned that a cap well below corpus size silently reduces keyword recall, so operators should size it against their own corpus rather than accept the default.

Where an upgrade is not immediate, place the server behind an authenticating, rate-limiting reverse proxy, or set `hybrid_enabled: false` per pipeline at the cost of keyword recall. Neither replaces the upgrade. A retrieval endpoint whose cost is set by corpus size, not by the request, hands its capacity budget to whoever can reach it.
