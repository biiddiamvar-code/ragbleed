---
caseId: "225"
title: "mcp-server-fetch's SSRF guard fell back to Python's is_global for unlisted ranges, which classified IPv6 site-local fec0::/10 as public"
filed: "2026-11-26"
filedDisplay: "26 Nov 2026"
firstObserved: "11 Nov 2026"
severity: low
category: "Configuration / default-settings failure"
status: "Patched"
affectedSystems: "mcp-server-fetch (PyPI, modelcontextprotocol/servers, >=2026.10.10, <2026.11.11; fixed in 2026.11.11)"
cve: "CVE-2026-134492 (GHSA-3rxj-6jhw-qfv7, CWE-918, CVSS 4.0 2.3 per CNA, CVSS 3.1 3.1 per advisory)"
readTime: "3 min read"
related: ["160", "120"]
---

## Summary

By 2026.10.10 the reference `mcp-server-fetch` server carried a destination-address guard, absent in the releases covered by case 160. The guard, `_is_public_address`, checked an explicit list of non-public ranges and then deferred to Python's `ipaddress` classification for everything else. That list omitted the deprecated IPv6 site-local block `fec0::/10`, which the standard library reports as global, so a model-supplied URL such as `http://[fec0::1]/` passed the check. Version 2026.11.11 closes the gap.

## What was observed

GitHub advisory GHSA-3rxj-6jhw-qfv7 was published in `modelcontextprotocol/servers` on 11 Nov 2026 and credits ShieldPi1, who reported privately under the repository's security policy. Anthropic, as CNA, assigned CVE-2026-134492 on 21 Nov 2026 and the record was published on 23 Nov 2026. The defect sat in `_is_public_address` in `src/mcp_server_fetch/server.py`, present from 2026.10.10.

The function rejected a fixed set of loopback, private, link-local, and metadata ranges and then returned `ip.is_global and not ip.is_multicast` for any address outside that set. Neither `fec0::/10` nor `::ffff:0:0/96` was on the list, and Python's `ipaddress` module treats `fec0::1` as global. The guard was therefore allow-by-default for any range its authors had not enumerated and the standard library happened to classify as public.

```
# Illustrative, mcp-server-fetch 2026.10.10 - 2026.11.10
# _is_public_address("fec0::1")
#   not in explicit blocklist
#   -> return ip.is_global and not ip.is_multicast   # True for fec0::/10
# fetch {"url": "http://[fec0::1]/admin"}  -> request issued
```

The reporter tested a 36-case matrix of bypass forms against the guard, including multi-hop and 307/308 redirects, protocol-relative and userinfo URLs, trailing-dot and uppercase hosts, `0.0.0.0`, `[::]`, full-octal IPv4, and mapped and NAT64 encodings. All of those were refused, as was `[::ffff:0:127.0.0.1]`. The single confirmed escape was the site-local block.

The rating is low, in line with the vendor scores. `fec0::/10` was deprecated in 2004 and, as the advisory notes, usually has no route on a modern kernel. Exploitation required a host network that still assigned site-local addresses to internal services, plus an injection path that steered the agent's fetch call. Third-party aggregators listed a CVSS 3.1 score of 7.3 that neither the advisory nor the CNA supports.

## Mitigation

Upgrade `mcp-server-fetch` to 2026.11.11 or later. Where site-local IPv6 is still in use, enforce egress filtering at the network layer for hosts running agent fetch tooling rather than relying on the in-process guard.

The advisory's recommended fix states the broader lesson: deny by default on `not ip.is_global` and block known-misclassified ranges explicitly. A blocklist that ends in a permissive fallback inherits every edge case in the classifier it falls back to.
