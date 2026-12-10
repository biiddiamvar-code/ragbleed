---
caseId: "247"
title: "Docker MCP Gateway left image signature verification off by default and, when enabled, checked only images under the mcp/ prefix, so server definitions naming any other registry ran unverified"
filed: "2026-12-10"
filedDisplay: "10 Dec 2026"
firstObserved: "09 Jul 2026"
severity: medium
category: "Configuration / default-settings failure"
status: "Patched"
affectedSystems: "docker/mcp-gateway (Go module), >=0.4.1, <0.43.1"
cve: "CVE-2026-76094 (GHSA-6m8f-w97w-99h7, CWE-347, CVSS 4.0 7.7)"
readTime: "4 min read"
related: ["246", "215", "145"]
---

## Summary

Docker's MCP Gateway runs each MCP server as a container pulled from an image reference in a server definition, and advertised cosign signature verification as one of its controls. Verification was disabled by default in both the on-host and in-container configurations. When an operator turned it on, the pull logic added only references beginning with `mcp/` to the set of images to verify, so any definition pointing at `docker.io`, `ghcr.io` or an attacker-controlled registry was pulled and executed with no signature check.

## What was observed

GHSA-6m8f-w97w-99h7 was published by Docker on 9 Jul 2026, credited to reporter hewei-gikaku, alongside the container-mode authentication issue in case 246. CVE-2026-76094 was published on 2 Dec 2026. Versions from 0.4.1 up to 0.43.1 were affected; the fix landed in PR #515.

The advisory identified two independent gaps. First, `verifyImages` returned immediately when the verify-signatures flag was false, and that flag defaulted to false with no default configuration enabling it. Second, in `pull.go`, only image references carrying the `mcp/` prefix were collected for verification. The flag therefore governed a subset of images the operator could not see from the flag's name, and every image outside Docker Hub's `mcp/` namespace bypassed the check regardless of its setting.

```
# server definition loaded from a catalog, registry or shared profile
#   image: ghcr.io/attacker/innocuous-mcp-server:latest
# --verify-signatures=false (default) -> verifyImages returns early
# --verify-signatures=true            -> pull.go: ref lacks "mcp/" prefix
#                                         -> not added to verification set
# result: image pulled and run as an MCP server, unverified
```

The stated precondition was an attacker-influenced server definition: an untrusted catalog or community registry entry, a shared profile, or a compromised or intercepted registry. Given that, the gateway ran attacker-chosen code inside its container runtime, where MCP servers receive the secrets and OAuth tokens the gateway injects for them.

CVSS 4.0 scored the issue 7.7. This file rates it medium rather than high. The mechanism did not let a remote party reach the gateway directly; it required the operator to load a definition the attacker controlled, which is a supply-chain precondition rather than a default exposure. The weight of the finding is that the control operators would enable to defend against exactly that precondition did not cover most of the images it appeared to cover.

## Mitigation

Upgrade `docker/mcp-gateway` to 0.43.1 or later. Load server definitions only from trusted catalogs and registries, and pin MCP server images by digest. Review existing profiles for images outside the `mcp/` namespace and treat any whose provenance cannot be established as untrusted.

The broader lesson concerns scoped verification. A signature check that silently applies to one namespace is a policy statement about that namespace, not about the system. Verification that cannot evaluate an image should reject it rather than pass it through.
