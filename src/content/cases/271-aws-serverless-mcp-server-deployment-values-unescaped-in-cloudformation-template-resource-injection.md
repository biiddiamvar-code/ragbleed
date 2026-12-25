---
caseId: "271"
title: "AWS Serverless MCP Server wrote deployment values into its CloudFormation template unescaped, letting agent-supplied text add resources such as IAM roles"
filed: "2026-12-25"
filedDisplay: "25 Dec 2026"
firstObserved: "21 Dec 2026"
severity: high
category: "Prompt injection (direct or indirect)"
status: "Patched"
affectedSystems: "awslabs.aws-serverless-mcp-server (pip, <0.2.5; fixed in 0.2.5), started with --allow-write as in the README configuration"
cve: "CVE-2026-155803 (GHSA-55vw-9v3p-3p7g, CWE-94 / CWE-1336, CVSS 4.0 8.4; AWS Security Bulletin 2026-237-AWS)"
readTime: "4 min read"
related: ["193", "241", "213"]
---

## Summary

The web application deployment tool in the AWS Serverless MCP Server built a CloudFormation template by inserting request values into YAML as plain text. A value containing line breaks could end its own field and declare new resources. An attacker who controlled content the agent read could use this to create resources in the user's AWS account, including IAM roles. The flaw was fixed in 0.2.5.

## What was observed

AWS published the bulletin and advisory on 21 Dec 2026, crediting Asish Agarwalla. Both describe the flaw as request values written to the deployment template without neutralization, and neither names the fields. The detail below comes from comparing the published 0.2.4 and 0.2.5 packages.

The `deploy_webapp` tool rendered its templates with Jinja2. Automatic escaping was enabled only for HTML and XML, so YAML output received none. The project name was restricted to a safe pattern, but most other text fields were not:

```yaml
# templates/backend.j2 (abridged)
# 0.2.4:   {{ key }}: {{ value }}            environment variables
# 0.2.5:   {{ key }}: {{ value | tojson }}   written as one quoted string
```

YAML expresses structure through line breaks and indentation. For this file, the 0.2.4 renderer was run in isolation with an environment variable whose value contained line breaks and a harmless extra resource. The parsed template listed that resource beside the legitimate ones. Version 0.2.5 rendered the same input as a single quoted string. Nothing was deployed in this test.

A second path needed no line break. The front-end template placed the index document name inside a quoted string in the JavaScript of a CloudFront Function. In the same test, a quote character in that name closed the string, and the text after it became code. This matches the advisory's statement that an attacker might change the function serving the deployed site.

The tool then ran `sam deploy` with `CAPABILITY_IAM`, which permits a stack to create IAM roles, and with `--no-confirm-changeset`, which skips the review of pending changes. The server itself gave the user no view of the altered template before deployment. It ran with the user's own AWS credentials, so the effect was bounded by what those credentials allowed.

The attacker did not need to reach the server. It was enough to place text where the agent would read it and have the agent pass the crafted value to the tool. Any approval prompt in the MCP client remained a possible barrier.

The server is read-only unless started with `--allow-write`, but the README's recommended configuration includes that option. This file rates the case high for that reason and because an injected role can outlast the session. Case 193, in the same package, was rated low because its reach was limited to JSON files.

## Mitigation

Upgrade `awslabs.aws-serverless-mcp-server` to 0.2.5 or later, and apply the fix to any fork. The release restricts most text fields to allowed patterns, quotes paths and environment values, and refuses to render any raw line break or other control character that remains.

If an upgrade must wait, start the server without `--allow-write`. This disables the deployment tool and the server's other tools that change AWS resources.

Upgrading does not alter resources already deployed. AWS recommends reviewing CloudFormation stacks created by the tool, with particular attention to IAM roles. Check the code of deployed CloudFront Functions as well.

Run the server with an AWS profile limited to the services it deploys. Lambda deployments usually need to create roles, so attach an IAM permissions boundary that caps what any new role can do.

Arguments chosen by a model are untrusted input. When they are written into infrastructure code, they need the same escaping as user input written into SQL.
