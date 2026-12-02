---
caseId: "234"
title: "Milvus's management port accepted unauthenticated configuration writes, so one request could switch off data-plane authentication cluster-wide"
filed: "2026-12-02"
filedDisplay: "02 Dec 2026"
firstObserved: "24 Nov 2026"
severity: high
category: "Configuration / default-settings failure"
status: "Patched"
affectedSystems: "Milvus (github.com/milvus-io/milvus, 2.6.16 through 2.6.24 and 3.0.0 through 3.0.2); fixed releases 2.6.25 and 3.0.3 stay exposed until the operator enables common.security.managementMetricsOnly (2.6) or common.security.adminAuthEnabled (3.0), both of which default to false"
cve: "No CVE assigned as of writing; tracked as GHSA-v48h-wg8v-4qxq (CWE-306, CVSS 3.1 9.8)"
readTime: "4 min read"
related: ["037", "100", "119"]
---

## Summary

Milvus runs an HTTP management listener, normally on port 9091, beside its data-plane API. In affected releases the `/management/config/alter` and `/log/level` endpoints on that listener required no authentication, and enabling `common.security.authorizationEnabled` did not cover them. A caller who could reach the listener on MixCoord or a standalone process could write persistent cluster configuration, including the setting that turns data-plane authentication off. This is the third authentication failure published for the same port, after the REST API exposure in case 037 and `/management/stop` in case 100.

## What was observed

Milvus published GHSA-v48h-wg8v-4qxq on 24 Nov 2026, consolidating eight duplicate reports and crediting eight researchers. No CVE was listed at publication.

`/management/config/alter` wrote updates and removals directly into the cluster's etcd configuration namespace. The handler did not restrict which keys it would write; the existing immutable-key and message-queue-type checks did not cover authentication, superuser, access-log, telemetry or plugin settings. An etcd override takes precedence over the YAML file and environment values and survives restarts, so a change persisted even though the operator's configuration file still showed the original value.

```
# management listener (default :9091), no credentials
POST /management/config/alter
  common.security.authorizationEnabled = false   # persisted to etcd
# Proxy gRPC interceptors read the flag per request -> auth and privilege checks skipped
# with auth off, changing superUsers skips old-password verification on credential update
```

The advisory listed five outcomes of the write path: data-plane authentication disabled, giving read, modify and delete access to stored collections; `superUsers` changed, enabling persistent credential takeover; access-log output redirected, creating or appending files as the Milvus process user; OTLP and Jaeger exporters redirected to an attacker-chosen endpoint; and an invalid plugin path persisted, preventing the next startup. One of the consolidated reports chained the access-log write into command execution on 3.0.2, but only in a container running as root with a cron consumer; the official 3.0 images run as an unprivileged user without cron, and the advisory stated the confirmed impact as file creation, not code execution. Exploiting disabled authentication also required reaching the data-service port.

The fix did not close the hole by default. Version 3.0.3 added `common.security.adminAuthEnabled`, which requires root HTTP Basic credentials for management routes; 2.6.25 added `common.security.managementMetricsOnly`, which reduces the listener to metrics and probes. Both default to `false` for compatibility, and three of the consolidated reports confirmed that 3.0.3 remained exploitable with the setting left off.

This file rates the issue high. The vector store behind a RAG deployment holds the indexed corpus, the listener is the one operators expose for Prometheus scraping, and an upgrade alone leaves the deployment in its vulnerable state.

## Mitigation

Upgrade to 3.0.3 or 2.6.25 and then set `common.security.adminAuthEnabled=true` (3.0) or `common.security.managementMetricsOnly=true` on every process followed by a restart (2.6). Verify that anonymous and non-root management requests are rejected. A related sensitive-configuration read issue on the same listener, GHSA-wmff-wfqp-j3gr, is fixed in the same releases and is active by default.

Restrict port 9091 to monitoring and administration hosts regardless of version. If exposure is suspected, inspect etcd configuration overrides, restore trusted values, rotate credentials, and check access-log paths and telemetry destinations; re-enabling the authentication flag does not undo password changes, written files or redirected exporters. A metrics port that can write configuration is an administrative port, and a fix shipped behind a default-off flag protects only the operators who read the advisory.
