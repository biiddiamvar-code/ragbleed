---
caseId: "233"
title: "codebase-memory-mcp screened detect_changes' base_branch for shell metacharacters but not a leading dash, so git diff accepted --output= and wrote to a caller-chosen path"
filed: "2026-12-01"
filedDisplay: "01 Dec 2026"
firstObserved: "17 Nov 2026"
severity: medium
category: "Prompt injection (direct or indirect)"
status: "Patched"
affectedSystems: "codebase-memory-mcp (npm and PyPI, < 0.9.0; fixed in 0.9.0, maintainer recommends 0.12.1), detect_changes MCP tool"
cve: "CVE-2026-114496 (GHSA-2vj2-hwgx-6f23, CWE-88, CVSS 3.1 5.5)"
readTime: "3 min read"
related: ["126", "221", "227"]
---

## Summary

codebase-memory-mcp builds a persistent code-and-docs graph that AI agents query through MCP tools. Its `detect_changes` tool passed the caller's `base_branch` value into the revision position of a `git diff` command after checking it only for shell metacharacters. A value beginning with a dash was read by git as an option, and `--output=<path>` made git write the diff to any path the server process could write. Fixed in 0.9.0.

## What was observed

DeusData published GHSA-2vj2-hwgx-6f23 on 17 Nov 2026 as one of five advisories released together for the project; it was assigned CVE-2026-114496 and credited to Aaron (`aaronjmars`), who reported it privately.

The validation on `base_branch` targeted the wrong class of input. It rejected characters meaningful to a shell, which would matter if the value were interpolated into a shell string, but it did not reject a leading `-`. The value then landed where git expected a revision, and git parsed anything option-shaped in that position as an option:

```
# detect_changes(base_branch=...)  -- illustrative
# check: no ; | & $ ` etc.          -> "--output=/target/path" passes
git diff --output=/target/path ...  # git writes the diff to /target/path
```

The advisory stated the impact as the ability to "create or overwrite a file with Git diff output at a caller-chosen path, subject to the server process's permissions," and stated that arbitrary code execution was not demonstrated. The written content was a diff, not attacker-chosen bytes, which limits what an overwrite can accomplish but does not prevent destroying configuration or source files.

The caller of `detect_changes` is ordinarily the LLM agent the server is attached to, and the tool argument is whatever that agent decides to send. This file classifies the issue under prompt injection for that reason: the argument crosses a trust boundary from model output into a command line. The published vector scored it 5.5 (local, low privileges, integrity high). This file rates it medium: the tool is part of the default surface, but the effect is a file write with uncontrolled content and no demonstrated escalation.

## Mitigation

Upgrade to codebase-memory-mcp 0.9.0 or later; the maintainer recommends 0.12.1, which it verified contains the fix. Option-shaped values are now rejected before git is invoked, and in 0.12.1 both `since` and its `base_branch` alias pass through the leading-dash check, with a regression test covering rejection. No other workaround was published.

Wrappers that build git, kubectl, or similar command lines from tool arguments should terminate option parsing with `--` or validate revisions with `git rev-parse --verify` before use. Filtering shell metacharacters protects against a shell; it does nothing against the program receiving the argument.
