---
caseId: "278"
title: "RAGFlow used caller-supplied owner_ids as the tenant scope when listing search apps, and the fix shipped in 0.25.3 was reverted before 0.26.0"
filed: "2026-12-28"
filedDisplay: "28 Dec 2026"
firstObserved: "11 May 2026"
severity: medium
category: "Access control / cross-tenant leakage"
status: "Patched"
affectedSystems: "RAGFlow (>=0.19.1, <0.25.3; >=0.26.0, <1.0.0)"
cve: "CVE-2026-147808 (CNA: VulnCheck; CWE-639, CVSS 4.0 5.3, CVSS 3.1 4.3)"
readTime: "4 min read"
related: ["264", "196", "176"]
---

## Summary

RAGFlow's endpoint for listing search apps accepted an `owner_ids` parameter and used it as the list of tenants to read from. It never checked that the caller belonged to those tenants, so any logged-in user who knew another tenant's ID could list that tenant's search apps. The chat listing endpoint had the same flaw. A fix shipped in 0.25.3, was reverted three weeks after it was merged, and was absent from 0.26.0 onward. Version 1.0.0 closes the gap again.

## What was observed

The flaw was reported publicly on 11 May 2026 in GitHub issue #14768, which covered both `GET /api/v1/searches` and `GET /api/v1/chats`. VulnCheck published CVE-2026-147808 for the search endpoint on 9 Dec 2026 and credited LeoWSY-Hashblue. This file also relies on the repository's source and commit history.

The 0.27.3 handler shows the mechanism:

```python
# list_searches(), 0.27.3 (abridged, comments added)
owner_ids = request.args.getlist("owner_ids")       # from the client
apps, _ = SearchService.get_by_tenant_ids(owner_ids, current_user.id, ...)
apps = [s for s in apps if s["tenant_id"] in owner_ids]
# the filter compares the results with the request, not with the caller's teams
```

The service method expected a list of tenants the user had already joined, and its parameter was named `joined_tenant_ids`. The handler gave it whatever the client had sent.

The commit history gives this sequence:

- 13 May 2026: pull request #14775 was merged. It rejected any `owner_ids` value outside the caller's own teams, on both endpoints, and added tests. Version 0.25.3 was tagged the same day.
- 5 Jun 2026: pull request #15698 reverted it. The commit message gives no reason. The test asserting that foreign tenant IDs were rejected was replaced by one asserting that results were filtered by the requested IDs.
- 11 Jun 2026: version 0.26.0 was tagged without the check.
- 6 Nov 2026: version 1.0.0 was tagged. Its Go server resolves which resources the caller may read and applies `owner_ids` only as a filter within that set.

An installation upgraded from 0.25.3 to 0.26.0 therefore became vulnerable again.

What the search endpoint exposed depended on the server in use. The CVE record lists names, descriptions and `search_config` settings. In the default Python server, in the releases examined from 0.19.1 to 0.27.3, the listing query returned names, descriptions, creator IDs and owner nicknames, but did not select `search_config`. The optional Go server in 0.26.0 did return it.

The chat endpoint returned more. Its query in 0.27.3 selected the prompt configuration, model settings and linked dataset IDs of each chat assistant, and the response added dataset names. The CVE record does not mention this endpoint. The source shows that it regained the flaw through the same revert.

This file rates the case medium. The vulnerable code ran in the default configuration and crossed the tenant boundary, but it returned configuration and metadata, not documents or conversations. The attacker also needed a valid account and the victim's tenant ID.

## Mitigation

Upgrade to 1.0.0 or later. Do not treat 0.26.x or 0.27.x as fixed because they are newer than 0.25.3. Version 1.0.0 is a major release that replaces the Python server, so test the migration first.

Until the upgrade, set `REGISTER_ENABLED=0` to stop self-registration and restrict network access to the instance. Review access logs for requests to `/api/v1/searches` and `/api/v1/chats` whose `owner_ids` values do not match the requesting user's teams. Remove any secrets or internal details from chat assistant prompts, since other tenants may have been able to read them.

Teams that maintain their own services can take two checks from this case. A filter supplied by the client may narrow an authorized set but must never define it. A revert that deletes a security test should need the same review as the fix it removes.
