---
caseId: "248"
title: "CircleCI's MCP server wrote a caller-supplied prompt file name unquoted into a generated pipeline script, and with request auth off by default any network caller could run commands in the victim's CI"
filed: "2026-12-11"
filedDisplay: "11 Dec 2026"
firstObserved: "22 Jul 2026"
severity: high
category: "Configuration / default-settings failure"
status: "Patched"
affectedSystems: "@circleci/mcp-server-circleci (npm), <0.16.1 for the command injection; <0.17.0 for the DNS-rebinding path to it"
cve: "CVE-2026-95856 (GHSA-m9x7-h9px-p447, CWE-78, CVSS 4.0 9.5); chained with CVE-2026-95855 (GHSA-jwj7-74jh-p5c4, CWE-346 / CWE-918)"
readTime: "5 min read"
related: ["087", "056", "217"]
---

## Summary

The `run_evaluation_tests` tool in CircleCI's MCP server accepted a list of prompt files and wrote each `fileName` value, unquoted and unvalidated, into a shell script that it embedded in a pipeline config and submitted to CircleCI. Request authentication on the server's remote transport was opt-in, and when no caller token was supplied the server fell back to its own stored CircleCI token. One unauthenticated request with a file name carrying a semicolon therefore ran attacker commands inside the victim organization's pipeline, with that pipeline's secrets in scope. A second flaw, missing `Host` and `Origin` validation on the HTTP endpoint, let any web page reach the same tool on a developer's machine through DNS rebinding.

## What was observed

Both issues were reported by Yotam Perkal and Avishai Gonen of Pluto Security. CircleCI shipped the command-injection fix in 0.16.1 on 9 Jun 2026 and the rebinding fix in 0.17.0 on 26 Jun 2026; both GitHub advisories were published on 22 Jul 2026, and CVE-2026-95856 and CVE-2026-95855 were published on 9 Dec 2026.

The tool's input schema declared `promptFiles[].fileName` as a bare string with no pattern, length limit or allowlist. The handler built a shell script that used the value at two points, once as a write target and once as a program argument, without quoting either. CircleCI's own job runner was the execution engine: the script was placed in a `version: 2.1` config and submitted through the pipelines API, and executing submitted config is what the platform does.

```
# handler-generated script, as described by the researchers
sudo tee /prompts/${file.fileName}     # unquoted
python eval.py ${file.fileName}        # unquoted
# fileName = "x; <attacker command> #"  -> command runs in the CI job
```

Three missing checks lined up in a single request. Authentication on the remote transport ran only when `REQUIRE_REQUEST_TOKEN` was set to the string `true`, so an unset variable meant no authentication; the README's shared-token deployment mode stated that no auth header was required. Token resolution fell back to the server's `CIRCLECI_TOKEN` when the caller supplied none. And the file name was never validated. The CVE record states the consequence: in shared-token remote deployments, an unauthenticated network caller could execute commands in the CircleCI job and reach `CIRCLE_TOKEN` and context or environment secrets. The researchers reproduced this against the unmodified published 0.15.1 package in CircleCI's official Docker image, with the CircleCI API replaced by a mock so that the captured config, rather than a live run, demonstrated the injected shell. In stdio mode the caller is the model, so text in a repository, issue or build log that steered the agent into calling the tool with a crafted file name reached the same sink.

The second flaw widened who could be that caller. The Express app passed `POST /mcp` straight to the streamable HTTP transport without checking `Host` or `Origin`, and `app.listen` was called with no host argument, binding all interfaces. A page served from a domain whose DNS answer flipped to `127.0.0.1` after load could complete the MCP handshake with a server running on a developer's laptop. The researchers enumerated 17 tools this way and called `list_followed_projects` with the server-held token; `run_evaluation_tests` was in the same catalog.

The CNA's 9.5 score and the rubric here agree on high: the vulnerable path ran in a documented deployment mode with authentication off by default, and the reachable data was the organization's CI secrets.

## Mitigation

Upgrade `@circleci/mcp-server-circleci` to 0.19.2 or later. 0.16.1 closed the injection but not the rebinding path, 0.17.0 closed the rebinding path, and 0.19.2 closed the header-forging bypass of the 0.17.0 checks covered in case 087. The 0.16.1 fix restricted file names to `^[A-Za-z0-9._-]+$`, quoted both interpolation sites, and inverted the auth default so that request tokens are required unless `REQUIRE_REQUEST_TOKEN` is explicitly `false`. The 0.17.0 fix added `Host` and `Origin` validation with loopback-only defaults and an `MCP_BIND_HOST` setting in place of the all-interfaces bind. Organizations that ran a shared-token instance before 0.16.1 should rotate CircleCI tokens and any context secrets reachable from pipelines.

An MCP tool that emits a CI config is a code generator whose output runs with organization credentials. Every field it interpolates into that config needs the same treatment as a value interpolated into `exec`.
