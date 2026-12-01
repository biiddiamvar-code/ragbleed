---
caseId: "232"
title: "obsidian-sync-mcp's no-auth mode checked neither Host nor Origin, so any web page could read and rewrite the operator's vault through the local MCP endpoint"
filed: "2026-12-01"
filedDisplay: "01 Dec 2026"
firstObserved: "10 Jul 2026"
severity: high
category: "Configuration / default-settings failure"
status: "Patched"
affectedSystems: "obsidian-sync-mcp (npm, <= 0.5.6; fixed in 0.5.7) when run over HTTP without MCP_AUTH_TOKEN, including the README filesystem quickstart and the self-hosted docker-compose setup; token-protected deployments not affected"
cve: "CVE-2026-77283 (GHSA-mx6p-3fg7-v6pj, CWE-350, CVSS 4.0 8.8)"
readTime: "4 min read"
related: ["139", "142", "216"]
---

## Summary

obsidian-sync-mcp exposes an Obsidian vault to AI agents over an HTTP MCP endpoint, optionally backed by a Self-hosted LiveSync CouchDB. Its documented local mode ran without an auth token, and in that mode the server dispatched every MCP request without validating the `Host` or `Origin` header. A web page the operator visited could reach the endpoint through DNS rebinding, or through a plain cross-origin `fetch()` to loopback that the transport's wildcard CORS header made readable, and call every vault tool. Fixed in 0.5.7.

## What was observed

The maintainer published GHSA-mx6p-3fg7-v6pj in the repository on 10 Jul 2026; it entered the GitHub Advisory Database and NVD as CVE-2026-77283 in November. Credit went to eitanch228 (reporter) and yotampe-pluto (analyst).

When `MCP_AUTH_TOKEN` was unset, the server never installed `serverOptions.authenticate`, so FastMCP dispatched each request with no per-request check. When a token was set, only the `Authorization` header was inspected. Nothing in the server, `fastmcp`, or `mcp-proxy` compared `Host` or `Origin` against a list of names the server should answer to. The no-auth mode's "local network only" assumption rested entirely on where the socket was bound, and a browser on the same machine is local.

The advisory described two browser-reachable paths:

```
# 1. DNS rebinding: attacker hostname re-resolved to 127.0.0.1 (or LAN/VPN/Docker address)
#    Host: attacker.example   Origin: http://attacker.example   -> 200, tools dispatched
# 2. Direct loopback fetch, no rebinding required
#    Host: 127.0.0.1:8787     Origin: http://attacker.example   -> 200
#    Access-Control-Allow-Origin: *  lets the page read the response
```

Either path reached the full tool surface: `read_note`, `write_note`, `edit_note`, `delete_note`, `move_note`, `list_notes`, `list_folders`, `list_tags`, and `get_note_metadata`. The advisory's proof of concept sent an `initialize` request with forged headers, received HTTP 200, and followed with a `tools/call` to `write_note` that created a file in the vault without credentials. In CouchDB mode the same code path applied, so synced vault content was equally exposed. No prompt injection or model involvement was needed; the page called the tools directly.

This file rates the issue high. The vulnerable mode was the one the README presented as the simplest setup, and the docker-compose file defaulted `MCP_AUTH_TOKEN` to empty. The data at stake was a personal knowledge base, read and write, reachable from one page visit.

## Mitigation

Upgrade to obsidian-sync-mcp 0.5.7. In no-auth mode it rejects, before any MCP method runs, requests whose `Host` is not `localhost`, `127.0.0.1`, `::1`, or a value in the new `MCP_ALLOWED_HOSTS` variable, and requests carrying a cross-origin `Origin` outside that allowlist. The wildcard CORS header itself was left in place; the rejection is a compensating control that fires before a response body exists.

On any version, setting `MCP_AUTH_TOKEN` closes the path, because browsers do not attach the bearer token and forged requests return 401. The maintainer noted that the Host and Origin checks stop browser-delivered attacks only; a non-browser client on the network can forge both headers, so a token is still required on untrusted networks. A local HTTP server with no credential is reachable by every page the operator opens, and binding to loopback does not change that.
