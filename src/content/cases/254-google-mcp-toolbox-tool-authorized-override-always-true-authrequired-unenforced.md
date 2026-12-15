---
caseId: "254"
title: "Google MCP Toolbox let 25 tool types override Authorized() to always return true, so authRequired was listed in the manifest but never enforced and unauthenticated callers could run protected database tools"
filed: "2026-12-15"
filedDisplay: "15 Dec 2026"
firstObserved: "12 Oct 2026"
severity: high
category: "Access control / cross-tenant leakage"
status: "Patched"
affectedSystems: "Google MCP Toolbox for Databases (github.com/googleapis/mcp-toolbox, formerly genai-toolbox), 0.26.0 through 1.14.0; fixed in 1.15.0. Tools configured with authRequired on sources where UseClientOAuth is disabled"
cve: "CVE-2026-115487 (GHSA-9fp9-43mj-jp2w, CWE-306, CVSS 4.0 9.5)"
readTime: "4 min read"
related: ["246", "228", "102"]
---

## Summary

MCP Toolbox for Databases exposes SQL and cloud-data operations to agents as declaratively configured tools, and lets an operator mark individual tools with `authRequired` so that only callers presenting a verified token from a named auth service may invoke them. Authorization was delegated to a per-tool `Authorized()` method on the Tool interface, and 25 tool implementations overrode that method to return `true` unconditionally. On those tools the `authRequired` setting was accepted, echoed in the tool manifest, and ignored at invocation time.

## What was observed

The fix landed silently: pull request #4254, "remove `Authorized()` from Tool interface to ensure centralized `authRequired` check", was merged to `main` on 12 Oct 2026 and shipped in 1.15.0 (release notes dated 22 Oct). The CVE record and an unreviewed GitHub advisory followed on 14 Dec 2026, covering versions 0.26.0 through 1.14.0.

Before the fix, the server asked each tool whether the caller's verified auth services satisfied it. The base implementation compared the tool's `authRequired` list against the verified services; the 25 overriding implementations skipped the comparison.

```
// shape of the defect (illustrative)
// handler:  if !tool.Authorized(verifiedAuthServices) { reject }
// base:     return IsAuthorized(t.AuthRequired, verified)
// 25 tools: func (t Tool) Authorized(_ []string) bool { return true }
```

The configuration surface gave no sign of this. `authRequired` parsed without error, appeared in the manifest served to clients, and therefore looked enforced to anyone auditing the deployment from its YAML or its tool list. The pull request does not enumerate the 25 affected tool kinds.

The advisory scopes the condition to sources where `UseClientOAuth` is disabled, which is the configuration in which Toolbox reaches the backend with its own configured credentials rather than the caller's token. In that mode an unauthenticated network caller could invoke a protected tool and have it execute with the server's database or Google Cloud identity. The advisory states the result as unauthenticated execution of privileged tools with high confidentiality and integrity impact, including modification of downstream Google Cloud resources.

## Mitigation

Upgrade to MCP Toolbox 1.15.0 or later. In the fixed code, `Authorized()` no longer exists on the Tool interface; the server handlers apply `tools.IsAuthorized(tool.GetAuthRequired(), verifiedAuthServices)` centrally, so a tool implementation cannot opt out. Operators who ran an affected version with `authRequired` as the only gate in front of write-capable tools should review backend audit logs for invocations that carry no corresponding authenticated session.

Do not let `authRequired` be the only control between an MCP endpoint and a write-capable database identity. Keep the Toolbox listener off untrusted networks, give each source the narrowest database role its tools need, and prefer `UseClientOAuth` where the backend supports it so that the database itself authenticates the caller.

An authorization check that each component may override is a default, not a control. Once enforcement became one call in the request path instead of a method on every tool, the 25 exceptions stopped existing.
