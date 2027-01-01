---
caseId: "282"
title: "LiteLLM checked who owned an uploaded file when it was read but not when it was used to start a batch, letting one team run another team's prompts and collect the results"
filed: "2027-01-01"
filedDisplay: "01 Jan 2027"
firstObserved: "12 Oct 2026"
severity: medium
category: "Access control / cross-tenant leakage"
status: "Patched"
affectedSystems: "LiteLLM proxy (<1.108.0) with managed files and the batches or fine-tuning API in use; Azure model group pass-through route fixed in 1.114.0"
cve: "No CVE assigned when filed; GHSA-9g8j-2vg9-6qwv (CWE-639, CVSS 3.1 4.3). Related: GHSA-prcw-c8v3-8g7h (CVSS 3.1 4.2), fixed in 1.101.0"
readTime: "4 min read"
related: ["265", "235", "266"]
---

## Summary

LiteLLM's proxy records which user and team uploaded each managed file, and it refused direct reads by anyone else. The endpoint that creates a batch job accepted the same file ID without that check. A caller who knew another user's file ID could start a batch from it and receive output generated from that user's prompts. Version 1.108.0 added the check, and a remaining route for Azure models was closed in 1.114.0.

## What was observed

BerriAI published GHSA-9g8j-2vg9-6qwv on 28 Dec 2026 and credited the reporter lun3xcoder. The fix had been public since 12 Oct 2026, when pull request #45855 was merged. This file also relies on the repository source. The attack was not reproduced.

A batch job reads its requests from an uploaded file, one prompt per line, and writes the responses to an output file. With managed files, LiteLLM issues its own file ID and stores the owner beside it. The code that runs before each request treated the operations differently:

```python
# managed_files.py, async_pre_call_hook(), 1.106.12 (abridged, comments added)
if call_type in (file_content, file_delete, file_retrieve):
    await self.check_managed_file_id_access(data, user)   # owner checked
elif call_type == acreate_batch:
    mapping = await self.get_model_file_id_mapping([input_file_id], ...)
    # ID translated to the provider's file; owner never checked
```

The batch belonged to the caller who created it, so the ownership rules then worked in the attacker's favour. According to the fix's commit message, a caller could build a job on another tenant's file "and then own the outputs". The advisory states that prompts and model responses in the input file could be read this way. The job ran on the attacker's key and budget, and the owner's file and batches were not changed.

Fine-tuning jobs had the same gap. The training file was translated without an ownership check, and the validation file was not examined at all.

Two related gaps concerned the same feature:

- **Existing batches, fixed in 1.101.0.** Retrieving or cancelling a batch checked the owner only when the request used LiteLLM's own batch ID. The provider's ID, or an ID with the model name encoded in it, skipped the check. This was published on the same day as GHSA-prcw-c8v3-8g7h. This file read that advisory through secondary databases, because the original page could not be retrieved.
- **Azure pass-through, fixed in 1.114.0.** Batches created through the `/azure` route for a configured model group did not run the check until pull request #56296 was merged on 4 Dec 2026. The advisory for 1.108.0 does not mention this route.

This file rates the case medium, in line with the vendor. Batch files can hold large volumes of prompts, including retrieved documents, and the flaw crossed team boundaries. An attacker needed a valid virtual key, access to a suitable model, and the victim's file ID. The sources reviewed describe no way to list other users' IDs.

## Mitigation

Upgrade to 1.108.0 or later. Where the `/azure` pass-through route is used with model groups, upgrade to 1.114.0 or later. The check now runs before the file is read, returns 403 to callers who do not own it, and returns 404 for a managed ID with no recorded owner. Members of the owner's team and proxy administrators keep access.

If an upgrade must wait, block `POST /v1/batches` and `POST /v1/fine_tuning/jobs` for keys that do not need them. Treat file IDs as sensitive, and remove them from shared logs, tickets and error reports.

To look for past misuse, compare the creator of each batch and fine-tuning job with the creator of its input file. A mismatch across teams needs investigation.

An ownership check belongs to the object, not to one endpoint. Every operation that accepts a file ID reads that file, including those that only pass it to another service.
