---
caseId: "237"
title: "jupyter-mcp-server's local-only gate on /api/connect read the client-supplied Host header, so a forged \"Host: localhost\" from any network peer passed the CVE-2026-77359 fix"
filed: "2026-12-03"
filedDisplay: "03 Dec 2026"
firstObserved: "01 Sep 2026"
severity: low
category: "Access control / cross-tenant leakage"
status: "Patched"
affectedSystems: "jupyter-mcp-server (datalayer/jupyter-mcp-server, PyPI, < 2.1.3; fixed in 2.1.3); full backend hijack only in --insecure-mcp-noauth streamable-http mode"
cve: "CVE-2026-137189 (GHSA-f8rf-rcrx-h6r9, CWE-346, CVSS 4.0 9.3); incomplete fix for CVE-2026-77359 / CVE-2026-77318"
readTime: "3 min read"
related: ["216", "232", "139"]
---

## Summary

The fix for jupyter-mcp-server's unauthenticated management routes (CVE-2026-77359 and CVE-2026-77318, the latter covered in case 216) added middleware that allowed `/api/connect`, `/api/stop` and `/api/healthz` only when the request hostname was `localhost`, `127.0.0.1` or `::1`. That hostname came from Starlette's parsed URL, which is built from the client's `Host` header. Any network peer that sent `Host: localhost` passed the check. Fixed in 2.1.3.

## What was observed

The advisory, GHSA-f8rf-rcrx-h6r9, credited independent researcher Syed Anas Mohiuddin. It was published in the repository on 1 Sep 2026, the same day as the fix commit, and reviewed into the GitHub Advisory Database with CVE-2026-137189 on 30 Nov 2026.

`ManagementRouteSecurityMiddleware` compared `request.url.hostname` against a fixed set of local names and never consulted `request.client`, the ASGI peer address. In the pinned Starlette 1.6.0, `URL.netloc` is taken from the `Host` header whenever one is present and syntactically valid, falling back to the real bind address only when it is absent. The check therefore tested what the client claimed, not where the connection came from. The server still bound `0.0.0.0` by default.

```
PUT /api/connect   Host: evil.com    -> 421 Misdirected Request
PUT /api/connect   Host: localhost   -> accepted from a remote peer
# body: attacker code_sandbox_url, document_url, tokens -> set_config() overwrites live config
```

The reporter's proof ran the server with `--insecure-mcp-noauth --transport streamable-http`. The forged request was accepted, `set_config()` replaced the live `code_sandbox_url`, and the server attempted to connect a kernel to attacker infrastructure, the same redirection outcome described in case 216. In `--mcp-token` mode, `/api/connect` and `/api/stop` still required the bearer token after the host check, so the spoof reached only `/api/healthz` there. The existing regression test asserted only that a non-local `Host` value was rejected, which is why the gap shipped.

The CVSS 4.0 score is 9.3. This file rates the issue low: full impact required the no-auth mode that the project's own CLI labels as not recommended for production, and in the token-protected configuration the exposure was a status endpoint.

## Mitigation

Upgrade jupyter-mcp-server to 2.1.3 or later. The fix adds `_is_local_peer()`, which checks the ASGI client address, and requires it in addition to the host check. Do not run `--insecure-mcp-noauth` on any interface reachable by another host; set `MCP_TOKEN` and bind to `127.0.0.1`. Where the server sits behind a reverse proxy on the same machine, every request arrives from a loopback peer, so a local-only gate offers no separation there and authentication must carry the load. The `Host` header is input, not provenance.
