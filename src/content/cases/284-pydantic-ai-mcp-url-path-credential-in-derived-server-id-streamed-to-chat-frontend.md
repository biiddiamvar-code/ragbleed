---
caseId: "284"
title: "Pydantic AI built an MCP server's identifier from the end of its URL and streamed it to the chat frontend, exposing credentials carried in the URL path"
filed: "2027-01-02"
filedDisplay: "02 Jan 2027"
firstObserved: "21 Oct 2026"
severity: medium
category: "Access control / cross-tenant leakage"
status: "Patched"
affectedSystems: "pydantic-ai and pydantic-ai-slim (PyPI, >=2.57.0, <2.60.0) using the MCP capability with AG-UI or Vercel AI streaming"
cve: "CVE-2026-142788 (GHSA-mgmv-r532-pg36; CWE-201, CVSS 3.1 6.5)"
readTime: "4 min read"
related: ["218", "260", "051"]
---

## Summary

When a developer gave Pydantic AI an MCP server URL without naming the server, the library made a name from the hostname and the last part of the URL path. Some MCP services place an access key in that position. From version 2.57.0 the name was also sent to chat frontends with certain tool results, so a user of the chat application could read the key. Version 2.60.0 builds the name from the hostname only.

## What was observed

The fix was merged on 21 Oct 2026 in pull request #10807 and released in 2.60.0 on 23 Oct. Pydantic published GHSA-mgmv-r532-pg36 on 4 Nov 2026, and the CVE record followed on 7 Dec. This file relies on those records and on the source code.

The identifier existed for internal purposes, such as giving durable operations a stable name:

```python
# capabilities/mcp.py, 2.59.0 (abridged, comments added)
slug = path.split('/')[-1]          # last part of the URL path
return f'{host}-{slug}'             # used when no id= was given

# ui/_utils.py, 2.57.0 to 2.59.0
payload['serverId'] = payload['serverHash'] = app['toolset_id']
                                    # sent to the browser
```

The identifier calculation was run for this file with a dummy URL, `https://mcp.example.com/s/DUMMY-KEY`. Version 2.59.0 returned `mcp.example.com-DUMMY-KEY`, and version 2.60.0 returned `mcp.example.com`. Version 2.56.0 produced the same unsafe name as 2.59.0, but its frontend code did not send it. The exposure began when 2.57.0 added support for MCP Apps, a feature that lets a tool result carry an interactive view for the chat window. The streaming step was read in the source and not reproduced.

According to the advisory, all of these conditions had to hold:

- The `MCP` capability was configured with `url=`, had no `id=`, and ran locally, which is the default in version 2.
- The URL carried a credential in its last path segment.
- The server exposed MCP Apps tools.
- The application streamed runs through `AGUIAdapter` or `VercelAIAdapter`.

The reader was an authenticated user of the chat application who could inspect their own event stream and ask the agent to use the server's tools. The advisory says the value could also be stored in dumped message history. Anyone holding the key could then contact the MCP server directly, outside the limits set by the application.

An earlier advisory, GHSA-xv4x-g8mx-ch56 of 20 Oct 2026, had described the same identifier reaching telemetry traces. Its fix in 2.58.0 covered the traces. The frontend channel stayed open in 2.58.0 and 2.59.0.

This file rates the case medium, in line with the vendor. The leaked value could be a working credential shared by the whole application, but the four conditions narrow the affected population. CISA's assessment on 10 Dec 2026 recorded no known exploitation.

## Mitigation

Upgrade to 2.60.0 or later. Applications that stopped at 2.58.0 or 2.59.0 after the telemetry advisory remain exposed through the frontend.

Two effects of the upgrade need planning:

- Two servers on the same hostname now derive the same name, and the library asks for an explicit `id=` on each.
- Under Temporal, DBOS or Prefect, the names of durable operations change. Let workflows in progress finish first.

If an upgrade must wait, pass an explicit `id=` that contains no secret. This changes the same durable operation names.

Rotate any MCP credential that was carried in a URL path while an affected version was in use. Upgrading does not remove it from stored message history, browser logs or traces. Where the server supports it, send the credential in a header instead of the URL.

A name derived from a secret is a copy of the secret. Identifiers should come from values that are safe to display, because they tend to be reused in places their author did not plan for.
