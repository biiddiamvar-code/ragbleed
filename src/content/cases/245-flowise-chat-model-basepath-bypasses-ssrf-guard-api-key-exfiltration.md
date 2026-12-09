---
caseId: "245"
title: "Flowise passed user-supplied basepath and baseUrl fields on eight chat-model nodes straight to provider SDKs, bypassing its SSRF deny list and sending stored API keys to the configured host"
filed: "2026-12-09"
filedDisplay: "09 Dec 2026"
firstObserved: "31 Aug 2026"
severity: high
category: "Access control / cross-tenant leakage"
status: "Patched"
affectedSystems: "flowise and flowise-components (npm), all versions through 3.1.3; fixed in 3.1.4"
cve: "CVE-2026-91935 (GHSA-hx55-h48h-7rw9, CWE-200 / CWE-522 / CWE-918, CVSS 4.0 9.4)"
readTime: "4 min read"
related: ["212", "219", "209"]
---

## Summary

Flowise routed most of its outbound HTTP through `secureAxiosRequest` and `secureFetch`, wrappers that apply a deny list against loopback, link-local, RFC 1918 and IPv6 loopback targets. Eight chat-model nodes did not use them. Each accepted a `basepath` or `baseUrl` field from the chatflow definition and passed it unchecked to the LangChain provider SDK as `baseURL`, and the SDK made the request itself. Any workspace member allowed to create or update chatflows could therefore point a model node at an internal address and read the response as chat output, or point it at an external host and receive the provider API key attached to every prediction.

## What was observed

GHSA-hx55-h48h-7rw9 was published on 31 Aug 2026, credited to reporter sajdakabir, and covered `flowise` and `flowise-components` through 3.1.3. The affected nodes were ChatOpenAICustom, ChatOllama (including its LlamaIndex variant), ChatLocalAI, ChatLitellm, ChatNvdiaNIM, ChatNemoGuardrails, ChatCloudflareWorkersAI and ChatGoogleGenerativeAI.

The guard lived in `packages/components/src/httpSecurity.ts`, where `checkDenyList()` was applied by roughly 35 call sites through the secure wrappers. The chat-model nodes built a provider client instead. In `ChatOpenAICustom.ts`, the advisory showed the user-supplied base path placed directly into the client configuration, with the stored credential attached as a Bearer token. The chatflow save and update routes in `routes/chatflows/index.ts` stored the flow JSON without validating those URL fields. The operator settings `HTTP_SECURITY_CHECK` and `HTTP_DENY_LIST` therefore had no effect on these nodes.

```
# reported sequence (member with chatflows:create or chatflows:update)
# 1. save a chatflow whose ChatOpenAICustom node has
#      basePath = http://169.254.169.254/...   (internal read)
#   or basePath = https://attacker.example/v1 (credential capture)
# 2. run the flow via the prediction route
#    -> SDK request bypasses checkDenyList(); response returned as chat output
#    -> or: Authorization: Bearer <stored provider key> arrives at attacker host
```

The reporter reproduced the credential leak against v3.1.2 by constructing the same client configuration the node builds and pointing it at a local listener, which received the API key in the Bearer header.

The advisory stated that `chatflows:create` and `chatflows:update` were default permissions for non-admin members. Three consequences followed. A member could exfiltrate workspace-level provider credentials they were never shown. On cloud hosts, metadata endpoints could return temporary IAM credentials through the chat response. And a tampered flow executed by an administrator, or published as a public chatbot, carried the request out under that context or made it reachable without authentication.

## Mitigation

Upgrade `flowise` and `flowise-components` to 3.1.4. Until then, restrict chatflow create and update permissions to administrators, block the Flowise host's egress to cloud metadata and internal ranges at the network layer, and rotate any provider keys stored as Flowise credentials if untrusted members had flow-edit rights.

The advisory's remediation runs the deny-list check on the URL in each node's `init()` and routes the SDK's fetch through `secureFetch`, which also re-checks redirects. The broader lesson concerns where an SSRF guard is enforced. A wrapper protects only the call sites that use it. A third-party SDK that makes its own HTTP requests is an unguarded egress path, and if a user-editable field can set its base URL, that user decides where the platform's stored credentials are sent.
