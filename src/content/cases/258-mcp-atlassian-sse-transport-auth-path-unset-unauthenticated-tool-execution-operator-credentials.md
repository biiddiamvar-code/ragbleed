---
caseId: "258"
title: "mcp-atlassian recorded its authentication path only for streamable-http, so under the SSE transport the auth middleware never matched /sse or /messages and anonymous requests reached Jira and Confluence tools"
filed: "2026-12-17"
filedDisplay: "17 Dec 2026"
firstObserved: "19 Aug 2026"
severity: medium
category: "Access control / cross-tenant leakage"
status: "Patched"
affectedSystems: "mcp-atlassian (<0.23.1 per the project advisory; the CVE record gives >=0.22.0, <0.23.1), SSE transport only; the 0.23.1 gate was incomplete until 0.24.1"
cve: "CVE-2026-152979 (GHSA-5j8j-256g-vvp5, CVSS 3.1 10.0); incomplete-fix follow-up GHSA-2w5r-h8v2-c9cx (CVE-2026-152951)"
readTime: "4 min read"
related: ["018", "110", "150"]
---

## Summary

mcp-atlassian's `UserTokenMiddleware` decided whether to authenticate a request by comparing its path against the server's MCP endpoint. That endpoint was recorded only when the server ran with the streamable-http transport. Under `--transport sse`, the middleware kept comparing against the default `/mcp`, while SSE traffic arrived on `/sse` and `/messages/`. Authentication and the 401 rejection were skipped for every SSE request, and tool calls reached their handlers with no user identity attached.

## What was observed

The maintainer published GHSA-5j8j-256g-vvp5 on 19 Aug 2026 alongside release 0.23.1, crediting hypnguyen1209. The advisory listed CWE-306. VulnCheck assigned CVE-2026-152979 on 15 Dec 2026. The CVE record gives the affected range as 0.22.0 up to 0.23.1 and the weakness as CWE-288. The project advisory lists all versions through 0.23.0.

The middleware was meant to read per-request Atlassian credentials from the `Authorization` and `X-Atlassian-*` headers, and to reject requests to the MCP endpoint that carried none. Both steps were gated on a path match. Because the auth-path bookkeeping was populated only by the streamable-http startup branch, no SSE path ever matched. The middleware did not just let SSE requests through. It also dropped any credentials a legitimate client had sent, so even authenticated users reached the tools without an identity.

```
# streamable-http: auth path set to the mounted endpoint  -> check runs
# sse:             auth path left at default "/mcp"
#                  traffic arrives on "/sse" and "/messages/" -> no match
#                  -> headers not read, 401 not raised, tool handler runs
```

What an anonymous caller could do depended on one setting. With defaults, the tool call failed for lack of credentials and returned an error, with some information disclosure. With `ALLOW_GLOBAL_CRED_FALLBACK=true`, which the project documents for single-user deployments, the handler fell back to the operator's Jira and Confluence credentials from environment variables. In that configuration, any network caller could search, read, create and delete content in the operator's Atlassian tenant. The advisory also reported local file reads inside the container. The shipped Docker image and Helm chart exposed the port by default.

The 0.23.1 fix was itself incomplete. GHSA-2w5r-h8v2-c9cx, published 8 Nov 2026, reported that the new gate checked only the exact pairs `GET /sse` and `POST /messages`. FastMCP mounts the message endpoint as a Starlette `Mount` that accepts any method and sub-path, and Starlette also answers `HEAD` on the SSE route, so requests outside those pairs still skipped the 401. The gate also checked only that a token was present, not that it was valid. The advisory added that the original fix had been committed only to `release/v0.23.1`, not to `main`. Both gaps were closed in 0.24.1.

This site rates the mechanism medium rather than following the 10.0 headline. The bypass worked on the default SSE transport, but reaching the operator's Atlassian data required the non-default credential fallback. Where the fallback was on, the exposure was the operator's whole Jira and Confluence tenant, read and write.

## Mitigation

Upgrade mcp-atlassian to 0.24.1 or later. 0.23.1 alone does not close the SSE path. Until then, run with `--transport streamable-http`, or put the SSE endpoint behind an authenticating reverse proxy, and leave `ALLOW_GLOBAL_CRED_FALLBACK` unset on any server reachable by more than one user. Note that CVE-2026-152966, also fixed in 0.24.1, affects both HTTP transports, so switching transports is not a complete workaround on older versions.

An authentication check gated on a path match fails open for every path it does not know about. The check should reject by default and opt routes out explicitly, and the regression test for it should run under every transport the server ships.
