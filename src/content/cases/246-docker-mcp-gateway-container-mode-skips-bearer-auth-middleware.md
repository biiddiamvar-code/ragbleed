---
caseId: "246"
title: "Docker MCP Gateway skipped bearer-token setup in container mode, so its auth middleware was never installed and every proxied MCP tool was served unauthenticated on all interfaces"
filed: "2026-12-10"
filedDisplay: "10 Dec 2026"
firstObserved: "09 Jul 2026"
severity: high
category: "Configuration / default-settings failure"
status: "Patched"
affectedSystems: "docker/mcp-gateway (Go module), >=0.25.0, <0.43.1"
cve: "CVE-2026-76092 (GHSA-g879-4j4f-6vj7, CWE-306, CVSS 4.0 9.2)"
readTime: "4 min read"
related: ["220", "228", "145"]
---

## Summary

Docker's MCP Gateway fronts a profile of containerized MCP servers and is meant to protect its network transports with a generated bearer token. The token was obtained only when the process was not running inside a container, and the authentication middleware was attached only when the token was non-empty. In container mode both conditions failed silently: the `/sse` and `/mcp` handlers were served with no authentication on a listener bound to `0.0.0.0`, giving any host that could reach the port full use of every proxied tool, including those acting with the user's stored secrets and OAuth tokens.

## What was observed

GHSA-g879-4j4f-6vj7 was published by Docker on 9 Jul 2026, credited to reporter hewei-gikaku. CVE-2026-76092 was published on 2 Dec 2026. The flaw was introduced in 0.25.0 and fixed in 0.43.1 through PR #508.

The advisory traced the failure through two gates that each looked reasonable in isolation. In `run.go`, the auth token for network transports was fetched and set only when the process was not in a container, a check keyed on the `DOCKER_MCP_IN_CONTAINER` variable. In `transport.go`, the authentication middleware was wrapped around the `/sse` and `/mcp` handlers only when that token was non-empty. Container mode therefore produced an empty token, and an empty token produced no middleware. Nothing failed closed.

```
# container mode, HTTP transport (as described in the advisory)
# DOCKER_MCP_IN_CONTAINER set  -> token never obtained  -> token == ""
# token == ""                  -> auth middleware not attached to /sse, /mcp
# listener                     -> 0.0.0.0:<published port>
# remaining guard: originSecurityHandler -> passes requests with no Origin header
```

The one remaining check, `originSecurityHandler`, was a browser-oriented defense. It admitted any request that carried no `Origin` header, which is every request from curl, an MCP SDK client or a script. The advisory listed the preconditions as container mode, an HTTP transport, and a port reachable from an untrusted host — a LAN peer, or another container on the same Docker network. Container mode with a streaming transport is a documented deployment pattern for the gateway, and the published port is the point of running it that way.

The exposure was the gateway's whole tool surface. Proxied MCP servers ran with credentials the gateway injected from Docker's secrets handling and OAuth flows, so an unauthenticated caller inherited whatever those tools could reach on the user's behalf. CVSS 4.0 scored the issue 9.2; the rubric here agrees on high, because the configuration was a supported default path and the reachable data was the user's credentialed third-party access.

## Mitigation

Upgrade `docker/mcp-gateway` to 0.43.1 or later. Until then, do not publish the gateway port beyond loopback or a trusted network, and place it behind a reverse proxy that enforces authentication. Rotate tokens and secrets used by proxied MCP servers if a container-mode gateway was reachable from shared networks.

The broader lesson concerns conditional security controls. When authentication is installed only if some earlier step produced a credential, any code path that skips that step disables authentication without an error. A network listener should refuse to start, not start open, when its auth material is missing.
