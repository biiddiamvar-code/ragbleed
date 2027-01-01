---
caseId: "281"
title: "LlamaIndex's requests tool chose credentials with one URL parser and connected with another, so a backslash in the URL sent a trusted domain's API key to a different host"
filed: "2027-01-01"
filedDisplay: "01 Jan 2027"
firstObserved: "02 Dec 2026"
severity: medium
category: "Prompt injection (direct or indirect)"
status: "Disclosed, patch guidance pending"
affectedSystems: "llama-index-tools-requests (PyPI, <=0.8.0) with domain_headers configured"
cve: "CVE-2026-142197 (CNA: VulnCheck; CWE-436, CVSS 4.0 6.0, CVSS 3.1 5.3)"
readTime: "4 min read"
related: ["277", "210", "012"]
---

## Summary

The `RequestsToolSpec` tool lets a LlamaIndex agent make HTTP requests, and it can attach secret headers to requests for named domains. It decided which headers to attach with Python's `urlparse()`, then handed the same URL to the `requests` library, which reads some URLs differently. A URL containing a backslash could match a trusted domain in the first step and connect to another host in the second. The trusted domain's credentials went with it. No fixed release existed when this file was written.

## What was observed

VulnCheck published CVE-2026-142197 on 2 Dec 2026 and credited Zachariah Mithani of AploSec. This file also relies on the package source and on a local test.

The tool takes a `domain_headers` setting that maps a hostname to the headers it should receive, typically an `Authorization` token or an API key. The package README presents this as a security measure: the operator must name the host that each set of headers is for. The model supplies the URL.

```python
# RequestsToolSpec, 0.8.0 (abridged, comments added)
def _get_domain(self, url):
    return urlparse(url).hostname            # host used to pick the secret headers

requests.get(url, headers=self._get_headers_for_url(url_template), ...)
                                             # requests parses the URL again to connect

# http://other-host\@api.example.com/x
#   urlparse():  api.example.com   -> that domain's headers are attached
#   requests:    other-host        -> the connection goes here
```

The two parsers disagree about the backslash. `urlparse()` treats everything before the `@` as login details and takes the host from what follows. `requests` ends the host at the backslash and treats the remainder as the path.

The behaviour was reproduced for this file with version 0.8.0 from PyPI, `requests` 2.34.2 and `urllib3` 2.8.1, using dummy credentials and a local listener. The listener received both the `Authorization` header and a custom API key header configured for `api.example.com`. A plain URL for the same listener received neither. The GET and POST tools were tested. The PATCH, PUT and DELETE tools use the same header lookup.

An attacker needed influence over the URL. The CVE record names two routes: prompt injection and a URL supplied by a user. In a RAG deployment the first includes any retrieved document that persuades the agent to fetch a link. The attacker also had to know or guess a configured domain name.

This file rates the case medium, in line with the CVE. The leaked header is a working credential for the trusted service. However, `domain_headers` is empty by default, and the model has to pass on an unusual URL unchanged. CISA's assessment on 3 Dec 2026 recorded no known exploitation.

## Mitigation

Version 0.8.0 was still the newest release on PyPI on 1 Jan 2027, and the repository's main branch contained the same code. Some vulnerability databases advise updating to the latest version. That does not help, because the latest version is affected.

Until a fix ships, reject any URL that contains a backslash before the tool runs. Overriding the tool's `_valid_url` method in a subclass to do this blocked the request in the local test. It covers the reported input but not every possible parser difference. A stronger wrapper lets `requests` prepare the URL first, reads the host from the prepared result, and selects headers from that.

Two further controls reduce the impact:

- Restrict outbound traffic from the agent to the hosts it needs, so a redirected request cannot leave the network.
- Give each credential in `domain_headers` the narrowest scope available.

If an exposed agent handled untrusted content, search tool-call logs for URLs containing `\` or `%5C`, and rotate any key whose domain appears after one.

A check on a URL is reliable only when it uses the same parser as the code that opens the connection.
