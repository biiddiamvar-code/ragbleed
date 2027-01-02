---
caseId: "283"
title: "The StarRocks MCP server ran model-written chart code through eval() behind a validator that blocked nested calls but not function references, allowing code execution on the server host"
filed: "2027-01-02"
filedDisplay: "02 Jan 2027"
firstObserved: "01 Dec 2026"
severity: high
category: "Prompt injection (direct or indirect)"
status: "Patched"
affectedSystems: "mcp-server-starrocks (PyPI, StarRocks/mcp-server-starrocks, 0.1.2 to 0.4.0 per the vendor; <0.5.0 per the CVE record)"
cve: "CVE-2026-163493 (CNA: VulnCheck; CWE-95, CVSS 4.0 7.7, CVSS 3.1 7.5)"
readTime: "4 min read"
related: ["044", "159", "098"]
---

## Summary

The official MCP server for the StarRocks database included a tool that drew charts from query results. The model supplied the chart as a line of Python, and the server ran it with `eval()`. A validator rejected expressions that contained nested function calls, but it accepted a reference to a function that the charting library would call later. That gap allowed arbitrary code to run as the MCP server's user. Version 0.5.0 removed the tool.

## What was observed

Dilanka Kaushal Hewage reported the flaw publicly in issue #63 on 1 Dec 2026, noting that the repository had no private reporting channel enabled. The maintainers merged a fix on 29 Dec 2026, and VulnCheck published CVE-2026-163493 on 31 Dec 2026. The 0.5.0 release notes also credit other researchers who reported the same tool. This file relies on those records and on the source code.

The tool, `query_and_plotly_chart`, took an SQL query and a `plotly_expr` string. The query result was loaded into a pandas DataFrame named `df`, and the expression was evaluated with access to `df` and to Plotly Express as `px`.

```python
# server.py, 0.4.0 (abridged, comments added)
validate_plotly_expr(plotly_expr)
#   must be a single px.<something>(...) call
#   no argument may contain another call, e.g. open(...)
#   attribute references such as df.eval are not examined

fig = eval(plotly_expr, {"px": px}, {"df": df})
```

The validator looked for calls written in the expression. Plotly Express can make calls of its own. Its `trendline_options` argument is passed on to pandas, and some pandas methods invoke any function they are given. The CVE record states that attackers passed `DataFrame.eval` this way, by reference, and reached operating system commands.

Two parts of this chain were checked for the file, without running an exploit. The 0.4.0 validator rejected an expression containing a nested `open()` call and accepted one that carried `df.eval` inside `trendline_options`. Separately, Plotly 7.3.0 with pandas 3.1.2 invoked a harmless test function supplied through the same argument.

The expression was written by the model, so anything that influenced the model could influence the code. Text stored in a database row and returned by an earlier query is one such source. A person who could reach the server directly could also call the tool without a model. The database account needed only enough access to return one row.

This file rates the case high, in line with the CVE. The tool was registered by default, and the server process holds the StarRocks credentials. Exploitation through a model still depends on the model passing on a crafted expression. CISA's assessment on 31 Dec 2026 recorded no known exploitation.

## Mitigation

Upgrade to 0.5.0. The release removes `query_and_plotly_chart` along with the Plotly and Kaleido dependencies, so workflows that used the tool need another way to draw charts.

If an upgrade must wait, disable the tool in the MCP client or remove its registration from the server. Tightening the validator is not a reliable substitute, because the set of functions reachable from a DataFrame is large.

Three further controls apply to any version:

- Run the server as an unprivileged user in a container, with a StarRocks account limited to the data it needs.
- Keep the HTTP transport on localhost, or put authentication in front of it. Client authentication was added in 0.5.0 and is off by default.
- Search logs for `plotly_expr` values that contain `trendline_options` or a `df.` attribute used as a value. The server logged a shortened form of each expression, so a long one may be cut off.

If a suspicious expression is found, rotate the StarRocks credentials and any other secret available to the process.

Where a tool needs a chart, it should accept a chart type and column names as data. A filter on Python source has to anticipate every function that the libraries behind it may call.
