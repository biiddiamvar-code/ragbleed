---
caseId: "230"
title: "Auth0 AI's FGA retriever did not distinguish authorization checks across users, relations or conditions, admitting FGA-denied documents into the RAG context"
filed: "2026-11-30"
filedDisplay: "30 Nov 2026"
firstObserved: "10 Nov 2026"
severity: medium
category: "Access control / cross-tenant leakage"
status: "Patched"
affectedSystems: "auth0-ai-langchain (PyPI, < 1.0.2; fixed in 1.0.2) and auth0-ai-llamaindex (PyPI, < 1.0.3; fixed in 1.0.3), FGA retriever"
cve: "CVE-2026-108167 (GHSA-43rq-mx95-c3xx, CWE-863; CNA Okta scored CVSS 3.1 6.5, CISA-ADP scored 7.5)"
readTime: "4 min read"
related: ["131", "008", "079"]
---

## Summary

The FGA retriever in Auth0's `auth0-ai-python` integrations for LangChain and LlamaIndex is the component that filters retrieved documents against Auth0 Fine-Grained Authorization before they reach the model. Per the CVE record, it "does not distinguish between authorization checks under different users, relations, or conditions." When one retrieval returned several documents that mapped to the same FGA object under different authorization contexts, documents that FGA denied were passed into the model context and could surface in the generated answer. Okta fixed the issue in `auth0-ai-langchain` 1.0.2 and `auth0-ai-llamaindex` 1.0.3.

## What was observed

Okta, acting as CNA, published CVE-2026-108167 and its advisory on 10 Nov 2026, referencing GitHub advisory GHSA-43rq-mx95-c3xx in the `auth0/auth0-ai-python` repository. No reporter was credited on the pages reviewed. The affected component was the retriever wrapper that applications place in front of a vector store or other retriever; its purpose was to check each candidate document against FGA and drop those the check denied before the documents were added to the prompt.

The advisory listed two preconditions. The application used the LangChain or LlamaIndex FGA retriever to filter documents, and a single retrieval included multiple documents that mapped to the same FGA object but were associated with different users, relations or authorization contexts. Under those conditions the retriever did not keep the checks apart. A result obtained for one combination of user, relation and condition was effectively applied to documents that required a different one, so a denied document passed the filter alongside an allowed one.

```
# Illustrative only — one retrieval, two chunks, same FGA object
chunk A -> object doc:report-q3, check (user:alice, relation:viewer)  -> allowed
chunk B -> object doc:report-q3, check (user:alice, relation:owner)   -> denied by FGA
# affected retriever: checks not distinguished -> chunk B also reaches the prompt
```

Okta did not publish the code-level mechanism, such as whether results were deduplicated or cached by object identifier or misattributed within a batch check, and this file has not independently reviewed the patch diff. The description above is limited to what the CVE record and the vendor advisory state. The vendor advisory is also internally inconsistent on the lower bound of the affected range: its affected-versions section names versions before 1.0.2 and 1.0.3, while its resolution section says the bug is present before 1.0.1 and 1.0.2. Both sections agree on the fixed releases. Okta's advisory index lists a separate same-day advisory for the JavaScript SDK, CVE-2026-107372 ("Improper Access Control in auth0-ai-js Document Retrieval"), which was not examined for this file.

This file rates the issue medium. The CISA-ADP enrichment scored it 7.5 with no privileges required; the CNA's own score was 6.5 with low privileges, which matches the requirement that the attacker be a user of the RAG application. The exposed data was whatever the authorization model existed to protect, which argues for high, but the leak required a specific data layout in which multiple documents in one result set mapped to the same FGA object under different contexts. That is a modelling choice some deployments make and many do not, not a default.

## Mitigation

Upgrade `auth0-ai-langchain` to 1.0.2 or later and `auth0-ai-llamaindex` to 1.0.3 or later. Applications whose chunks or documents share an FGA object across different relations, users or conditional tuples should review generated answers and retrieval logs from the affected period for content the requesting user could not otherwise read, and add a regression test that retrieves mixed-permission documents for one object in a single query.

A post-retrieval filter is an authorization decision executed once per document, and its correctness depends on every input to that decision, not on the object identifier alone. Where the index can carry the permission context, filtering at query time in the vector store reduces how much denied content ever reaches application code.
