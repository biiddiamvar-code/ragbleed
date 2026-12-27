---
caseId: "275"
title: "mcp-atlassian applied its project and space allowlists to search but not to most tools that take an ID, so an agent could read and change Jira and Confluence content outside its scope"
filed: "2026-12-27"
filedDisplay: "27 Dec 2026"
firstObserved: "08 Nov 2026"
severity: medium
category: "Access control / cross-tenant leakage"
status: "Patched"
affectedSystems: "mcp-atlassian (PyPI, sooperset/mcp-atlassian, <0.24.1) with JIRA_PROJECTS_FILTER or CONFLUENCE_SPACES_FILTER set; remaining gaps fixed in 0.24.5 and later"
cve: "CVE-2026-152975 (GHSA-xv8h-26ch-vfh9, CWE-639, CVSS 4.0 8.6 / CVSS 3.1 8.1); follow-up CVE-2026-152948 (GHSA-vhwv-5pg8-hh56, CWE-863, CVSS 4.0 7.1)"
readTime: "4 min read"
related: ["258", "018", "272"]
---

## Summary

mcp-atlassian connects AI agents to Jira and Confluence. Operators can limit it to chosen projects and spaces with two environment variables. Before 0.24.1 those limits were applied to search and to reading a single Jira issue, but not to most other tools. A caller who supplied an issue key or page ID directly could read, change or delete content outside the allowed scope. Version 0.24.1 moved the check in front of every tool, and later releases closed remaining gaps.

## What was observed

The maintainer published the advisory on 8 Nov 2026, the day 0.24.1 was released, and closed thirteen duplicate reports into it. VulnCheck published the CVE record on 15 Dec 2026. The mechanism below was confirmed by comparing the published 0.24.0 and 0.24.1 packages.

The settings are `JIRA_PROJECTS_FILTER` and `CONFLUENCE_SPACES_FILTER`. In 0.24.0 the Jira value was read in the search code, in `get_issue` and in the project listing. The Confluence value was read only in the search code:

```python
# 0.24.0, where the Confluence allowlist was consulted (abridged)
# search(query)              -> allowlist added to the query
# get_page_content(page_id)  -> page fetched by ID, no allowlist check
```

An ordinary search therefore returned correctly restricted results, while most requests by identifier were not restricted at all. The advisory lists comments, worklogs, attachments and Confluence pages as readable this way. It also lists creating, modifying, deleting and moving issues and pages.

The server's own Atlassian permissions remained the outer limit. The flaw mattered where the credential could reach more than the allowlist permitted, which is the situation the allowlist exists for.

The caller did not have to be a malicious user. The arguments are chosen by a model, so instructions hidden in a page the agent reads could ask it to fetch an issue from a restricted project. That path is this file's inference from the design, not a reported incident.

Version 0.24.1 added a guard that runs before every registered tool. Each argument name is classified as identifying scoped content or not. While an allowlist is set, a tool with an unclassified argument is refused.

The first version of the guard skipped empty strings, treating them as omitted arguments. Some tools read an empty string as "no filter". An internal audit found this, along with issue changelogs and rendered comments that could reveal content from outside the allowlist. These were fixed in 0.24.5 as CVE-2026-152948.

This file rates the case medium, below the CVSS score. The allowlists are optional, and the caller already needed access to the server. The content at risk is internal business data, and its reach was bounded by the server's credential.

## Mitigation

Upgrade to a current release. Version 0.24.1 fixes the main flaw and 0.24.5 fixes the empty-argument bypass. VulnCheck lists narrower bypasses of the Jira project filter fixed in 0.24.2, 0.24.8 (CVE-2026-152933) and 0.24.9 (CVE-2026-152929), so 0.24.9 is the lowest sensible target.

Give the server an Atlassian account whose own permissions match the intended scope. The advisory for the follow-up flaw recommends this as the interim workaround, and it holds even when the server's own check fails. Where agents only need to read, use a read-only account.

If an affected version ran with an allowlist set, review the Atlassian audit logs for activity by the server's account in projects and spaces outside the list.

A filter on search limits what an agent can find. Only a check on every identifier limits what it can open.
