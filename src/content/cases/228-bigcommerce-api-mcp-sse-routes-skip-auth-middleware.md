---
caseId: "228"
title: "bigcommerce-api-mcp wired its token check only into the /mcp route, leaving the SSE /sse and /messages routes open to unauthenticated tool calls under the operator's store key"
filed: "2026-11-28"
filedDisplay: "28 Nov 2026"
firstObserved: "02 Oct 2026"
severity: medium
category: "Access control / cross-tenant leakage"
status: "Patched"
affectedSystems: "bigcommerce-api-mcp (isaacgounton/bigcommerce-api-mcp, <= 1.0.0) in SSE transport mode with MCP_AUTH_TOKEN set; fixed in 1.0.1"
cve: "CVE-2026-138034 (GHSA-q9p3-23c9-686x, CWE-306, CVSS 3.1 7.5)"
readTime: "3 min read"
related: ["220", "216", "229"]
---

## Summary

bigcommerce-api-mcp, an MCP server that exposes BigCommerce store data as tools, offered an `MCP_AUTH_TOKEN` setting to protect its HTTP endpoints but attached the checking middleware to only one of its two transports. The streamable-HTTP `/mcp` route enforced the token; the SSE `/sse` and `/messages` routes did not. Any client that could reach the port could open an SSE session and call the server's tools, which ran with the operator's BigCommerce API key. Version 1.0.1 applies the middleware to both routes and binds to loopback by default.

## What was observed

The maintainer published GHSA-q9p3-23c9-686x on 2 Oct 2026, crediting Syed Anas Mohiuddin; VulnCheck assigned CVE-2026-138034 and published the record on 27 Nov 2026. The advisory stated the defect in one sentence: "The `authenticateRequest` middleware was only wired into the streamable-HTTP `/mcp` route." In SSE mode, the server registered `/sse` and `/messages` without it, and it bound to all network interfaces by default.

The exploit path required no credential at any step. A `GET /sse` returned a session identifier; JSON-RPC `tools/call` requests posted to `/messages` with that identifier reached the tool handlers directly. Those handlers called the BigCommerce API with the server's own `BIGCOMMERCE_API_KEY`.

```
# SSE mode, MCP_AUTH_TOKEN set, server reachable on the network
GET  /sse                       -> session id   (authenticateRequest never runs)
POST /messages?sessionId=<id>   tools/call get_all_customers
                                -> customer records via the operator's store key
# POST /mcp without the token   -> rejected
```

At the time of disclosure the registered tools were read-only: `get_all_products`, `get_all_orders` and `get_all_customers`. No write capability was exposed, but the reachable data included order history and customer records.

The advisory scoped the issue narrowly. Deployments that never set `MCP_AUTH_TOKEN` were unauthenticated by design; the vulnerability was that operators who did set the token received protection on one transport and believed they had it on both. Severity is rated medium rather than following the CVSS 7.5 headline: exploitation required the server to run in SSE mode and be network-reachable, the tools were read-only, and the exposure was bounded to one store per deployment. The customer and order data involved is what keeps it from being rated low.

## Mitigation

Upgrade to bigcommerce-api-mcp 1.0.1 or later, which applies `authenticateRequest` to `/sse` and `/messages` and binds to `127.0.0.1` unless `HOST` is set (the project's Dockerfile sets `HOST=0.0.0.0`, so containerised deployments still need the token). The maintainer has since removed the SSE transport in favour of streamable HTTP with an Origin check, timing-safe token comparison and an explicit opt-in for write tools. Operators who ran an earlier version in SSE mode on a reachable interface should rotate the BigCommerce API key and review its access logs.

An authentication setting that applies to some routes and not others is not an authentication setting. Enforce it at the router, before any transport is mounted, so that adding a transport cannot add an unauthenticated door.
