---
caseId: "249"
title: "Langflow's agentic MCP endpoint addressed its internal self-calls using the requester's Host header, so an authenticated user could redirect them, with auth headers and operator secrets attached, to any host"
filed: "2026-12-11"
filedDisplay: "11 Dec 2026"
firstObserved: "20 Nov 2026"
severity: medium
category: "Configuration / default-settings failure"
status: "Patched"
affectedSystems: "Langflow OSS (langflow), 1.0.0 through 1.13.0; fixed in 1.13.1"
cve: "CVE-2026-128877 (GHSA-8vgg-2v64-cxf3, CWE-918, CVSS 3.1 8.5)"
readTime: "4 min read"
related: ["173", "166", "245"]
---

## Summary

Langflow's agentic MCP endpoint used an internal HTTP client to call the server's own API. That client was meant to reach only the Langflow backend, but it built its destination address from the `Host` header of the incoming request and checked it against no list of trusted names. An authenticated user who set `Host` to a machine they controlled, or to an internal address, caused the server to send its self-calls there, carrying authentication headers and operator-configured environment secrets.

## What was observed

IBM disclosed the issue in its 20 Nov 2026 bulletin "Langflow OSS is affected by multiple vulnerabilities", which listed 29 CVEs in Langflow OSS 1.0.0 through 1.13.0 and named 1.13.1 as the fix. CVE-2026-128877 was published on 3 Dec 2026 with IBM as CNA. The upstream fix was pull request #16044 against the `release-1.13.1` branch, titled "pin agentic MCP calls to the backend listener".

The CVE record described the internal client as intended to contact only the server itself, with its destination "derived from the Host header supplied by the requester". `Host` is written by the client. Using it to choose where an internal call goes hands the routing decision to whoever sent the request.

```
# agentic MCP request, per the CVE description
# Host: attacker.example            <- caller-controlled
# internal client destination       <- derived from Host, no allowlist
# outbound self-call carries        <- auth headers + operator env secrets
# result: credentials delivered to attacker.example, or internal hosts probed
```

The record listed two consequences. Outbound requests sent to an attacker-controlled host disclosed the authentication material and environment secrets the internal client attached for its intended self-call. Pointing `Host` at internal addresses gave the attacker network reconnaissance from the Langflow server's position. The CVSS vector marked scope as changed, reflecting that the leaked credentials were valid beyond the Langflow API.

The pull request's description summarized the fix: agentic MCP calls now connected to the actual backend listener, and the incoming `Host` could no longer choose a network destination. Its commits pinned calls to the configured server origin and preserved the listener and TLS identity for internal calls. The PR stated that six destination regression tests failed before the change. IBM's description did not say whether the agentic MCP endpoint was enabled in a default install.

IBM scored the issue 8.5. This file rates it medium, diverging from the CVSS headline: exploitation required a valid Langflow account, and the advisory did not establish that the endpoint was exposed by default. Where it was exposed and the server held provider keys or cloud credentials in its environment, the impact was the full disclosure of those secrets.

## Mitigation

Upgrade Langflow to 1.13.1 or later; that release also fixed the other 28 CVEs in IBM's bulletin. Until upgraded, restrict the agentic MCP endpoint to trusted users, and on a reverse proxy in front of Langflow, rewrite or reject any `Host` value that is not the server's own name. Rotate secrets in the Langflow process environment if untrusted accounts had access to an affected version, and check egress logs for requests from the Langflow host to unexpected destinations.

A self-call should be addressed from configuration, not from the request that triggered it. Any value the client wrote, `Host` included, is attacker input when it decides where credentials are sent.
