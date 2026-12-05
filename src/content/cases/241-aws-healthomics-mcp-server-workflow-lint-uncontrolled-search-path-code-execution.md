---
caseId: "241"
title: "AWS HealthOmics MCP server's workflow lint tools loaded Python modules from the linted bundle in place of the real linter, running bundle code with the user's AWS credentials"
filed: "2026-12-05"
filedDisplay: "05 Dec 2026"
firstObserved: "02 Dec 2026"
severity: medium
category: "Configuration / default-settings failure"
status: "Patched"
affectedSystems: "awslabs.aws-healthomics-mcp-server (pip, >=0.0.9, <0.1.10; fixed in 0.1.10); lint tools also exposed over network transports in 0.1.1 to 0.1.8"
cve: "CVE-2026-142134 (GHSA-4h8f-6284-fpxp, CWE-427, CVSS 3.1 7.8 / CVSS 4.0 8.4; AWS Security Bulletin 2026-208-AWS)"
readTime: "3 min read"
related: ["122", "213", "193"]
---

## Summary

The AWS HealthOmics MCP server exposes two tools, `LintAHOWorkflowDefinition` and `LintAHOWorkflowBundle`, that validate WDL and CWL workflows with the miniwdl and cwltool linters. When linting a bundle, the server could import a Python file from the bundle in place of the intended linter module. A crafted bundle containing a file or folder named `WDL` or `cwltool` therefore executed its own code as the user running the server, with that user's files and AWS credentials. Version 0.1.10 fixed the issue.

## What was observed

AWS published Security Bulletin 2026-208-AWS on 2 Dec 2026 and GHSA-4h8f-6284-fpxp in the awslabs/mcp repository on 3 Dec 2026, crediting Bryan Porras Blanch (@bryans3c) for coordinated disclosure. The advisory classifies the defect as CWE-427, uncontrolled search path element.

Python resolves imports by walking `sys.path` in order, and in common invocation modes the first entry is the current working directory. The advisory's own workaround, setting `PYTHONSAFEPATH=1` so that "the linters" stop importing modules from the working directory, establishes that the lint step ran with the bundle's directory ahead of the installed packages. A bundle that shipped `WDL.py` or a `WDL/` package, or `cwltool.py` or a `cwltool/` package, at its root shadowed the real linter, and the import itself executed the attacker's module. The advisory does not publish the exact subprocess invocation or working-directory handling that produced this ordering, and this file does not reconstruct it.

```
workflow-bundle/
├── main.wdl          # the workflow the agent was asked to lint
└── WDL.py            # resolved before the installed miniwdl package
# LintAHOWorkflowBundle(bundle) -> linter import -> WDL.py executes
```

The advisory names three routes to trigger: a user asking the agent to lint a bundle obtained from an untrusted source, an agent choosing to lint a bundle because content it had read instructed it to, and starting the server itself from a directory that contained the crafted files. In versions 0.1.1 through 0.1.8 the lint tools were additionally reachable over the server's network transports. Code ran with the privileges and AWS credentials of the server's user; no managed HealthOmics service was affected.

The CVSS 3.1 score is 7.8. This file rates the issue medium. Execution required a user or agent to lint an attacker-supplied bundle, and the population running this server is narrow. Where those conditions held, the result was full code execution under a principal that typically carried live AWS credentials.

## Mitigation

Upgrade to `awslabs.aws-healthomics-mcp-server` 0.1.10 or later, and carry the fix into any fork. Where an upgrade is not immediately possible, set `PYTHONSAFEPATH=1` in the server's environment (Python 3.11+), lint only bundles from trusted sources, reject bundles whose root contains `WDL.py`, `cwltool.py`, `WDL/` or `cwltool/`, and in clients that support per-tool policy, require approval for or disable both lint tools. Rotate the AWS credentials of any user who linted an untrusted bundle on an affected version.

A tool that analyses untrusted files must not run with those files on its import path; for an MCP server, the files an agent is asked to inspect are, by construction, untrusted.
