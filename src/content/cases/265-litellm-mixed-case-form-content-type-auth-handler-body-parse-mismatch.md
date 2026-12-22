---
caseId: "265"
title: "LiteLLM's authentication layer and route handlers parsed the same request body differently, so a mixed-case form Content-Type hid restricted fields from every virtual-key body check"
filed: "2026-12-22"
filedDisplay: "22 Dec 2026"
firstObserved: "18 Dec 2026"
severity: high
category: "Access control / cross-tenant leakage"
status: "Patched"
affectedSystems: "litellm proxy (PyPI, <1.108.33; >=1.109.0, <1.112.9; >=1.113.0, <1.113.7; >=1.114.0, <1.114.1)"
cve: "No CVE assigned as of writing; tracked as GHSA-6g5v-v6mm-qqfv (CWE-436, CVSS 3.1 9.9)"
readTime: "4 min read"
related: ["209", "204", "183"]
---

## Summary

The LiteLLM proxy read each request body twice: once during authentication, to enforce the virtual key's restrictions, and again in some route handlers. For a form `Content-Type` written in mixed case, the authentication read produced an empty body while the handler parsed the same bytes as JSON. The checks passed because they had nothing to inspect. Any holder of a valid virtual key could redirect provider requests and read the proxy's environment variables, including the master key. Fixed in 1.108.33, 1.112.9, 1.113.7 and 1.114.1.

## What was observed

BerriAI published GHSA-6g5v-v6mm-qqfv on 18 Dec 2026, crediting jakored1. It was one of five LiteLLM advisories released that day, after a two-week embargo during which fixed images were available only from the vendor's private registry.

A comparison of the 1.114.0 and 1.114.1 packages showed where the two readings separated. LiteLLM decided whether a body was a form by lowercasing the media type. It then handed form bodies to Starlette, whose `request.form()` compares the parsed media type with lowercase constants:

```python
# authentication, 1.114.0 (abridged)
# is_form_content_type(ct)   -> True    LiteLLM lowercases the media type
# await request.form()       -> {}      Starlette sees no form type it knows
# body checks run on {}      -> pass
# handler: loads(await request.body())  -> the real JSON fields
```

When Starlette does not recognize the type, it returns an empty form and leaves the body unread. The empty result was cached as the parsed body, and the original bytes remained available to any handler that read them directly. The rerank endpoint did so in 1.114.0; 1.114.1 switched it to the shared parser. Routes that did not re-read the body were not affected.

The mismatch also depended on a third component. Starlette delegates header parsing to `python-multipart`. In a local check for this file against Starlette 1.11.2, `python-multipart` 0.0.27 through 0.0.32 preserved the case of some mixed-case headers and reproduced the empty form with an unread body. Version 0.0.33 lowercased them and did not. LiteLLM 1.114.0 accepted any version from 0.0.27. The advisory does not discuss this dependency, and the check covered only the parsing step, not a running proxy.

The skipped checks were the ones that stop a caller from choosing where the proxy sends its credentials. According to the advisory, a key limited to a single model could make the proxy send provider requests to an address of the caller's choice, exposing the configured provider API key or reaching internal hosts. The caller could also read environment variables, including the master key, database URL and cloud credentials. The master key grants full administrative access.

The code had anticipated this class of fault. A docstring in the 1.114.0 parser warned that `request.form()` returns empty data for non-canonical types, "leaving the auth-time pre-read and the handler's read seeing different payloads." The guard written against it did not account for letter case.

## Mitigation

Upgrade to 1.108.33, 1.112.9, 1.113.7, 1.114.1 or a later release. Confirm that `general_settings.parse_request_body_like_route` is not set to `false`; that setting restores the old parsing and the flaw with it. If an upgrade must wait, the vendor's workaround is to reject, at a reverse proxy, any request whose `Content-Type` media type is not entirely lowercase. Updating `python-multipart` alone should not be treated as a fix; the advisory does not list it as one.

Moving to 1.108.21 or 1.111.1 is not sufficient. Those releases closed only GHSA-pr9m-xfj5-j534, an unauthenticated path to administrator takeover through spend-log query injection. The four patched versions above cover all five advisories.

On proxies where virtual keys were issued to users who are not fully trusted, search logs for mixed-case form content types. If any are found, rotate the master key, provider keys and database credentials.

An authorization check applies only to the bytes it parsed. Where a handler parses the request again, the check should pass its own result forward rather than trust the second reading to agree with the first.
