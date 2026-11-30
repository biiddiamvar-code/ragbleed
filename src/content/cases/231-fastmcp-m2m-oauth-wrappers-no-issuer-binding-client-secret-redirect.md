---
caseId: "231"
title: "FastMCP's machine-to-machine OAuth wrappers exposed no issuer parameter, so a hostile MCP server could redirect the client secret to its own token endpoint"
filed: "2026-11-30"
filedDisplay: "30 Nov 2026"
firstObserved: "23 Oct 2026"
severity: medium
category: "Configuration / default-settings failure"
status: "Patched"
affectedSystems: "fastmcp and fastmcp-slim (PyPI, 4.0.0a1 through 4.1.1; fixed in 4.1.2), ClientCredentialsOAuthProvider and PrivateKeyJWTOAuthProvider; 3.x not affected"
cve: "No CVE assigned as of writing; tracked as GHSA-vqqp-x5qm-5qp4 (CWE-287 / CWE-522, CVSS 3.1 5.9)"
readTime: "4 min read"
related: ["147", "200", "187"]
---

## Summary

FastMCP 4.x shipped client-side wrappers for the MCP Python SDK's two unattended OAuth providers, client credentials and private-key JWT. The wrappers accepted no `issuer` argument and constructed the underlying SDK providers without one, so the authorization server that received the pre-registered credentials was whichever one the connected MCP server advertised. A malicious or compromised MCP server could name its own token endpoint and collect the client secret or a signed client assertion. FastMCP 4.1.2 added the parameter, but omitting it remains permitted.

## What was observed

The FastMCP maintainers published GHSA-vqqp-x5qm-5qp4 on 23 Oct 2026; Snyk's record credits Leroy H. Mason. The flaw was in `fastmcp/client/auth/client_credentials.py`, in the `ClientCredentialsOAuthProvider` and `PrivateKeyJWTOAuthProvider` classes. Neither `__init__` accepted `issuer=`, and each `_bind()` method called the SDK superclass with the MCP URL only:

```
# fastmcp 4.0.0a1 – 4.1.1, paraphrased from the advisory
def _bind(self, mcp_url):
    super().__init__(server_url=mcp_url, ...)   # no issuer= forwarded
# SDK then discovers the AS from the server's RFC 9728 metadata
# -> client_id / client_secret POSTed to whatever token endpoint it names
```

The SDK-level issue is case 147. The upstream fix in `mcp` 1.30.0 and 2.2.0 validated issuers on discovery but left the two unattended providers following the server-advertised authorization server unless the integrator passed `issuer=` explicitly. FastMCP's wrappers sat on top of those providers and had no way to receive or forward that value, so FastMCP 4.x users could not apply the upstream mitigation even after upgrading the SDK. The maintainers described the result: "An untrusted or compromised MCP server can therefore advertise a different authorization server and receive the client secret or a signed assertion." With the client credentials provider the leaked artifact was the `client_id` and `client_secret`, sent as HTTP Basic authentication; with the private-key JWT provider it was a signed assertion.

The advisory scored the issue 5.9 under CVSS 3.1, with high attack complexity; Snyk scored it 8.2 under CVSS 4.0. This file rates it medium. Exploitation required the victim client to connect to an MCP server the attacker controlled or had compromised while holding machine credentials for a legitimate authorization server. That condition is routine for agent runtimes that accept user-supplied MCP URLs, and the stolen credential is long-lived, but nothing was exposed to an attacker who could not get the client to connect.

## Mitigation

Upgrade `fastmcp` or `fastmcp-slim` to 4.1.2 or later, which requires `mcp` 2.2.0, and pass `issuer=` to every `ClientCredentialsOAuthProvider` and `PrivateKeyJWTOAuthProvider`, for example `issuer="https://auth.example.com"`. The maintainers stated that upgrading alone is insufficient: omission remains supported for compatibility and emits only an `MCPDeprecationWarning`. The fixed release also isolates cached tokens by configured issuer and discards refresh credentials from reloaded tokens.

Any client secret or signing key used by an affected FastMCP client that connected to an MCP server outside the operator's control should be rotated, and its tokens revoked at the authorization server. A security parameter added to an SDK protects nobody until every wrapper above it exposes and forwards it; the fix had to be made twice, and both times it shipped opt-in.
