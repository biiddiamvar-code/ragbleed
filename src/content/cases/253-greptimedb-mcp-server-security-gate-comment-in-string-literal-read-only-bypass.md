---
caseId: "253"
title: "greptimedb-mcp-server stripped SQL comments with quote-unaware regexes before checking for writes, so a comment marker inside a string literal hid stacked INSERT and DROP statements from its read-only gate"
filed: "2026-12-13"
filedDisplay: "13 Dec 2026"
firstObserved: "02 Dec 2026"
severity: medium
category: "Prompt injection (direct or indirect)"
status: "Patched"
affectedSystems: "greptimedb-mcp-server (PyPI, GreptimeTeam/greptimedb-mcp-server, <=0.6.1; fixed in 0.6.2), default read-only mode"
cve: "CVE-2026-144452 (GHSA-v2wh-92mj-qxq7, CWE-184 / CWE-863, CVSS 3.1 6.8, CVSS 4.0 6.1)"
readTime: "4 min read"
related: ["140", "159", "014"]
---

## Summary

greptimedb-mcp-server gives AI assistants SQL, TQL and PromQL access to GreptimeDB and runs read-only by default, enforced by an application-level `security_gate()`. The gate removed `--` and `/* */` comments with regular expressions that did not track quoting, scanned the remaining text for write keywords, then executed the original, unmodified query. A comment marker placed inside a string literal caused the gate to discard everything after it, including stacked write statements, which GreptimeDB then executed.

## What was observed

The maintainers published GHSA-v2wh-92mj-qxq7 on 2 Dec 2026, crediting Dilanka Kaushal Hewage (r3vpwnx); VulnCheck assigned CVE-2026-144452 on 3 Dec. The fix shipped in 0.6.2 via pull request #57.

In 0.6.1, `security_gate()` in `utils.py` normalized the query by deleting anything matching the line-comment and block-comment patterns, then searched the normalized text for DROP, DELETE, INSERT, UPDATE and similar keywords and for semicolon-separated forbidden statements. Because the regexes had no notion of string literals, the sequence `--` inside quotes was treated as the start of a real comment.

```
-- shape of the bypass (illustrative)
-- SELECT '<text containing -- >' ;  INSERT ... ;  DROP TABLE ...
--         ^ gate deletes from here to end of line
-- gate sees:  SELECT '<text containing
-- database receives: all three statements
```

The check and the execution operated on different strings. The gate passed the truncated text; `execute_sql` sent the original. In the advisory's proof of concept against GreptimeDB v1.3.1 with `allow_write` false, the inserted row was written and the target table was dropped. The tool returned a "MySQL Connection not available" error only because the trailing result sets were never consumed, after the writes had already landed. The same truncation applied to `/*` inside a literal. A control query with the marker replaced by ordinary text was rejected, confirming the gate itself worked when not misled.

Impact was limited to integrity and availability; the flaw disclosed nothing the read-only path could not already read. It required the database account behind the MCP server to hold write privileges, which the advisory notes is the case for a default standalone GreptimeDB with no authentication configured. The realistic delivery is indirect prompt injection: GreptimeDB stores logs, metrics and traces, much of it written by external parties, and an assistant analyzing those rows can be steered into issuing a crafted query through `execute_sql`.

## Mitigation

Upgrade greptimedb-mcp-server to 0.6.2 or later. Independently of the version, connect the server with a GreptimeDB user configured through the static user provider with `readonly` permission, as the project's README already recommends; the database then refuses writes regardless of what the gate admits.

Keyword filters on SQL text are not an authorization layer. A gate that rewrites a query before inspecting it, then executes something other than what it inspected, validates a document the database never sees. Read-only guarantees for agent database access belong in the database's own permission model, with application-side checks treated as defence in depth and, where kept, built on a real lexer that rejects multi-statement input outright.
