---
caseId: "252"
title: "MCPJungle registered its POST /init setup route outside every auth check, so whoever reached an uninitialized enterprise gateway first received the admin token or could lock it into unauthenticated development mode"
filed: "2026-12-13"
filedDisplay: "13 Dec 2026"
firstObserved: "25 Nov 2026"
severity: medium
category: "Configuration / default-settings failure"
status: "Disclosed, patch guidance pending"
affectedSystems: "MCPJungle MCP gateway (github.com/mcpjungle/MCPJungle, 0.1.11 through 0.4.7 and main as of late Nov 2026), enterprise mode before initialization"
cve: "CVE-2026-145359 (CWE-306, CVSS 4.0 9.2; CNA: VulnCheck)"
readTime: "4 min read"
related: ["144", "246", "157"]
---

## Summary

MCPJungle is a self-hosted gateway that fronts a fleet of MCP servers for AI clients. A server started in enterprise mode waits for a one-time initialization call, `POST /init`, that creates the admin user and returns its access token. That route was registered with no authentication, no localhost restriction and no setup secret, so any party able to reach an enterprise gateway before its operator ran `mcpjungle init-server` could claim it. Admin rights include registering STDIO MCP servers, whose launch commands run on the gateway host.

## What was observed

VulnCheck published the advisory on 4 Dec 2026 and assigned CVE-2026-145359, crediting the researcher Teycir. The researcher's write-up states that the report reached the maintainer on 25 Nov 2026 and that the flaw was verified on a commit after the 0.4.7 tag.

In `internal/api/server.go` at 0.4.7, `setupRouter()` attached `/init` directly to the Gin engine. The `/v0` API routes were wrapped in `requireInitialized()` and the token checks; `/init` carried none of them. The handler in `server_config.go` accepted a JSON body with a single `mode` field and called `configService.Init(mode)`. The only guard was that initialization could happen once.

```
// POST /init, 0.4.7 (abridged)
// body: { "mode": "enterprise" | "production" | "development" }
// if already initialized        -> 400
// mode == development           -> 200, no admin user created
// mode == enterprise/production -> CreateAdminUser(); 200 { admin_access_token }
```

Two outcomes followed for an unauthenticated caller. Requesting enterprise mode returned a valid admin bearer token in the response body. Requesting development mode, in which MCPJungle applies no authentication or access control to any client, converted the gateway permanently; per the researcher, the mode cannot be changed after initialization. Either path ended in full administrative control. The researcher demonstrated that registering a STDIO-transport MCP server caused its configured command to execute on the host as the service user during the MCP handshake, even though the API call returned an error.

The exposure window is set by deployment practice. MCPJungle's documented enterprise setup is two steps: start the server (`mcpjungle start --enterprise`, `SERVER_MODE=enterprise`, or the production Docker Compose file), then initialize it from a client. Any interval between the listener coming up and the operator's `init-server` call, and any enterprise instance that was started and never initialized, was claimable by the first remote caller.

Severity is rated medium against the CVE's 9.2. The consequence is host command execution, but the precondition is narrow: an enterprise-mode instance, reachable by the attacker, that has not yet been initialized. A gateway initialized by its operator rejected later `/init` calls. Development mode, the default, has no authentication to bypass in the first place.

As of filing, the latest MCPJungle release was 0.4.7 (30 Oct 2026). Its release notes did not reference the issue, and no fixed version had been published.

## Mitigation

Initialize enterprise gateways before they are reachable from any untrusted network: bind to loopback or block the port until `mcpjungle init-server` has completed and the admin token is stored. For running instances, confirm that initialization was performed by the operator, and that the server is in enterprise mode, not development mode. A reverse proxy that denies `POST /init` from outside an administrative network closes the route until a fixed release ships. Rotate the admin token and audit registered STDIO servers on any instance that was exposed before initialization.

First-run setup endpoints are an authentication boundary that exists for a few minutes. Gateways that hand out root credentials on first contact need a bootstrap secret printed to the server's own console or a loopback-only setup path, not a race the operator is expected to win.
