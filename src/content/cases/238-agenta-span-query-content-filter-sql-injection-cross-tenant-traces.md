---
caseId: "238"
title: "Agenta's span-search content filter formatted the search term into SQL, letting any authenticated user read other tenants' LLM traces"
filed: "2026-12-04"
filedDisplay: "04 Dec 2026"
firstObserved: "11 Oct 2026"
severity: high
category: "Access control / cross-tenant leakage"
status: "Patched"
affectedSystems: "agenta (PyPI, Agenta-AI/agenta, <= 0.122.4; fixed in 0.122.5), POST /api/spans/query content filter"
cve: "CVE-2026-142652 (GHSA-96p7-33vc-xgf2, CWE-89, CVSS 3.1 7.7)"
readTime: "4 min read"
related: ["057", "012", "236"]
---

## Summary

Agenta, an open-source LLMOps platform for prompt management, evaluation and tracing, built the full-text `content` filter of its span query endpoint by interpolating the user's search term directly into a SQL string literal. A single quote closed the literal and the remainder of the term executed as SQL against the tracing database. Because that database holds traces for every project and tenant, any user able to search spans in their own project could read everyone else's. Fixed in 0.122.5.

## What was observed

The advisory, GHSA-96p7-33vc-xgf2, credited Lee Zhi Yang and was published on 3 Dec 2026. The underlying code change had already landed on 11 Oct 2026 in pull request #7529, framed as a correctness fix: searching for a value such as `it's here` produced invalid SQL. Release 0.122.5 followed on 12 Oct.

The defect sat in `_handle_fts_field` in `api/oss/src/dbs/postgres/tracing/utils.py`, which serves the `content` condition of `POST /api/spans/query`. The function built a Postgres full-text predicate over span attributes and span events, and in both places passed the raw value through SQLAlchemy's `text()` inside an f-string:

```python
# before 0.122.5 — value is the caller's search term
ts_query = func.websearch_to_tsquery(text("'simple'"), text(f"'{value}'"))
# a term containing ' terminates the literal; the rest is parsed as SQL
```

The project scope of the request was applied as a separate condition. Injected SQL could negate or route around it, so the query ran over the whole spans table rather than the caller's project. The endpoint returned spans, not arbitrary result sets, so extraction was blind, through boolean or timing conditions, as the advisory describes. The reachable data was the tracing store: prompts, completions, tool calls and whatever retrieved context applications had logged into span attributes. Users, API keys and secrets lived in a separate Postgres database that this query could not reach.

The precondition was an authenticated account with span-read rights in any project. On a shared deployment that is the lowest tier of access, and the data on the other side of the boundary is the most sensitive content an LLM application produces. The severity here matches the CVSS rating.

The same pull request applied identical treatment to the folder query's `prefix` and `prefixes` filters, which had been formatted into an `ltree` cast the same way. The advisory scoped the vulnerability to the content filter.

## Mitigation

Upgrade Agenta to 0.122.5 or later. The fix passes the search term to `websearch_to_tsquery` as a bound parameter, and a regression test asserts that values containing quotes, `--`, `%` and `:name` never appear in the compiled SQL text. The advisory lists no workaround; self-hosted operators can limit the blast radius by running the API under a non-superuser database role scoped to the Agenta databases only.

Observability stores for LLM applications concentrate prompts, model output and retrieved documents from every tenant in one table, and tenant isolation there is usually a single `WHERE project_id =` clause. Any string concatenation that shares a statement with that clause is a tenant boundary waiting to be negated.
