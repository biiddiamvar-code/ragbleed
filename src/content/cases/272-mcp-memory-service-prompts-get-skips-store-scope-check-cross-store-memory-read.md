---
caseId: "272"
title: "mcp-memory-service enforced store-scoped tokens on tool calls and resource reads but not on prompts/get, so a token limited to one store could export memories from others"
filed: "2026-12-26"
filedDisplay: "26 Dec 2026"
firstObserved: "13 Nov 2026"
severity: medium
category: "Access control / cross-tenant leakage"
status: "Patched"
affectedSystems: "mcp-memory-service (PyPI, doobidoo/mcp-memory-service, >=12.4.0, <12.9.0) over Streamable HTTP or SSE, with OAuth tokens scoped to individual stores"
cve: "CVE-2026-157290 (GHSA-wpp8-2qcw-x4pc, CWE-862, CVSS 4.0 7.1)"
readTime: "4 min read"
related: ["255", "267", "131"]
---

## Summary

mcp-memory-service partitions agent memory into named stores and can issue OAuth tokens limited to one of them. The server checked that limit when a client called a tool or read a resource. It did not check it when a client requested a prompt, although several of its prompts read memories and return them. A token for one store could therefore retrieve memories from others. The flaw was fixed in 12.9.0.

## What was observed

The fix shipped on 13 Nov 2026. VulnCheck published the CVE record on 22 Dec 2026, crediting NotAFlightRisk and Henry Krupp. The GitHub advisory page could not be retrieved for this file; the mechanism below was confirmed by comparing the published 12.8.0 and 12.9.0 packages.

MCP servers expose three kinds of object: tools, resources and prompts. A prompt is usually a text template. In this server, four of the five prompts query the memory store and place the result in the returned message. In 12.8.0, the three request paths were guarded as follows:

```python
# server_impl.py, 12.8.0 (abridged)
# tools/call      -> checks the token's grant on the target store
# resources/read  -> requires a global "read" scope
# prompts/get     -> no read-scope check
```

What a caller received depended on the prompt:

- `knowledge_export` returned full memory content. When its `filter` argument contained a comma, the value was treated as a list of tags and passed to `search_by_tag()`. In the default SQLite backend that query has no store condition, so it matched memories in every store.
- `memory_analysis` used the same tag search, but returned only counts of tags and memory types.
- `memory_review` returned memory content, and `memory_cleanup` returned a count of likely duplicates. In the default backend, the calls they rely on read the `default` store.

The widest exposure therefore required the caller to know or guess a tag in use. No tag was needed to read recent memories from the `default` store: `knowledge_export` with no filter returned up to 100 of them.

The fifth prompt, `learning_session`, writes a memory. It already carried its own write-scope check, added for an earlier advisory. The read side of the same handler had not been given an equivalent.

Exploitation required a valid token and a deployment that used per-store scopes to separate users or projects. Servers with a single store, and clients connected over stdio, were not exposed. This file rates the case medium on those conditions, below the High score in the CVE record. The flaw did not allow memories to be changed.

## Mitigation

Upgrade to 12.9.0 or later. Requests to `prompts/get` now require a global `read` scope, the rule already applied to resources. Store-scoped tokens are refused with `insufficient_scope`, so clients that used prompts with such tokens will stop working. Version 12.11.0 is the better minimum, because it also fixes the store-confinement flaw in case 255.

Until the upgrade, do not treat a `read:<store>` token as confined to its store. Issue tokens only to clients that may read all stores, or run a separate instance for each trust boundary.

Teams that relied on store scoping should assume that any holder of a scoped token could have read the `default` store, and could have searched the others by tag. If secrets were stored as memories, rotate them.

Other MCP servers deserve the same check. Prompts are easily taken for static text and left out of an authorization review. A prompt that queries data is a read endpoint and needs the same check as one.
