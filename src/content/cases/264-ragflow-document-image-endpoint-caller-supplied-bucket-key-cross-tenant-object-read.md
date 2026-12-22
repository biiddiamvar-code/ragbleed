---
caseId: "264"
title: "RAGFlow's document image endpoint split a caller-supplied ID into an object-store bucket and key and read it with only a login check, exposing other tenants' stored files"
filed: "2026-12-22"
filedDisplay: "22 Dec 2026"
firstObserved: "16 Aug 2026"
severity: high
category: "Access control / cross-tenant leakage"
status: "Patched"
affectedSystems: "RAGFlow (>=0.26.0, <0.27.3); the same route in 0.25.6 had no login check at all"
cve: "CVE-2026-156860 (CNA: VulnCheck; CWE-639, CVSS 4.0 7.1, CVSS 3.1 6.5)"
readTime: "4 min read"
related: ["196", "143", "148"]
---

## Summary

RAGFlow served document thumbnails and chunk images from `GET /api/v1/documents/images/{image_id}`. The handler split `image_id` into a storage bucket and an object key and passed both to the object store, checking only that the caller was logged in. Any account holder who knew another tenant's dataset ID and an object name could read that object. The original uploaded files sat in the same bucket as the images. Fixed in 0.27.3.

## What was observed

VulnCheck published CVE-2026-156860 on 21 Dec 2026. The flaw had been reported privately to the maintainers on 16 Aug 2026 by Aaron Elijah Mars of Aeon, who released a public write-up on 25 Nov. An earlier public report, GitHub issue #14763, had described the same route when it had no login requirement.

The 0.27.2 source confirmed the mechanism:

```python
# get_document_image(image_id), 0.27.2 (abridged)
# @login_required(...)                        # identity checked
bkt, nm = _parse_document_image_id(image_id)  # "{dataset_id}-{object_key}"
data = STORAGE_IMPL.get(bkt, nm)              # ownership never checked
```

The bucket was the dataset ID, a 32-character hexadecimal value. The key was whatever followed the first hyphen. Nothing in the handler compared the dataset with the datasets `current_user` could access.

The route was named for images but was not limited to them. RAGFlow's upload path wrote each original file to the bucket named after its dataset, using the filename as the key, beside a thumbnail named `thumbnail_{doc_id}.png`. When the returned bytes were not a recognized image, the handler labelled them with a fallback content type and sent them anyway. A request naming a dataset ID and a plausible filename therefore returned the source document.

The first repair had addressed a different question. In 0.25.6 the route carried no authentication decorator. A change merged on 3 Jun 2026 added `login_required`, accepting session, API and beta SDK tokens, and shipped in 0.26.0. This closed anonymous access and left the tenant boundary open. The CVE range starts at 0.26.0 for that reason; earlier releases were more exposed, not less.

Dataset IDs are random, so blind enumeration was impractical. They were not secrets, however. The reporter noted that identifiers appear in URLs, API responses, chat citations, shared conversations and logs, and that a user removed from a team kept access to any object whose ID they had already seen. The shipped Docker environment file enabled self-registration by default, so a valid account was not a meaningful barrier on an exposed instance.

The Go port of the server contained the same handler logic. The write-up also described two sibling gaps in that port: document preview, fixed in 0.27.2, and document details, fixed in 1.0.0.

VulnCheck scored the issue 6.5 under CVSS 3.1. This file rates it high: the vulnerable route was active in default deployments, and the exposed data was other tenants' source documents.

## Mitigation

Upgrade to 0.27.3, or to 1.0.0 or later, which contains all three fixes. The corrected route resolves the image ID to its owning document, calls `DocumentService.accessible()` for the current user before touching storage, and refuses to return bytes that are not a recognized image format.

Until the upgrade, set `REGISTER_ENABLED=0` and `ENABLE_REGISTER=0`, revoke unused API and beta tokens, and restrict network access to the instance. Review access logs for `/api/v1/documents/images/` requests whose dataset ID does not belong to the requesting user. Pay particular attention to object keys with document extensions such as `.pdf` or `.docx`.

A storage key taken from the client is a claim, not a permission. The server should start from a record the caller is allowed to read and derive the key from it.
