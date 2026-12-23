---
caseId: "266"
title: "LiteLLM wrote request fields into its spend log without checking their types, letting a crafted value alter the database query and create a proxy administrator"
filed: "2026-12-23"
filedDisplay: "23 Dec 2026"
firstObserved: "18 Dec 2026"
severity: high
category: "Access control / cross-tenant leakage"
status: "Patched"
affectedSystems: "litellm proxy with a database (PyPI, <1.108.33; >=1.109.0, <1.112.9; >=1.113.0, <1.113.7; >=1.114.0, <1.114.1); reachable without a key in <1.108.21 and >=1.109.0, <1.111.1"
cve: "No CVE assigned as of writing; tracked as GHSA-w3rf-r5cc-8jcg (CWE-502 / CWE-943, CVSS 3.1 8.8) and GHSA-pr9m-xfj5-j534 (CWE-288 / CWE-943, CVSS 3.1 9.8)"
readTime: "4 min read"
related: ["265", "057", "158"]
---

## Summary

The LiteLLM proxy records each request in a spend-log table. Some of the recorded values came from the request and were passed to the database layer without a type check, so a structured value in a column meant for plain text could change the query. A caller with any valid virtual key could use this to create a `proxy_admin` user and a key for it. In releases before 1.108.21 and 1.111.1, a request that failed authentication reached the same write, so no key was needed.

## What was observed

BerriAI published both advisories on 18 Dec 2026, crediting Paul, working with Anthropic's Claude. The vendor states that GHSA-pr9m-xfj5-j534 "is not a separate vulnerability": it covers the unauthenticated route into the injection described in GHSA-w3rf-r5cc-8jcg. Case 265 covers a different flaw from the same release batch.

The advisories do not name the request fields involved. A comparison of the published packages for this file showed what the two fixes changed.

```python
# spend-log write, 1.114.0 -> 1.114.1 (abridged)
# before: row = jsonify_object(entry)
# after:  row = jsonify_object(conform_spend_log_columns(entry))
#         # each scalar column must hold its declared type;
#         # anything else becomes null or an empty value
```

Version 1.114.1 added a module that reads the column types of the `LiteLLM_SpendLogs` table from the Prisma schema. It is applied when the log payload is built and again before the row is written. In 1.114.0 neither step checked that a value matched its column.

The unauthenticated route existed because LiteLLM also logs failures. By default, a rejected request still produced a spend-log row. Versions 1.108.21 and 1.111.1, uploaded on 28 and 29 Nov 2026, closed that route. The 1.111.1 code marks refusals raised before the credential is authenticated, and the failure logger skips them. The injection itself remained open to any key holder until the 18 Dec releases.

Administrator access led further. According to the advisory, a `proxy_admin` could define a `custom_code` guardrail whose code escaped its sandbox and ran commands as the proxy process. The vendor states that this access stays within the container. The container's environment holds the master key, salt key, database URL and provider credentials.

The preconditions were ordinary: a configured database, with spend or error logging left at its default. The advisories do not say whether the flaw was exploited.

## Mitigation

Upgrade to 1.108.33, 1.112.9, 1.113.7, 1.114.1 or a later release. Versions 1.108.21 and 1.111.1 are not sufficient; they removed only the unauthenticated route. The vendor also lists the private-registry images v1.108.23-lts-enterprise.1 and v1.112.1-enterprise.1, or later, as containing this fix.

If an upgrade must wait, set both `disable_spend_logs: true` and `disable_error_logs: true` under `general_settings`, and do not enable the `custom_code` guardrail. This removes the vulnerable write at the cost of spend attribution.

An upgrade does not remove an administrator that was already created. Review `proxy_admin` users, their keys and all `custom_code` guardrails for entries nobody can account for. If any are found, rotate the master key, provider keys and database credentials.

Logging is often treated as a passive step that runs after the security decision. Here it was a database write fed by the caller, and it ran even when the decision was to refuse.
