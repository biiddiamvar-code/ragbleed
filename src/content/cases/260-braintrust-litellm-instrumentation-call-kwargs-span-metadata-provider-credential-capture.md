---
caseId: "260"
title: "Braintrust's LiteLLM instrumentation copied nearly every call keyword argument into span metadata, so api_key, authorization headers and cloud credentials passed per call were uploaded into stored traces"
filed: "2026-12-18"
filedDisplay: "18 Dec 2026"
firstObserved: "17 Jul 2026"
severity: medium
category: "Disclosure failure"
status: "Patched"
affectedSystems: "braintrust (PyPI, >=0.2.0, <0.28.0; fixed in 0.28.0) when LiteLLM is instrumented via wrap_litellm(), patch_litellm() or auto_instrument() and credentials are passed as call arguments; sibling issue in braintrust (npm, >=0.4.0, <3.23.1) for Claude Agent SDK instrumentation"
cve: "CVE-2026-85276 (GHSA-xwg7-7579-vg67, CWE-532, CVSS 3.1 7.7); npm sibling CVE-2026-85273 (GHSA-h8xp-g5cq-35xw)"
readTime: "4 min read"
related: ["214", "224", "235"]
---

## Summary

The Braintrust Python SDK's LiteLLM wrapper built span metadata by taking every keyword argument of an instrumented `litellm.completion()` call except the input messages, rather than a defined set of fields. Credentials that applications passed per call, including `api_key`, `Authorization` and `x-api-key` headers, Azure AD tokens, AWS access keys and Vertex AI credentials, were therefore written into span metadata, uploaded to Braintrust and kept in customer traces. Anyone with read access to the affected project could view them. Upgrading stopped new capture but did not remove credentials already stored.

## What was observed

Braintrust published GHSA-xwg7-7579-vg67 on its Python SDK repository on 17 Jul 2026, one day after merging the fix (pull request #578). The entry entered the GitHub-reviewed advisory database on 11 Dec 2026 with CVE-2026-85276 and CWE-532. The behavior had been present since `wrap_litellm()` first shipped in `braintrust` 0.2.0 on 25 Jul 2025. `patch_litellm()` (from 0.3.5) and `braintrust.auto_instrument()` (from 0.5.2) used the same path.

LiteLLM accepts provider credentials and transport headers as ordinary keyword arguments. The wrapper moved `messages` into the span input and the model name into metadata, then placed all other keyword arguments into span metadata without filtering. That metadata went to Braintrust's log ingestion endpoint with the rest of the trace. The fix pull request described the data flow as follows:

```
litellm.completion kwargs
├── messages ----------------------> span.input
├── model -------------------------> span.metadata.model
└── api_key / headers / cloud keys -> span.metadata -> uploaded to Braintrust logs
```

The advisory listed `api_key`, `azure_ad_token`, `aws_access_key_id`, `aws_secret_access_key`, `aws_session_token`, `vertex_credentials`, and values inside `headers` or `extra_headers` as confirmed forms. LiteLLM also accepts arbitrary provider-specific arguments, so credentials passed under other names were captured in the same way. Credentials that LiteLLM resolved from environment variables, global LiteLLM configuration or a cloud provider's default credential chain were not affected, because they never appeared among the call's arguments.

Per-call credentials are the usual pattern in multi-tenant gateways, bring-your-own-key products and RAG backends that select a provider key per customer. In those designs the trace store collected a set of customer or tenant provider keys, readable by everyone with access to the observability project. Braintrust published a SQL query for its sandbox that finds spans whose metadata contains common credential fields without returning their values, and noted that an empty result does not rule out credentials stored under custom argument names.

The npm SDK had the same flaw in a narrower form. GHSA-h8xp-g5cq-35xw (CVE-2026-85273) covered `wrapClaudeAgentSDK()` and Braintrust auto-instrumentation from `braintrust` 0.4.0 up to 3.23.1, which recorded an `apiKey` passed in the options of `query()` into span metadata.

This site rates the mechanism medium, below the CVSS 7.7 headline. The exposed data was highly sensitive, but capture required a non-default calling pattern, and the readers were the customer's own Braintrust project members and the vendor, not other tenants or unauthenticated parties. No cross-customer access was reported.

## Mitigation

Upgrade `braintrust` to 0.28.0 or later on PyPI, and to 3.23.1 or later on npm. The patched Python release records only an allowlist of known-safe LiteLLM request parameters. Credentials, headers, transport configuration and unknown provider arguments are dropped. Rotate every provider key and cloud credential that was passed as a call argument while an affected version was active, whether or not the traces are later deleted, and then run the vendor's query to find and remove affected span metadata. Where an upgrade is not yet possible, supply credentials through the environment or the provider's credential chain, register a `braintrust.set_masking_function()` that keeps only reviewed keys (available from 0.2.5), or disable LiteLLM instrumentation with `auto_instrument(litellm=False)`.

Instrumentation that records whatever a call received will also record the credentials that call received. Telemetry for model calls has to be built from an allowlist of fields, because the argument list of an LLM client is an open set that includes secrets.
