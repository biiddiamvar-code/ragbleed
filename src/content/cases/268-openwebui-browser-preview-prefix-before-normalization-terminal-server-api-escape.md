---
caseId: "268"
title: "Open WebUI added the preview-session prefix before normalizing the page path, letting a previewed page reach the terminal server's file and command endpoints"
filed: "2026-12-24"
filedDisplay: "24 Dec 2026"
firstObserved: "17 Dec 2026"
severity: medium
category: "Access control / cross-tenant leakage"
status: "Patched"
affectedSystems: "Open WebUI (pip package, >=0.13.0, <0.13.5) with a terminal server connection configured"
cve: "CVE-2026-154786 (GHSA-p369-m483-pcw7, CWE-22, CVSS 3.1 9.6)"
readTime: "4 min read"
related: ["156", "193", "205"]
---

## Summary

Open WebUI can preview web pages through a proxy to a connected terminal server. The proxy joined the session's path prefix to the requested page path and only then resolved parent-directory segments, so those segments could remove the prefix. A page opened in the preview could reach other terminal server endpoints with the connection's credentials, including those that read files and run commands. The flaw was introduced in 0.13.0 and fixed in 0.13.5.

## What was observed

The maintainers published the advisory on 17 Dec 2026, crediting seslo82 and a3fckx as reporters. The CVE record followed on 24 Dec. The fix had shipped on 25 Nov in 0.13.5. The mechanism below was confirmed by comparing the published 0.13.4 and 0.13.5 packages.

The preview route handled two kinds of session. The file-preview branch cleaned the caller's path before adding its prefix. The browser branch did not:

```python
# routers/terminals.py, 0.13.4 (abridged)
# files branch:    clean = sanitize(path); path = "files/serve/" + clean
# browser branch:  path = "browser/view/<sid>/<capability>/" + path
#                  sanitize(path) runs later, on the joined string
```

The sanitizer rejected a path that climbed above its own starting point. Given only the caller's portion, it refused the traversal. Given the joined string, it saw four legitimate segments followed by four parent segments, resolved them to nothing and returned a valid path outside the preview. Both results were reproduced for this file by running the 0.13.4 function in isolation.

A separate check refused three administrative path prefixes on the terminal server. Everything else was reachable with any HTTP method. The advisory lists reading, writing and deleting files, and running shell commands as the terminal service account. The previewed page could also read the responses. The iframe sandbox did not prevent the attack. The escape was confined to the terminal server behind that preview and did not extend to Open WebUI's own API or to other connections.

Access outlasted the preview. The preview token was issued without an expiry, and the advisory states that it kept working after the preview closed, after sign-out and across restarts, until the user lost access to the connection or the account was removed.

Two conditions applied. An administrator had to have configured a terminal server connection, which a default install does not have. A user with access to that connection then had to open a page containing attacker-controlled content in the Browser tab. This file rates the case medium for those reasons, below the advisory's 9.6. Where a terminal server was connected, the practical impact was high.

## Mitigation

Upgrade to 0.13.5 or later. The browser branch now cleans the page path on its own and rejects it if it does not resolve cleanly, before the prefix is added. The advisory states that no configuration change is needed.

The advisory gives no workaround. Because the flaw depends on a terminal server connection, removing that connection, or setting `ENABLE_TOOL_SERVERS` to false, closes the route until the upgrade. The second option disables other tool servers as well.

Where an affected version was used to preview untrusted pages, review the terminal server's logs for file and command requests that no user made, and rotate any credentials its service account could read. Run terminal servers in an isolated container with no access to unrelated secrets.

A prefix confines a path only if the path is normalized before the two are joined. Afterwards, the check can no longer tell which segments were trusted.
