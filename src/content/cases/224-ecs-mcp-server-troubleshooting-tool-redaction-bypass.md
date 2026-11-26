---
caseId: "224"
title: "Amazon ECS MCP Server's troubleshooting tool returned cleartext task-definition environment values and secret references despite the server's redaction setting"
filed: "2026-11-26"
filedDisplay: "26 Nov 2026"
firstObserved: "24 Nov 2026"
severity: medium
category: "Disclosure failure"
status: "Patched"
affectedSystems: "awslabs.ecs-mcp-server (PyPI, < 0.1.36; fixed in 0.1.36), troubleshooting tool"
cve: "CVE-2026-135614 (GHSA-ppc7-5jf2-gcfc, CWE-212, CVSS 3.1 5.5 / CVSS 4.0 6.8; AWS Security Bulletin 2026-200-AWS)"
readTime: "4 min read"
related: ["210", "218", "206"]
---

## Summary

The Amazon ECS MCP Server exposes a troubleshooting tool that an agent calls to diagnose ECS workloads. Under conditions the advisory does not specify, the tool returned container environment variable values and secret references from ECS task definitions in cleartext, even when the server's sensitive-data setting was configured to redact them. The output entered the model context, where content controlled by an attacker could direct the agent to retrieve and relay it. Version 0.1.36 fixes the issue. The specific code path that skipped redaction could not be independently verified.

## What was observed

GitHub advisory GHSA-ppc7-5jf2-gcfc was published in the `awslabs/mcp` repository on 24 Nov 2026 and credits Liu-tong for coordinated disclosure. The CVE record and AWS Security Bulletin 2026-200-AWS followed the same day. The advisory classifies the flaw as CWE-212, improper removal of sensitive information before transfer. It states that "under certain circumstances" the troubleshooting tool returned cleartext environment variable values and secret references from task definitions even though the server was configured to redact them.

The advisory does not name the function, the response fields, or the conditions in which the redaction step was skipped, and neither secondary source adds that detail. This case therefore records the control failure without a mechanism. The redaction setting was meant to stand between task-definition contents and the model. In the affected versions at least one troubleshooting output path reached the model without passing through it.

```
# Illustrative, awslabs.ecs-mcp-server < 0.1.36
# operator config: sensitive-data redaction enabled
# injected content -> agent requests ECS troubleshooting guidance
# tool response includes task definition containerDefinitions[].environment
#   DB_PASSWORD=<cleartext>          # expected: redacted
#   secrets[].valueFrom=arn:aws:...  # expected: redacted
# response lands in model context, available for onward exfiltration
```

The threat model in the advisory requires a remote actor to place content the operator's agent processes, typically through indirect prompt injection, and to steer the agent into a troubleshooting call. The tool is read-only and the server uses stdio by default. Exposure was bounded by the task definitions the operator's AWS credentials could describe. Within that bound, the leaked material was the material operators had most explicitly asked to keep out of the model: plaintext credentials placed in task-definition environment variables and the ARNs of Secrets Manager or Parameter Store entries.

The rating is medium. The data was sensitive, but reaching it required an injection path into an agent that also held ECS troubleshooting access, and the redaction setting being in use was a precondition for there to be a bypass at all. The vendor's CVSS 3.1 vector scores the attack vector as local; the exfiltration route through injected content is the remote component.

## Mitigation

Upgrade `awslabs.ecs-mcp-server` to 0.1.36 or later. The advisory lists no workaround. Rotate any credentials that were stored as plaintext task-definition environment variables on hosts where an affected server ran alongside agents that processed untrusted content.

A redaction setting that operates per output path holds only as long as every path is enumerated. Credentials belong in a secrets store referenced by ARN, and agents that read untrusted content should not hold describe permissions on the task definitions that carry them.
