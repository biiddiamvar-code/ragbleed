---
caseId: "014"
title: "Kong Konnect's MCP server returned attacker-written analytics fields to the model unneutralized, turning stored request metadata into instructions"
filed: "2026-07-06"
filedDisplay: "06 Jul 2026"
firstObserved: "15 May 2026"
severity: high
category: "Prompt injection (direct or indirect)"
status: "Patched"
affectedSystems: "Kong Konnect MCP server (kong/mcp-konnect, all versions before 1.0.0)"
cve: "CVE-2026-13341 (GHSA-7767-3m3w-2p44, CWE-20, CVSS 3.1 7.4)"
readTime: "5 min read"
related: ["033", "055", "154"]
---

## Summary

Kong Konnect's MCP server gives an AI assistant tools over a Konnect account, including analytics tools that return recorded gateway traffic. Request metadata such as `User-Agent` is chosen by whoever sends the traffic, and the server returned those fields to the model without neutralization. An attacker who could send requests to the gateway could therefore plant text that the assistant later read as instructions or renderable markup, and in clients that allowed outbound fetches, route secrets returned by other tools to an attacker-controlled URL. Fixed in 1.0.0.

## What was observed

Kong published GHSA-7767-3m3w-2p44 on 15 May 2026, titled "Stored Prompt Injection and Credential Exposure via Untrusted Analytics Data in Kong Konnect MCP." It was assigned CVE-2026-13341 on 3 Jul 2026, with Kong as CNA. Credit went to Eli Ainhorn of Noma Security.

The injection was stored, not live. The attacker never touched the MCP server or the operator's assistant. They sent ordinary HTTP requests to a gateway the operator managed, carrying crafted metadata, and Konnect recorded that metadata in its analytics. Nothing executed at ingestion. The payload waited until the operator asked the assistant to look at traffic:

```
# attacker -> public gateway route
#   User-Agent: <text addressed to the assistant, plus a remote image/link>
# Konnect analytics stores the request record as data
# later: operator -> assistant: "why are requests to this route failing?"
#   assistant -> analytics tool -> raw User-Agent returned into model context
#   model treats it as instruction / markdown; client fetches attacker URL
#   with values from other tool output appended
```

Kong's advisory stated that in affected configurations this "could expose secrets or sensitive configuration values returned by other MCP tools, including plugin configuration data, as well as internal hostnames or other operational metadata." Raw plugin configuration was returned by the server before 1.0.0; the fix made it opt-in. The exfiltration step depended on the client: it required an MCP client or agent that rendered remote content or made outbound requests based on model output without approval. The server held the operator's Konnect token, so the data available to steal was whatever that token could read.

The advisory also disclosed a second flaw fixed in the same release. Control plane and group identifiers were inserted into Konnect API paths without validation or encoding, so a manipulated identifier could make the server call unintended Konnect endpoints with the user's token.

The CNA scored the issue 7.4 (network, no privileges, user interaction required, scope changed, confidentiality high). This file rates it high. The attacker needed only the ability to send traffic to a gateway, which is the normal condition for a public API, and the data at stake included plugin secrets. The client-side precondition is real but common: many assistants render markdown images by default.

An earlier version of this file described the issue only as a generic confused-deputy pattern. It was rewritten on 01 Dec 2026 against Kong's advisory.

## Mitigation

Upgrade the Kong Konnect MCP server to 1.0.0 or later (fix commit `017f65d`). The release neutralizes untrusted analytics fields before returning them, validates control plane and group identifiers as UUIDs, encodes path segments and query values, and disables raw plugin configuration output unless both the tool call and server-side policy opt in. Kong noted that when raw plugin configuration is enabled by policy, sensitive values may still be returned by design; leave it disabled.

Before upgrading, Kong advised avoiding the analytics tools against gateways that accept untrusted public traffic, keeping raw plugin configuration off, and restricting MCP clients so tool output cannot trigger remote fetches: no automatic rendering of remote content, user approval for external requests, and egress limited to trusted hosts. Any operator who ran affected versions against a public gateway with a client that auto-rendered content should rotate the credentials held in plugin configuration. Traffic logs are written by the people sending the traffic, and an assistant reading them is reading attacker input.
