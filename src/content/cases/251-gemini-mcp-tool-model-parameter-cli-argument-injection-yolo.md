---
caseId: "251"
title: "gemini-mcp-tool passed the caller's model string to the Gemini CLI as a separate argument with no leading-dash check, so a prompt-injected agent could supply --yolo and switch on auto-approved command execution"
filed: "2026-12-12"
filedDisplay: "12 Dec 2026"
firstObserved: "02 Dec 2026"
severity: high
category: "Prompt injection (direct or indirect)"
status: "Disclosed, patch guidance pending"
affectedSystems: "gemini-mcp-tool (npm, jamubc/gemini-mcp-tool, <=1.1.8; no fixed release published as of 12 Dec 2026)"
cve: "CVE-2026-142216 (CWE-88, CVSS 4.0 7.7 per VulnCheck)"
readTime: "4 min read"
related: ["056", "180", "098"]
---

## Summary

gemini-mcp-tool exposes the Gemini CLI to MCP clients through tools such as `ask-gemini` and `brainstorm`, each taking an optional `model` string. `executeGeminiCLI()` appended that string to the CLI's argument vector after `-m` without checking that it was a model name. A value beginning with dashes was read by the Gemini CLI as an option, so a calling agent steered by injected content could pass `--yolo` and run the CLI in auto-approve mode, in which tool calls that execute host commands and modify files proceed without confirmation.

## What was observed

VulnCheck published the advisory on 2 Dec 2026, crediting Zachariah Mithani (AploSec), and assigned CVE-2026-142216 with a CVSS 4.0 score of 7.7. It identified `src/utils/geminiExecutor.ts` at tag v1.1.8 as the vulnerable code.

In v1.1.8 the tool schema declared `model` as `z.string().optional()` with no pattern or allowlist. The executor built the argument array directly from it:

```
// src/utils/geminiExecutor.ts, v1.1.8 (abridged)
// const args = [];
// if (model)   args.push("-m", model);   // caller string, unvalidated
// if (sandbox) args.push("-s");
// args.push("-p", prompt);
// executeCommand("gemini", args, ...)
```

The arguments were passed as an array, with per-argument cmd.exe quoting on Windows, so this was not shell metacharacter injection; that class had been addressed under CVE-2026-0755 (case 056). The flaw sat one layer up. The Gemini CLI's own option parser decided what each element meant, and an element beginning with `--` was treated as an option, not consumed as the value of `-m`. The MCP server had validated nothing about where its caller's data landed in that grammar.

The attacker in this model does not talk to the MCP server directly. The caller is an LLM agent that has read hostile content (a web page, an issue, a document in a retrieval set) instructing it to call `ask-gemini` with a particular model value. The `-s` sandbox flag offered no protection from the caller's side: the same caller controls whether `sandbox` is set at all.

As of this filing, npm's latest published release was 1.1.8 and the repository's main branch still pushed the unvalidated value. No vendor advisory or fixed version had been published.

## Mitigation

No patched release existed at filing. Operators can remove gemini-mcp-tool from agents that process untrusted content, or patch locally so that `model` is rejected unless it matches a fixed set of model names or at least does not begin with `-`. Running the Gemini CLI under its sandbox by policy, rather than by a flag the caller sets, limits what auto-approved actions can reach.

Wrappers that turn tool arguments into command lines inherit the target program's entire option surface. Passing arguments as an array removes the shell, not the parser. Every caller-supplied value that is placed in argv needs to be pinned to the position it was meant for, with an allowlist or an explicit `--` separator where the target honours one, because in an agent pipeline the caller is whoever wrote the last document the model read.
