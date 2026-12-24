---
caseId: "269"
title: "Open WebUI's document loader chose its archive expansion limit by file name while the spreadsheet parser went by content, so a renamed workbook could exhaust server memory"
filed: "2026-12-24"
filedDisplay: "24 Dec 2026"
firstObserved: "17 Dec 2026"
severity: medium
category: "Denial of service / resource exhaustion"
status: "Patched"
affectedSystems: "Open WebUI (pip package, >=0.11.1, <0.13.0); earlier releases had no archive expansion limit"
cve: "CVE-2026-154783 (GHSA-mqmp-w2jp-4c52, CWE-400 / CWE-409, CVSS 3.1 6.5)"
readTime: "3 min read"
related: ["117", "061", "198"]
---

## Summary

Open WebUI's retrieval document loader limited how far a ZIP-based document could expand, but applied the limit only to certain file extensions and declared content types. The spreadsheet parser identified files by their contents instead. A modern workbook renamed to the legacy `.xls` extension skipped the limit and was still expanded in full. Any signed-in user could use this to exhaust memory and stop the worker. The flaw was fixed in 0.13.0.

## What was observed

The maintainers published the advisory on 17 Dec 2026, crediting xfscott as reporter, and state that they reproduced the issue. The CVE record followed on 24 Dec. The fix had shipped on 3 Nov in 0.13.0. The mechanism below was confirmed by comparing the published 0.12.5 and 0.13.0 packages.

Formats such as `.docx`, `.pptx` and `.xlsx` are ZIP archives, so a small upload can expand to a much larger size. Version 0.11.1 added a check that summed the uncompressed sizes listed in the archive and rejected the file above a ceiling. The condition guarding that check was a list of names:

```python
# retrieval/loaders/main.py (abridged)
# 0.12.5: if ext in {docx, epub, odt, pptx, xlsx} or content_type in {...}:
# 0.13.0: if zipfile.is_zipfile(file_path):
#             reject when the total uncompressed size exceeds the ceiling
```

The `.xls` extension and its content type, `application/vnd.ms-excel`, were not on the lists. Later in the same function, `.xls` and `.xlsx` were sent to the same spreadsheet loader. In the fallback loader, pandas chose its parser from the file's contents. A test for this file confirmed that pandas opened a harmless `.xlsx` workbook renamed to `.xls` with its modern-format parser. According to the advisory, the same oversized file was rejected as `.xlsx` and expanded as `.xls`.

The attack required an account with the ordinary `user` role and no action by anyone else. The default configuration was affected, because `RAG_FILE_MAX_SIZE` and `RAG_ALLOWED_FILE_EXTENSIONS` are unset. When the worker ran out of memory, every active chat and request on it failed until it restarted. The advisory notes that parallel uploads made this easier. No data was disclosed or altered.

Releases before 0.11.1 are outside the CVE's range but are not safer. They had no expansion check for any file name.

## Mitigation

Upgrade to 0.13.0 or later. The loader now tests whether each file is a ZIP archive and applies the limit to all that are, whatever the name or declared type. Version 0.13.5 or later is the better minimum, because 0.13.0 introduced the flaw described in case 268.

If an upgrade must wait, set `RAG_FILE_MAX_SIZE` and restrict `RAG_ALLOWED_FILE_EXTENSIONS` to the formats in use, leaving out `xls`. The advisory says such limits make the flaw harder to exploit, not that they remove it. A memory limit on the container keeps one failed worker from affecting the rest of the host.

RAG ingestion pipelines often pass a file through several components, each with its own way of deciding what the file is. A limit holds only when it uses the same test as the parser it protects.
