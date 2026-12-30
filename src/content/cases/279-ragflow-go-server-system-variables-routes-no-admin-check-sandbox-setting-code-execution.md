---
caseId: "279"
title: "RAGFlow's Go server registered the admin settings routes on its ordinary user API, letting any account read the mail password and repoint the code sandbox at the host"
filed: "2026-12-30"
filedDisplay: "30 Dec 2026"
firstObserved: "23 Oct 2026"
severity: medium
category: "Access control / cross-tenant leakage"
status: "Patched"
affectedSystems: "RAGFlow with the Go API server running (>=0.26.2, <0.27.3; >=1.0.0-rc1, <1.0.0-rc3). The default Python server in 0.26.x and 0.27.x has no such routes"
cve: "CVE-2026-162161 (CNA: VulnCheck; CWE-862, CVSS 4.0 8.7, CVSS 3.1 8.8)"
readTime: "4 min read"
related: ["278", "002", "264"]
---

## Summary

RAGFlow keeps instance-wide settings, including the mail password and the code sandbox configuration, in one database table. The Go rewrite of its API server exposed that table to every logged-in user through `/api/v1/system/variables`, for reading and for writing. Changing the sandbox settings was enough to run commands in the API container. The routes were removed in 0.27.3 and 1.0.0-rc3. Stable releases were exposed only where the operator had switched on the Go server.

## What was observed

VulnCheck published CVE-2026-162161 on 29 Dec 2026 and credited Daniel López Gala of KINETICS AG and the RAGFlow contributor buua436. The fix had been public since 23 Oct 2026, when pull request #21410 was merged under the title "remove system variable API routes". This file also relies on the repository source at the affected tags. The attack was not reproduced.

RAGFlow has a separate admin server with its own settings routes, and its middleware rejects anyone who is not a superuser. In 0.26.2 the same three routes also appeared in the router of the ordinary API server:

```go
// internal/router/router.go, 1.0.0-rc2 (abridged, comments added)
authorized.Use(r.authHandler.AuthMiddleware())        // any valid login or API key
system.GET("/variables", r.systemHandler.ListVariables)
system.PUT("/variables", r.systemHandler.SetVariable) // no role check here or in the handler
```

The comment above that middleware said it "is authenticated and is a superuser (admin)". The code did the opposite. It turned superusers away with the message "Super user shouldn't access the URL" and let ordinary users through.

Reading returned every setting with its value unmasked, including `mail.password`. Writing checked only that the value matched the setting's data type, and it created settings that did not exist yet.

The write access led to code execution. RAGFlow agents can include a CodeExec step, which normally sends code to an isolated sandbox service. The Go server read the sandbox settings from the same table before each execution. A user could therefore select the `local` provider, which runs code directly on the API host, and choose the program used as the Python interpreter. The advisory gives `/bin/sh` as the example and states that commands ran as root in the API container.

Exposure depended on which server was running:

- **0.26.2 to 0.27.2:** the shipped Docker configuration set `API_PROXY_SCHEME=python`, and the Python server did not contain these routes. In `go` mode the web proxy forwarded them. In `hybrid` mode the proxy did not, but the 0.27.2 Compose file also published the Go server's own port, 9384.
- **1.0.0-rc1 and rc2:** the Go server was the only API server, so the routes were reachable by default.

The CVE record does not mention this distinction.

This file rates the case medium, below the CVE's 8.7. The impact was full control of the API container and the data it could reach, across all tenants. In stable releases, however, it required a non-default server mode, and the versions exposed by default were release candidates. An attacker also needed an account, although the shipped configuration allowed self-registration. CISA's assessment on the day of publication recorded no known exploitation.

## Mitigation

Upgrade to 1.0.0 or later, or to 0.27.3 on the older line. Any instance still on 1.0.0-rc1 or rc2 should be treated as exposed. On 0.26.2 to 0.27.2, check `API_PROXY_SCHEME`. If it is `go` or `hybrid` and an upgrade must wait, set it to `python`, restart, and block access to port 9384.

Upgrading removes the routes but does not undo changes already made through them. In the `system_settings` table, check `sandbox.provider_type` and look for an unexpected `sandbox.local` row. Search access logs for requests to `/api/v1/system/variables`. If the instance was exposed to untrusted users, rotate the mail password and any sandbox provider keys. If the logs or settings show misuse, also rotate the database, object storage and model provider credentials available to the container.

A rewrite has to carry over the access rules as well as the features. The upstream fix added a test that the removed routes stay unregistered, which is a useful check for any API being ported.
