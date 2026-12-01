---
caseId: "016"
title: "Asana's MCP server let one company's AI agent see another company's projects"
filed: "2026-07-17"
filedDisplay: "17 Jul 2026"
firstObserved: "04 Jun 2025"
severity: high
category: "Access control / cross-tenant leakage"
status: "Patched"
affectedSystems: "Asana MCP server (opt-in feature, live 01 May 2025 – 04 Jun 2025; offline until 17 Jun 2025)"
cve: "No CVE assigned; hosted service, disclosed directly by Asana to affected customers"
readTime: "4 min read"
related: ["008", "003", "014"]
---

## Summary

Asana's MCP server let AI agents read and act on a workspace's projects, tasks, and comments on a user's behalf. A bug in the server could expose information from one organization's Asana domain to MCP users in other organizations. The feature had been live since 01 May 2025; Asana found the bug on 04 Jun 2025, took the server offline, and restored it on 17 Jun 2025 after a code fix. The root cause was not published and could not be independently verified.

## What was observed

Asana's notice to customers stated that the bug "could have potentially exposed certain information from your Asana domain to other Asana MCP users." Secondary reporting from UpGuard described the exposed data as projects, teams, tasks, and other Asana objects within the scope of the MCP user's permissions; whether that scoping phrase was Asana's wording or the reporter's summary could not be established. Asana attributed the issue to "the bug in our code" and did not describe the mechanism. The Register reported that Asana's incident report gave no details of the coding error and that the company did not answer questions about it, including how many customers were affected. A figure of about 1,000 affected customers circulated in secondary coverage; this file could not trace it to an Asana statement.

This case is filed on the strength of Asana's own disclosure and consistent reporting by several outlets, not on a technical writeup. What is established is the outcome: tenant isolation in the MCP server failed, and objects from one customer's domain became reachable through another customer's MCP session. How the isolation failed is not established.

Asana notified customers whose users had used the MCP server on 16 Jun 2025. It stated the exposure "was not a result of a hack or malicious activity on our systems," and no reporting found evidence of exploitation or that other users actually viewed the data. When service resumed, Asana reset every MCP connection, so each customer had to reconnect manually rather than resuming silently. This file rates the issue high: the server was an opt-in feature, but once enabled it exposed private business data across organizations with no attacker action required.

An earlier version of this file gave the first-observed date as July 2026 and described the root cause as a logic flaw in a tenant-isolation check; both were corrected on 01 Dec 2026.

## Mitigation

The fix was applied server-side by Asana; customers had to reconnect to the MCP server after 17 Jun 2025. Asana asked affected customers to review information accessed through the MCP server during the exposure window and delete any data that did not belong to their organization, and offered logs and metadata for their MCP users on request.

For anyone operating a multi-tenant MCP server, tenant identity has to be enforced on every object the server returns, not assumed from the authentication step that opened the session. An agent will relay whatever the server hands it, and it has no way to notice that a project belongs to someone else.
