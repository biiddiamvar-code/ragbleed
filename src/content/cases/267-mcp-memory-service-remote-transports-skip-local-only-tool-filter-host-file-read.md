---
caseId: "267"
title: "mcp-memory-service applied its local-only tool filter to one HTTP endpoint and not to its Streamable HTTP or SSE transports, so remote callers could ingest host files into the memory store and read them back"
filed: "2026-12-23"
filedDisplay: "23 Dec 2026"
firstObserved: "05 Sep 2026"
severity: medium
category: "Access control / cross-tenant leakage"
status: "Patched"
affectedSystems: "mcp-memory-service (PyPI, doobidoo/mcp-memory-service, <11.11.0) when run with the Streamable HTTP or SSE transport"
cve: "CVE-2026-157284 (GHSA-7crr-2r7w-cpfm, CWE-552, CVSS 4.0 7.1); companion CVE-2026-157276 (GHSA-2hh8-qjxc-43x3, CWE-306, CVSS 4.0 9.3)"
readTime: "4 min read"
related: ["255", "228", "246"]
---

## Summary

mcp-memory-service, a semantic memory store for agents, includes two tools that read files from a path supplied by the caller. The project had classified both as unsafe for remote use and blocked them on its JSON-RPC endpoint. Its Streamable HTTP and SSE transports never applied that block. A remote caller could load host documents into the memory store and retrieve them as memories. The SSE transport also had no authentication. Both flaws were fixed in 11.11.0.

## What was observed

The fix shipped on 5 Sep 2026. VulnCheck published the two CVE records on 22 Dec 2026, crediting alivirgo and Henry Krupp. The GitHub advisory pages could not be retrieved for this file; the mechanism below was confirmed by comparing the published 11.10.0 and 11.11.0 packages.

The restricted tools were `memory_ingest`, which accepts `file_path` or `directory_path`, and `memory_harvest`, which accepts `project_path`. A method named `local_only_tools()` listed them. Its 11.10.0 docstring stated the risk directly: exposing these tools remotely "turns the auth boundary into a confused-deputy primitive."

The method only returned a list. Each transport had to consult it:

```python
# 11.10.0 (abridged)
# web/api/mcp.py          -> checks local_only_tools()   filtered
# run_streamable_http()   -> server.call_tool(...)       no check
# run_sse()               -> server.call_tool(...)       no check, no auth
```

The ingestion handler resolved the supplied path, split the file into chunks and stored each one as a memory. An ordinary memory query then returned the text. The CVE record describes the result as an arbitrary file read. In the 11.10.0 source, `memory_ingest` accepted only files with a registered document loader, such as text, Markdown, PDF, JSON and CSV. Within those formats, any file readable by the server process was in reach.

Access requirements differed by transport. Streamable HTTP checked for an API key or OAuth token when either was configured, and served requests openly when neither was. SSE performed no check in any configuration. The authentication function was defined inside the Streamable HTTP startup routine, where the SSE code could not call it. An operator who had set an API key therefore had no protection on SSE.

Both transports bound to `127.0.0.1` by default, so remote exposure required an operator to change `MCP_SSE_HOST` or publish the port through a proxy or tunnel. This file rates the pair medium for that reason, below the 9.3 score of the SSE record. Where the SSE port was reachable from a network, the practical impact was high: anyone who could connect could read, write and delete memories as well as ingest files.

## Mitigation

Upgrade to 11.11.0 or later. The release moves the filter into the server's own `list_tools()` and `call_tool()` methods, shares one authentication check between the two transports, and refuses to start either on a non-loopback address when no authentication is configured. The later flaw in case 255 is fixed only in 12.11.0, so that version is the better minimum.

Until the upgrade, keep both transports bound to loopback and do not publish the SSE port. An API key protects Streamable HTTP from anonymous callers, but it does not stop a key holder from calling the file tools, and it has no effect on SSE. Run the service under an account that cannot read unrelated documents.

On instances that were reachable remotely, search the store for ingested documents that no one recalls adding. The type `document` is the default for ingested content, but a caller could change it. Copied content stays in the store after the upgrade and remains available to every agent that queries it.

The restriction was correctly identified, documented and implemented once. A rule that each entry point must remember to apply will be missing from the entry point added without it.
