---
caseId: "280"
title: "Pulumi's MCP server opened HTTP sessions for any caller and passed the provider name to a CLI command that runs provider code, giving network clients code execution beside cloud credentials"
filed: "2026-12-30"
filedDisplay: "30 Dec 2026"
firstObserved: "22 Dec 2026"
severity: high
category: "Configuration / default-settings failure"
status: "Patched"
affectedSystems: "@pulumi/mcp-server (npm) in HTTP or SSE mode (>=0.1.6, <0.3.0); argument injection in all versions <0.3.0. The package is now deprecated"
cve: "CVE-2026-82515 (CWE-306 / CWE-94, CVSS 4.0 9.3, CVSS 3.1 9.8); companion CVE-2026-82516 (argument injection, CVSS 4.0 6.9)"
readTime: "4 min read"
related: ["220", "141", "221"]
---

## Summary

Pulumi's self-run MCP server lets AI agents look up cloud resources and deploy infrastructure. Its HTTP mode listened on all network interfaces and gave a session to any client without asking for a credential. The registry lookup tools passed the caller's `provider` value to a Pulumi CLI command that can download a provider and run it. A client that could reach the port could therefore execute code on the server, where the Pulumi token and cloud credentials are kept. Version 0.3.0 fixes both flaws and is also the release that retires the package.

## What was observed

Pulumi released 0.3.0 on 22 Dec 2026 with a README warning that earlier versions "have known security vulnerabilities". VulnCheck published the two CVEs on 29 Dec 2026 and credited nedlir with the first. This file also relies on a comparison of the published npm packages. The attack was not reproduced.

The first fault was the listener. In 0.2.0 the HTTP mode bound to `0.0.0.0` unless `MCP_HTTP_HOST` was set, and an `initialize` request was enough to receive a session ID. The only gate was a check of the `Origin` header, which browsers send. Requests with no `Origin` passed, so a script or command-line client was never stopped.

The second fault was what a session could reach. Tools such as `pulumi-registry-get-resource` look innocuous, because they return documentation. To build it, the server asked the CLI for the provider's schema:

```js
// getSchema(), 0.2.0 (abridged, comments added)
const providerWithVersion = version ? `${provider}@${version}` : provider;
spawn("pulumi", ["package", "get-schema", providerWithVersion]);
// provider may be a registry name, a Git repository or a local path
// the CLI fetches the provider and runs it to obtain the schema
```

The tool description itself offered `github.com/org/repo` as a valid value. A caller could name a repository they controlled, and its code would run as the server process.

CVE-2026-82516 covers the same parameter. The value was passed without a `--` separator, so one that began with a dash was read as a CLI option. The advisory's example is an option that writes profiling output to a path chosen by the caller.

The same sessions also exposed `pulumi-cli-up`, which deploys the Pulumi program in a directory named by the caller. An unauthenticated client could call it without using either flaw in the provider lookup.

The affected range for CVE-2026-82515 starts at 0.1.6, but older versions are not safe. The 0.1.5 package inserted the provider value into a shell command string and served it over an SSE listener that also had no authentication.

This file rates the case high. HTTP mode had to be chosen, and stdio mode opens no port. The README documented HTTP mode with a quick-start script, however, and its defaults were unsafe without any further mistake by the operator. The process held credentials that can change or delete cloud infrastructure. Neither advisory reported exploitation.

## Mitigation

Pulumi directs users to its hosted MCP server, and the npm package will receive no further maintenance. Where a move must wait, upgrade to 0.3.0, which makes these changes:

- HTTP mode listens on `127.0.0.1` by default.
- Every HTTP request needs a bearer token, taken from `MCP_HTTP_AUTH_TOKEN` or generated at startup.
- The registry tools accept only plain registry package names. Git-hosted and local providers require `MCP_ALLOW_REMOTE_PROVIDERS=true`.
- The deployment tools run only in directories allowed by `MCP_ALLOWED_WORKDIRS`.

The 0.3.0 Docker image sets `MCP_HTTP_HOST=0.0.0.0` so that published ports work, so publish the container port on the host's loopback address only. Leave `MCP_ALLOW_REMOTE_PROVIDERS` off on any server that reads untrusted content. An agent misled by a prompt injection can supply a malicious provider name over stdio as well.

If an older version ran in HTTP or SSE mode on a reachable network, rotate the Pulumi access token and every cloud credential available to the process. Review recent stack updates, and check the host for unfamiliar Pulumi plugins.

A tool that only returns documentation can still execute code to produce it. Tool permissions should follow what the tool runs, not what it returns.
