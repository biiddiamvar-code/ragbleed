---
caseId: "240"
title: "LangChain4j vector stores wrote non-String metadata filter values into queries via toString(), letting loosely typed input rewrite tenant filters"
filed: "2026-12-05"
filedDisplay: "05 Dec 2026"
firstObserved: "04 Dec 2026"
severity: medium
category: "Access control / cross-tenant leakage"
status: "Patched"
affectedSystems: "LangChain4j (Maven dev.langchain4j) langchain4j-pgvector, langchain4j-mariadb, langchain4j-milvus, langchain4j-mongodb-atlas, langchain4j-chroma (< 1.5.4-beta11, 1.6.0-beta12 to < 1.11.12-beta19, 1.12.1-beta21 to < 1.19.4-beta29, 1.20.0-beta30 to < 1.23.0-beta33); langchain4j-milvus-v2 (< 1.19.4-beta29, 1.20.0-beta30 to < 1.23.0-beta33)"
cve: "No CVE assigned as of writing; tracked as GHSA-6wgf-c23j-fj2v (CWE-89 / CWE-943, CVSS 3.1 8.1)"
readTime: "4 min read"
related: ["012", "044", "131"]
---

## Summary

Five of LangChain4j's embedding-store integrations translated metadata filters into native query text by calling `toString()` on any value that was not a `String`, with no quoting or escaping. In the MongoDB Atlas and Chroma stores, equality was written in shorthand form, so a map value was read as a query operator. An application that passed untrusted, loosely typed values into a `Filter` could have its query logic rewritten, including a tenant condition attached with `and(...)`. The fixed releases bind values as parameters or emit explicit operators.

## What was observed

The advisory, GHSA-6wgf-c23j-fj2v, was published on 4 Dec 2026 and credited zachariah-mithani. It lists no CVE identifier. One secondary report cited a CVE number for the issue; this file could not confirm it against the advisory or a CVE record and omits it.

LangChain4j exposes a store-agnostic `Filter` API (`metadataKey("tenant").isEqualTo(...)`, `isIn(...)`, `and(...)`) that each integration compiles into its own query language. The defect sat in that compilation step, and took a different form per store:

- **pgvector:** `isIn` and `isNotIn` concatenated non-String values into single-quoted SQL using `toString()` without escaping. Before 1.11.0, plain String values in those two methods were unescaped as well. Scalar comparisons failed rather than injecting.
- **MariaDB:** any value that was not a `String`, `UUID` or `Collection` was inserted with `toString()` and no quotes, in both comparison filters and `isIn`/`isNotIn`.
- **Milvus and Milvus v2:** non-String values were written into the boolean filter expression with `toString()` and no quotes.
- **MongoDB Atlas and Chroma:** `IsEqualTo` was emitted as `{key: value}`. When the value was a `Map` such as `{"$ne": "x"}`, the store interpreted it as an operator rather than a literal.

```java
// application code, tenant scoping applied server-side
Filter f = metadataKey("tenant").isEqualTo(currentTenant)
        .and(metadataKey("doc_type").isEqualTo(requestJson.get("docType")));
// requestJson.get("docType") is a JsonNode / Map, not a String
// Chroma / MongoDB Atlas: {"doc_type": {"$ne": "x"}}  -> operator, not literal
// pgvector / MariaDB / Milvus: value.toString() spliced into query text
```

Reach required an application to hand a non-scalar or object-typed value to the filter builder. The advisory and coverage identified two realistic paths: request JSON forwarded into filters as `JsonNode` or `Map`, and LLM tool-call arguments mapped into filters without type coercion, which places the input under the control of anyone able to inject text into the model's context. Applications that passed only strings, numbers, UUIDs or booleans through the typed builders were not affected, apart from pgvector before 1.11.0. With reach, the impact was reading other users' or tenants' rows through `search`, including pgvector hybrid search, or deleting rows across the collection through `removeAll(Filter)`.

This was the second filter-compilation advisory for these stores in 2026. GHSA-2mfg-cc43-9pcj (CVE-2026-55405, published 10 Jul 2026) had fixed SQL injection through crafted metadata keys in pgvector and MariaDB, and unescaped String values in MariaDB. That fix escaped the cases it named and left the `toString()` path for other value types in place.

The advisory scores the issue CVSS 3.1 8.1 with high attack complexity. This file rates it medium. The flaw is in a widely used library and the data at stake is cross-tenant, but exploitation depended on an application-side pattern, untyped values in filters, that the typed builder API does not encourage.

## Mitigation

Upgrade the affected store modules to 1.23.0-beta33, 1.19.4-beta29, 1.11.12-beta19 or 1.5.4-beta11, according to the release line in use. In the fixed versions, pgvector and MariaDB bind filter values as JDBC parameters, Milvus rejects unsupported value types, and MongoDB Atlas and Chroma emit an explicit `$eq`. The 1.23.0 line also adds creation-time validation of filter values in `langchain4j-core`; this is a breaking change and was not backported, so older lines receive only the per-store fixes. On pgvector older than 1.11.0, upgrading is the only remedy.

Independently of version, coerce every externally sourced filter value, including values produced by model tool calls, to a scalar type before it reaches the `Filter` builder, and apply tenant scoping in a layer the request cannot reach. A filter API that compiles to several query languages inherits the escaping rules of all of them; one string-building shortcut in any backend is enough to turn a tenant predicate into an attacker-editable clause.
