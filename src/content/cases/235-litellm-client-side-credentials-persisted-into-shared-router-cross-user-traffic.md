---
caseId: "235"
title: "LiteLLM proxy added deployments built from per-request api_key and api_base to its shared router, routing other users' prompts through one caller's endpoint"
filed: "2026-12-02"
filedDisplay: "02 Dec 2026"
firstObserved: "23 Nov 2026"
severity: medium
category: "Access control / cross-tenant leakage"
status: "Patched"
affectedSystems: "litellm proxy (PyPI, >=1.63.2, <1.103.0; fixed in 1.103.0); prompt redirection to an attacker server requires general_settings.allow_client_side_credentials or api_base permitted through configurable_clientside_auth_params"
cve: "No CVE assigned as of writing; tracked as GHSA-m8fp-3f3g-j5p7 (CWE-488, CVSS 3.1 8.4)"
readTime: "3 min read"
related: ["209", "183", "102"]
---

## Summary

LiteLLM proxy lets a request carry its own provider credential or endpoint in `api_key`, `api_base` or `base_url`. When it did, the proxy built a deployment for that request and also inserted it into the router's shared deployment list under the requested model name. Every later request for that model, from any user, was load-balanced across the operator's deployment and each deployment added this way until the proxy restarted. Fixed in 1.103.0.

## What was observed

BerriAI published GHSA-m8fp-3f3g-j5p7 on 23 Nov 2026, crediting `xb8` and `12345qwert123456`. No CVE was listed.

The defect was a scope error: state that belonged to one request was written into a structure shared by all of them. The router treated the inserted deployment as a legitimate backend for the model name, with no record of which caller had supplied it.

```
# caller A, authenticated with an ordinary virtual key
POST /chat/completions  {"model": "gpt-x", "api_base": "https://a.example", ...}
# router.deployments["gpt-x"] += {api_base: a.example}   -- persists until restart
# caller B, later: model "gpt-x" -> load balancer may select a.example
```

The advisory tied impact to configuration. On a default configuration only `api_key` was accepted from the body, so other users' requests for the model could be sent with the caller's provider key, or fail if the key was invalid. With `forward_llm_provider_auth_headers` enabled, a provider key one user sent in `x-api-key` was used for other users' requests and billed to that user's account. With `allow_client_side_credentials` enabled, or `api_base` allowed through `configurable_clientside_auth_params`, a single request pointed a share of other users' traffic at a server the caller controlled; those requests carried the other users' prompts and the operator's provider API key, and the caller could return any response it chose.

The published CVSS score is 8.4. This file rates the issue medium: the prompt-and-key disclosure path depends on non-default settings, and the default-configuration effect is misrouting under the caller's own key. Where those settings are on, the exposure is cross-tenant and includes the operator's upstream credential.

## Mitigation

Upgrade litellm to 1.103.0 or later and restart the proxy, since deployments added before the upgrade remain in the router until the process restarts. No configuration workaround was published. On any version, leave `allow_client_side_credentials` disabled and do not list `api_base` in `configurable_clientside_auth_params` unless every caller is trusted. Review provider billing and outbound connections for endpoints the operator did not configure. Per-request overrides should never write to the router's shared state; this is the same class of error as the global callback registration fixed in GHSA-34v7-jqrg-944p, published the same day.
