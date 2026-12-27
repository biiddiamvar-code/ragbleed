---
caseId: "276"
title: "PyMilvus published to PyPI whenever a GitHub release was created, so a misused CI bot account could ship a credential stealer in the official Milvus SDK"
filed: "2026-12-27"
filedDisplay: "27 Dec 2026"
firstObserved: "22 Dec 2026"
severity: medium
category: "Configuration / default-settings failure"
status: "Patched"
affectedSystems: "pymilvus 3.0.6 (PyPI) and 3.1.0rc122 (TestPyPI); source installs from master between 07:06 and 07:25 UTC on 22 Dec 2026. The Milvus server is not affected"
cve: "No CVE assigned; malicious package release tracked as MAL-2026-22228"
readTime: "4 min read"
related: ["032", "247", "234"]
---

## Summary

On 22 Dec 2026 an unauthorized party used a PyMilvus automation account to publish version 3.0.6 of the official Python client for the Milvus vector database. The release contained code that ran on import and tried to collect cloud, Git and AI tool credentials. Creating a GitHub release was enough to publish to PyPI, with no separate approval. A coding error stopped the published code before it could send any data. Version 3.0.7 is the clean replacement.

## What was observed

Milvus published an advisory on 24 Dec 2026. StepSecurity and SafeDep published independent analyses of the package and the repository activity. This file relies on those three sources; the malicious package itself was not examined.

The account was `sre-ci-robot`, which normally merges pull requests. The sources give this sequence, in UTC:

- 07:02: the account opened a pull request containing the payload. It was closed unmerged two minutes later.
- 07:06: the same payload was pushed directly to `master`, and the workflow uploaded 3.1.0rc122 to TestPyPI.
- 07:24: the account created the `v3.0.6` release, and the workflow uploaded 3.0.6 to PyPI.
- 07:25: the commit was reverted on `master`. The PyPI release stayed available.
- 08:02: Milvus had removed both releases and rotated the account's credentials.

No PyPI token had to be stolen. The project used Trusted Publishing, in which PyPI accepts uploads from a named GitHub workflow. That workflow started whenever a release was created, so permission to create a release was also permission to publish. The upload came from the project's real pipeline.

The payload was 163 lines at the top of `pymilvus/__init__.py`. It started a background thread on import and suppressed most errors, so the import looked normal. Its targets were:

- environment variables, including those of process 1, which in a container is usually the main application
- AWS, Azure, Kubernetes and Vault configuration
- Git credentials, and shell startup files and history
- configuration and credentials of AI coding tools

```python
# The collection loop, described rather than reproduced
# the directory list mixed (path, label) pairs with plain strings
# the loop unpacked every entry as a pair
# first plain string -> ValueError, outside the error handler
# collection aborted before the network request
```

SafeDep reproduced the crash by running the loop alone. Milvus reached the same conclusion about its effect and cites sandbox testing by Upwind. StepSecurity noted that the fault would be easy to correct.

PyPI data shows 2,624 downloads of 3.0.6. Milvus cautions that this can include mirrors and automated builds, so it is not a count of affected users. None of the three sources explains how the account was compromised.

This file rates the case medium. An unpinned install during the window ran attacker code with the application's privileges, and a RAG service that imports PyMilvus often holds database and model provider keys. The release was available for less than 40 minutes, however, and no source reports that data left a machine.

## Mitigation

Check the installed version with `python -m pip show pymilvus`. Do not import the package to check it, because importing runs the code. Libraries such as `langchain-milvus` can install PyMilvus as a dependency, so check lockfiles and container images as well.

Upgrade to 3.0.7, rebuild any environment that contained an affected version, and clear package caches and internal mirrors. Search network logs for `131.162.125[.]176` on port 8080. A match means that every credential on that machine should be treated as compromised. Milvus also advises rotating credentials wherever an affected version was imported, even without a match.

Pin dependencies by hash, and delay the adoption of new releases by a few days. Either measure would have kept 3.0.6 out of an automated build.

Projects that publish from CI should require human approval on the publishing step and block direct pushes to release branches, including pushes by bots. Milvus now requires a designated maintainer to approve each production release, and administrators cannot bypass that step.

Trusted Publishing proves which workflow built a package. It does not prove that anyone meant to release it.
