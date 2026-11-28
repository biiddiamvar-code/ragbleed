---
caseId: "229"
title: "Crypto APIs MCP servers bound HTTP mode to all interfaces with no caller authentication when started with --api-key, letting any network client spend the operator's key"
filed: "2026-11-28"
filedDisplay: "28 Nov 2026"
firstObserved: "25 Sep 2026"
severity: medium
category: "Configuration / default-settings failure"
status: "Patched"
affectedSystems: "@cryptoapis-io/mcp-* npm packages in HTTP transport mode with a startup --api-key: 9 packages < 0.4.0; mcp-blockchain-events, mcp-blockchain-fees, mcp-broadcast, mcp-prepare-transactions < 0.5.0; mcp-aml < 0.2.0"
cve: "CVE-2026-138026 (GHSA-mhj6-wq83-cqf5, CWE-306, CVSS 3.1 7.3 / CVSS 4.0 6.9)"
readTime: "3 min read"
related: ["220", "228", "216"]
---

## Summary

The Crypto APIs MCP server family, fourteen npm packages that wrap the Crypto APIs blockchain service as MCP tools, supported an HTTP transport mode in which the operator supplied a single API key at startup. In that mode the servers listened on `0.0.0.0` and authenticated no caller, so every tool call from any reachable client executed against the operator's account. The documented launch command produced exactly this configuration. Patched releases bind to loopback and refuse a non-loopback bind with a startup key unless a bearer token is configured.

## What was observed

The vendor published GHSA-mhj6-wq83-cqf5 on 25 Sep 2026, crediting Syed Anas Mohiuddin; VulnCheck published CVE-2026-138026 on 27 Nov 2026. The servers had three operating modes. In stdio mode, the default, no network listener existed. In HTTP mode without a startup key, each client sent its own `x-api-key` header and spent its own credits. In HTTP mode with `--api-key`, the server held one key for every request and, per the advisory, "listened on all interfaces (0.0.0.0) and did not authenticate callers." The project README documented that third mode as the HTTP launch:

```
# README-documented HTTP launch (affected versions)
npx @cryptoapis-io/mcp-<package> --transport http --port 3000 --api-key <operator key>
# -> /mcp on 0.0.0.0:3000, no caller check; every tools/call billed to <operator key>
```

The key itself was never returned to the caller; its authority was. Every package exposed paid-credit consumption and account data reads. `mcp-blockchain-events` additionally let a caller create, deactivate or delete event subscriptions and point new webhooks at an attacker-controlled callback URL, which redirected the operator's on-chain notifications. `mcp-hd-wallet` let a caller delete or re-sync the operator's synced HD wallet xPubs. The advisory stated that funds could not be moved: `mcp-broadcast` only relayed transactions already signed by the operator, and the signer package ran locally over stdio and was not affected.

Severity is rated medium. The vulnerable state was a documented configuration rather than the package default, the impact was credit theft, read access to account data and tampering with subscriptions and wallet sync state, and no private keys or funds were reachable.

## Mitigation

Upgrade each package to its fixed release (0.4.0, 0.5.0 for the four transaction and events packages, 0.2.0 for `mcp-aml`). Patched servers listen on `127.0.0.1` with Host-header validation against DNS rebinding, refuse to start on a non-loopback address with a startup key unless `MCP_AUTH_TOKEN` or `--auth-token` is set, require `Authorization: Bearer <token>` from callers in that case, support `--allowed-hosts`, and return 401 for requests lacking `x-api-key` in per-request key mode.

Operators who ran HTTP mode with a startup key on a reachable interface should rotate the Crypto APIs key, audit usage in the dashboard, and review event subscriptions and synced wallets for entries they did not create. A pooled-credential mode is a proxy for that credential; it needs its own caller authentication, not the upstream API's.
