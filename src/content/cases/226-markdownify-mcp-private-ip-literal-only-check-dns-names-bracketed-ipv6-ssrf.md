---
caseId: "226"
title: "markdownify-mcp validated fetch targets with a literal-IP classifier, so hostnames, bracketed IPv6, and scp-style git URLs passed its SSRF check"
filed: "2026-11-27"
filedDisplay: "27 Nov 2026"
firstObserved: "25 Nov 2026"
severity: high
category: "Configuration / default-settings failure"
status: "Patched"
affectedSystems: "markdownify-mcp (npm mcp-markdownify-server, <=1.1.0; fixed in 1.2.0)"
cve: "CVE-2026-137308 (GHSA-pxwh-pcrm-vrm3, CWE-918; the CVE ID is listed by HOL Guard and was not yet shown on the GitHub advisory at time of filing)"
readTime: "4 min read"
related: ["015", "120", "225"]
---

## Summary

markdownify-mcp converts web pages, YouTube transcripts, Bing results, and git repositories into Markdown for an agent's context. Its SSRF guard passed the parsed URL hostname to the `private-ip` package, which classifies only literal IP addresses and returned no verdict for DNS names or bracketed IPv6 literals. Any hostname, including `localhost` and `metadata.google.internal`, and any `[::1]`-style literal therefore passed the check. Version 1.2.0 replaced the guard with range-based, DNS-resolving, per-redirect validation.

## What was observed

GitHub advisory GHSA-pxwh-pcrm-vrm3 was published by the maintainer, zcaceres, on 25 Nov 2026 and credits P0LESTAR and GeniusKangaroo as finders. It rates the issue High. HOL Guard lists the same flaw as CVE-2026-137308 with a CVSS score of 8.3 whose scorer is not named. The affected tools were `webpage-to-markdown`, `youtube-to-markdown`, `bing-search-to-markdown`, and `git-repo-to-markdown`.

`validateUrl()` took `new URL(url).hostname` and asked `private-ip` whether it was private. That package parses literal addresses only. For a DNS name it returned `undefined`, which the guard did not treat as a refusal, so loopback names, `*.localhost`, cloud metadata hostnames, and external names that resolve to internal addresses all passed. `URL.hostname` also retains the brackets on IPv6 literals, so `[::1]` reached the classifier in a form it could not parse and passed the same way. Where `private-ip@3.0.2` did parse the input, it classified IPv4-mapped forms such as `::ffff:7f00:1` and `::ffff:a9fe:a9fe`, and the multicast address `224.0.0.1`, as public.

```
# Illustrative, mcp-markdownify-server <= 1.1.0
# validateUrl("http://metadata.google.internal/...")
#   hostname = "metadata.google.internal"
#   privateIp(hostname) -> undefined        # not an IP literal; no verdict
#   -> allowed
# validateUrl("http://[::1]:8080/")
#   hostname = "[::1]"                      # brackets retained
#   privateIp(hostname) -> undefined -> allowed
```

`validateRepoUrl()`, used by the git tool, checked only the scheme of `://` URLs and accepted scp-style SSH targets (`git@host:path`, `host:path`) without any host validation at all.

The rating is high. The guard failed under default configuration, the bypasses required no unusual encoding, and the reachable targets included cloud instance metadata endpoints that return credentials. The URL argument is model-supplied, so the trigger is any content that steers the agent's tool call: a prompt-injected page, document, or search result.

## Mitigation

Upgrade to `mcp-markdownify-server` 1.2.0 or later. The fix removed `private-ip`, blocked IANA special-purpose ranges through `node:net` `BlockList`, resolved every hostname with `dns.promises.lookup` (`all: true`, `verbatim: true`) and failed closed on resolution errors, rejected `localhost`, `*.localhost`, `*.local`, and `*.internal` names, repeated these checks on every redirect hop, and refused scp-style SSH repository targets. Hosts running document-fetching MCP tools should also enforce egress filtering and IMDSv2 at the network layer.

An address classifier that returns no answer for input it cannot parse is not a deny decision. The guard treated silence as approval, and every hostname on the network was silent.
