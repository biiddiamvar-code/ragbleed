---
caseId: "227"
title: "mcp-server-git validated the caller's path but not the repository GitPython opened, so a nested .git file pointer escaped --repository confinement"
filed: "2026-11-27"
filedDisplay: "27 Nov 2026"
firstObserved: "27 Oct 2026"
severity: low
category: "Access control / cross-tenant leakage"
status: "Patched"
affectedSystems: "mcp-server-git (PyPI, modelcontextprotocol/servers, <2026.10.28; fixed in 2026.10.28)"
cve: "CVE-2026-134465 (GHSA-w766-5x43-whvw, CWE-22, CVSS 4.0 5.8 per CNA, CVSS 3.1 5.3 per advisory)"
readTime: "3 min read"
related: ["126", "225", "110"]
---

## Summary

The reference `mcp-server-git` server can be confined to a single repository with `--repository`. Its check canonicalized the caller-supplied path and confirmed it sat inside the allowed repository, then handed that path to GitPython. A `.git` file containing a `gitdir:` pointer redirected GitPython to a different repository after the check had passed, so later tool calls operated outside the confinement. Version 2026.10.28 closes the gap.

## What was observed

GitHub advisory GHSA-w766-5x43-whvw, "nested gitdir file bypasses --repository confinement", was published in `modelcontextprotocol/servers` on 28 Oct 2026, one day after the report. It credits ShieldPi (ShieldPi1), who confirmed the issue on 2026.10.19. Anthropic, as CNA, assigned CVE-2026-134465; the record was published on 23 Nov 2026 with a CVSS 4.0 score of 5.8. The advisory itself carries a CVSS 3.1 score of 5.3.

In `src/git/src/mcp_server_git/server.py`, `validate_repo_path()` resolved the requested `repo_path` with `Path.resolve()` and checked that it fell under `allowed_repository`. `open_repo()` called that check and then returned `git.Repo(path)`. `Path.resolve()` follows symlinks but does not interpret a `.git` file, which is git's standard mechanism for worktrees and submodules. GitPython does interpret it. No check ran after the repository was opened to confirm that its resolved git directory was the allowed one.

```
# Illustrative, mcp-server-git < 2026.10.28, started with --repository /srv/allowed
# /srv/allowed/sub/.git  contains:  gitdir: /srv/other/.git
# validate_repo_path("/srv/allowed/sub")  -> inside allowed tree, passes
# git.Repo("/srv/allowed/sub")            -> follows gitdir, opens /srv/other
# git_show / git_create_branch            -> act on /srv/other
```

The reporter confirmed two effects against the outside repository: reading committed content through `git_show` and creating branches through `git_create_branch`. The advisory states no claim of arbitrary host file write or code execution.

The rating is low. Exploitation required the ability to invoke tools on a confined instance, a way to place a `.git` file inside the allowed tree, and knowledge of the target repository's path. The reporter's tested placement primitive was a co-installed filesystem MCP server's `write_file` tool, the common pairing in which an agent holding both servers can be steered by injected content into writing the pointer and then reading through it.

## Mitigation

Upgrade `mcp-server-git` to 2026.10.28 or later. Deployments that pair it with a filesystem-write tool over an overlapping directory tree should treat the `--repository` flag as a convenience, not a boundary, and rely on OS-level isolation for repositories that must stay unreachable.

The reporter's recommended fix generalizes: when a confinement check runs on a path that a library later dereferences through its own indirection, the check has to be repeated on the object the library actually opened.
