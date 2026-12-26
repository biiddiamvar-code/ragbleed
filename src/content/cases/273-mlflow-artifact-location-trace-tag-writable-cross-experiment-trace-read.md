---
caseId: "273"
title: "MLflow let users overwrite the tag that records where a trace is stored, so a user could point their own trace at another experiment's data and read it"
filed: "2026-12-26"
filedDisplay: "26 Dec 2026"
firstObserved: "03 Nov 2026"
severity: medium
category: "Access control / cross-tenant leakage"
status: "Patched"
affectedSystems: "MLflow (mlflow and mlflow-skinny on PyPI, >=3.7.0, <3.18.0), shared tracking servers that rely on per-experiment permissions"
cve: "CVE-2026-150441 (GHSA-28fh-3wp4-rx6v, CWE-639, CVSS 4.0 7.1 / CVSS 3.1 6.5)"
readTime: "4 min read"
related: ["238", "088", "264"]
---

## Summary

MLflow records traces of LLM applications, including model inputs and outputs. It keeps the storage location of each trace in a tag on the trace itself. The server did not protect that tag from edits. A user could change it on their own trace to the location of someone else's, then download the other trace's data or attachments. The permission check passed because it looked only at the trace the user named. The flaw was fixed in 3.18.0.

## What was observed

The fix shipped on 3 Nov 2026. VulnCheck published the CVE record on 11 Dec 2026, crediting Zachariah Mithani of AploSec. The mechanism below was confirmed by comparing the published 3.17.2 and 3.18.0 packages.

The tag is `mlflow.artifactLocation`. The server writes it when a trace is created, using the experiment's artifact root and the trace ID. The download endpoint later reads it back to decide which storage path to open.

MLflow already kept a list of trace tags that clients may not set. In 3.17.2 it held three tags concerning span storage and archiving. The artifact location was missing:

```python
# server/handlers.py, blocked trace tags (abridged)
# 3.17.2: spans location, archive location, archival failure
# 3.18.0: the same three, plus MLFLOW_ARTIFACT_LOCATION
```

The read then succeeded in two steps. The user set the tag on a trace they were allowed to edit, and requested the artifact of that same trace. MLflow's authorization layer confirmed that the user could read the trace identified in the request. The handler then followed the tag to a location that no check had covered.

A second route existed in the older v2 call that marks a trace as finished. It accepted tags from the client and stored them without consulting the blocked list.

Several conditions limited the exposure:

- The attacker needed an account with edit rights on at least one trace.
- The attacker had to know the target's storage location, which by default includes the trace ID.
- The endpoint opens the artifact location for span data only when the requested trace has no spans in the tracking database. Attachments were always read from the artifact location.
- The target's data had to be in artifact storage. Span data held only in the tracking database could not be reached this way.

The flaw matters only where users are meant to be separated from one another. A server running without MLflow's authentication does not enforce that separation in the first place. This file rates the case medium for these reasons, although the content at risk can be sensitive: traces of a RAG application commonly hold user questions, retrieved passages and model answers.

The lower version bound also has a cause. In the 3.6.0 package, the authorization module contains no rule for the trace artifact endpoint. The rule first appears in 3.7.0, the first version listed as affected. Releases before 3.7.0 should not be read as safe on that basis.

## Mitigation

Upgrade the tracking server to 3.18.0 or later. The tag endpoints now reject changes to `mlflow.artifactLocation`. The older v2 call drops the tag silently, because legacy clients send all of a trace's tags back to the server.

No setting that disables the affected endpoints was identified. Until the upgrade, limit the tracking server to users who may see each other's traces, or run separate servers with separate artifact storage.

The fix blocks new changes but does not appear to repair tags altered earlier. After upgrading, compare each trace's `mlflow.artifactLocation` with its own experiment and trace ID. A tag that names a different trace is evidence of tampering, and it would still redirect downloads.

A storage pointer kept in a user-editable field is user input. It has to be locked against edits, or authorized again each time it is followed.
