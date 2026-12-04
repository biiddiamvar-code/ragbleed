---
caseId: "239"
title: "LLMKube passed Model.spec.source absolute paths unchecked to os.Open and a hostPath volume, letting namespace users read the controller's token and node files"
filed: "2026-12-04"
filedDisplay: "04 Dec 2026"
firstObserved: "05 Jul 2026"
severity: medium
category: "Access control / cross-tenant leakage"
status: "Patched"
affectedSystems: "LLMKube Kubernetes operator (Go module github.com/defilantech/llmkube, <= 0.8.28; fixed in 0.9.0) with model caching enabled (the default in the CLI and Helm chart)"
cve: "CVE-2026-68903 (GHSA-jw3m-8q7m-f35r, CWE-22, CVSS 3.1 7.7)"
readTime: "4 min read"
related: ["107", "220", "211"]
---

## Summary

LLMKube, a Kubernetes operator that deploys llama.cpp-based inference services from `Model` and `InferenceService` custom resources, accepted any absolute path or `file://` URI as a model source. The controller opened that path inside its own pod and, separately, mounted it from the node into the inference pod's init container as a `hostPath` volume, copying the file into the model cache in both cases. A namespace user with write access to the two resource types could read the controller's service-account token or arbitrary files on the scheduling node. Fixed in 0.9.0 by an operator-configured path allowlist that is empty by default.

## What was observed

The advisory, GHSA-jw3m-8q7m-f35r, credited EQSTLab. The fix and the 0.9.0 release shipped on 5 Jul 2026; the advisory and CVE-2026-68903 were published on 18 Nov 2026.

The `Source` field's CRD validation pattern included an explicit branch, `^/[^\s]+$`, that admitted any non-whitespace absolute path. In the controller, `isLocalSource()` treated anything beginning with `/` or `file://` as local, and `getLocalPath()` only stripped the `file://` prefix, with no canonicalisation or root check. The value then reached two sinks.

The first was `copyLocalModel`, where the controller called `os.Open()` on the path and copied the bytes into the model-cache PVC. Pointing the source at `/var/run/secrets/kubernetes.io/serviceaccount/token` placed the controller's own token in a cache entry the tenant could subsequently read. The second was `buildModelStorageConfig`, which turned the same path into a `HostPathVolumeSource` mounted read-only at `/host-model/model.gguf` in the generated Deployment's init container. When the pod scheduled, the init container copied the node file into the cache. A sanitiser in `filename.go` existed but constrained only the destination basename, never the host path.

```yaml
# Model CR, namespace-scoped
spec:
  source: /etc/kubernetes/kubelet.conf   # matched ^/[^\s]+$; mounted from the node
# an InferenceService referencing this Model then reads /models/<cacheKey>/<file>
```

The `hostPath` sink was armed by model caching, which the advisory and fix both state was enabled by default (`modelCache.enabled: true` in the Helm chart). The same fix also closed a related controller-side SSRF: metadata and revalidation fetches for `http(s)://` sources had no network restriction and could be pointed at cloud metadata or internal services.

The CVSS 3.1 score is 7.7. This file rates the issue medium. The attacker needed create/update rights on `Model` and `InferenceService` resources and pod-log access, which is a deliberately granted tenant role rather than anonymous reach, and impact depended on what the controller's service account and the node held. Where those rights were granted, the result was a namespace-to-node and namespace-to-cluster escape.

## Mitigation

Upgrade LLMKube to 0.9.0 or later. Local and `file://` sources are now rejected unless they clean, via `filepath.Clean`, to a location under a root listed in `--allowed-host-path-roots` (Helm `modelSource.allowedHostPathRoots`, empty by default), and the check runs both before `os.Open` and before the `hostPath` volume is built. Remote fetches go through a guarded client that refuses loopback, link-local, RFC 1918, CGNAT, ULA and NAT64 destinations unless listed in `modelSource.allowedRemoteHosts`. The upgrade is breaking for clusters that relied on local sources. Delete and recreate any existing `InferenceService` whose source falls outside the allowlist: a pod created before the upgrade keeps its mount. Rotate the controller's service-account token if untrusted users held `Model` write access on an affected version.

An operator that turns a tenant-supplied string into a `hostPath` volume has delegated node filesystem access to every namespace that can write its custom resources.
