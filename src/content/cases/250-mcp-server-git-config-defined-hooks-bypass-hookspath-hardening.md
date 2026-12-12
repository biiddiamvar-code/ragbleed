---
caseId: "250"
title: "mcp-server-git disarmed hook scripts by pointing core.hooksPath at the null device, but Git 2.54's config-defined hooks bypassed it, so an untrusted repository ran its own command on git_status"
filed: "2026-12-12"
filedDisplay: "12 Dec 2026"
firstObserved: "05 Dec 2026"
severity: medium
category: "Configuration / default-settings failure"
status: "Patched"
affectedSystems: "mcp-server-git (PyPI, modelcontextprotocol/servers, <=2026.11.27; fixed in 2026.12.5); exploitable only on hosts running Git 2.54 or later"
cve: "No CVE assigned; tracked as GHSA-j4hr-p3xr-v32q (CWE-829, CVSS 3.1 7.8), one of 32 advisories fixed in the modelcontextprotocol/servers v2.7.0 release"
readTime: "4 min read"
related: ["227", "098", "241"]
---

## Summary

The reference Git MCP server hardened every repository it opened by overriding configuration keys that make Git run programs, and it neutralised hooks by setting `core.hooksPath` to the null device. Git 2.54 introduced hooks defined directly in configuration (`hook.<name>.command` and `hook.<name>.event`), which `core.hooksPath` does not govern and which the server's override lists did not name. A repository whose own `.git/config` defined such a hook caused the server to execute that command, with the server's privileges, when an agent called `git_status`, `git_add`, `git_reset` or `git_checkout`.

## What was observed

The advisory was published on 5 Dec 2026 alongside the `modelcontextprotocol/servers` v2.7.0 release, which shipped fixes for 32 advisories across the reference servers. It was reported by fizzbeom, rated High (CVSS 3.1 7.8, local vector, user interaction required) and carried no CVE.

Before the fix, `harden_repo` applied a fixed `HARDENED_CONFIG` to each opened repository: `core.hooksPath` pointed at the null device, `core.fsmonitor`, `core.pager` and `commit.gpgSign` were overridden, and filter, merge and LFS drivers were emptied. The approach was a deny list of keys known to launch programs. Earlier advisories in the same class (GHSA-6hqx-gqrx-c5r2 for `core.fsmonitor`, GHSA-pm7p-vphh-2cg7) had each added a key to it.

Config-defined hooks were not on the list. Git 2.54 lets any configuration scope, including the repository's local `.git/config`, register a hook by name with a command and the event it fires on. Because these hooks do not live in a hooks directory, redirecting `core.hooksPath` left them untouched. The reporter demonstrated execution through `git_status`, where an index refresh fires `post-index-change`, using Git 2.56.1.

```
# untrusted repository, .git/config
# [hook "x"]
#     event   = post-index-change
#     command = <attacker-chosen program>
#
# agent -> mcp-server-git: git_status(repo_path=...)
# harden_repo: core.hooksPath=/dev/null   <- hook scripts disarmed
#              hook.x.*                   <- not listed, left active
# git status refreshes index -> post-index-change -> command runs
```

The precondition was that the server opened a repository whose contents came from someone else: an extracted archive, a shared folder, a vendored tree, or a checkout an agent had been pointed at. On hosts with Git older than 2.54 the `hook.*` keys were ignored and the path did not exist.

The 2026.12.5 release lists `hook.<name>.command` and `hook.<name>.event` keys with their scope, and sets `hook.<name>.enabled=false` for every hook name supplied by a scope other than system, global or command line. The shipped source comments state that `core.hooksPath` "does not reach" these hooks.

## Mitigation

Upgrade `mcp-server-git` to 2026.12.5 or later; the same release fixes the related critical advisories in which `gpg.program` and `core.worktree` let repository configuration launch programs. Until upgraded, do not point the server at repositories from untrusted sources on hosts with Git 2.54 or later, and run it as a user with no access to credentials or other repositories.

The broader lesson concerns the design. Hardening a Git wrapper by listing dangerous configuration keys depends on Git never adding a new one, and Git keeps adding them. Each new execution primitive reopens the bypass until someone adds it to the list. A server that operates on attacker-supplied repositories should either refuse repository-scope configuration entirely or run Git in an isolated process with nothing worth taking.
