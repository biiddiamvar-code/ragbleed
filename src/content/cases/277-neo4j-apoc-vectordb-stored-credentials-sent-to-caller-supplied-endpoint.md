---
caseId: "277"
title: "Neo4j APOC Extended attached stored vector database credentials to requests whose endpoint the caller had replaced, letting ordinary database users collect the keys"
filed: "2026-12-28"
filedDisplay: "28 Dec 2026"
firstObserved: "01 Dec 2026"
severity: medium
category: "Embedding / vector store exposure"
status: "Patched"
affectedSystems: "APOC Extended for Neo4j (>=5.20.0, <5.26.5; >=2026.01.0, <2026.10.0)"
cve: "CVE-2026-135129 (GHSA-5w26-pcxf-9fj9, CWE-200 / CWE-862 / CWE-918, CVSS 4.0 6.0)"
readTime: "4 min read"
related: ["245", "147", "240"]
---

## Summary

APOC Extended, an extension library for Neo4j, lets an administrator store the address and credentials of an external vector database under a short name. Other users then query that database by name without seeing the key. The query procedures also accepted an `endpoint` option, which replaced the stored address while the stored credentials stayed on the request. Any user who could run the procedures and knew a configuration name could have the server send the key to a host of their choice. Fixed in 5.26.5 and 2026.10.0.

## What was observed

Neo4j published the advisory on 1 Dec 2026 and credited Amitay Shahar with the finding. The affected procedures, `apoc.vectordb.<vendor>.*`, connect Neo4j to Pinecone, Qdrant, Chroma, Milvus and Weaviate.

The design separated two roles. `apoc.vectordb.configure` was restricted to administrators and wrote the host, credentials and mapping to the `system` database. The query procedures looked that record up by name on behalf of the caller. The 2026.04.0 source shows where the separation failed:

```java
// VectorDbUtil.getCommonVectorDbInfo(), 2026.04.0 (abridged, comments added)
config = new HashMap<>(configuration);              // caller's options, may hold "endpoint"
config = getCredentialsFromSystemDb(...);           // stored key added as a header
config.putIfAbsent("endpoint", storedHostEndpoint); // caller's endpoint kept if present
```

The stored host was only a default. Nothing compared the final endpoint with the host the credentials had been stored for. The key left the server as an `Api-Key` header for Pinecone, or as a Bearer token under the default handler.

Two conditions limited the exposure. An administrator must have stored at least one configuration, and the attacker needed an authenticated session with execute permission on the procedures. The advisory states that Enterprise Edition grants that permission to `PUBLIC` by default. Configuration names were not listed to non-administrators, but the advisory notes that they could be guessed.

The same fix commit closed a related gap in the `apoc.ml` procedures. Its message states that a server-configured OpenAI key, and server-configured AWS credentials for Bedrock and SageMaker, could also be sent to an endpoint chosen by the caller. The CVE description covers only the `apoc.vectordb` procedures.

This file rates the case medium, in line with the vendor. The leaked key worked outside Neo4j, with whatever access the vector database granted it, but only deployments that used the stored-configuration feature were exposed. CISA's assessment on the day of publication recorded no known exploitation.

## Mitigation

Upgrade APOC Extended to 5.26.5 or 2026.10.0. Stored credentials are now sent only when the endpoint has the same scheme, host and port as the stored host. In any other case, or when no host was stored, the call fails before a request is made. Workflows that combined a stored key with a different endpoint must now pass the host and credentials explicitly. The `apoc.ml` procedures apply a similar rule, and a custom OpenAI-compatible endpoint has to be set through `apoc.ml.openai.url`.

Where an upgrade must wait, the advisory gives two workarounds: pass credentials in each call instead of storing them, or deny execution with `DENY EXECUTE PROCEDURE apoc.vectordb.* ON DBMS TO <role>`. If untrusted users had access to the procedures, rotate the stored keys. Outbound connection logs from the Neo4j host can show requests to unfamiliar destinations.

Multi-database installations should watch for a further release. A follow-up change dated 16 Dec 2026 binds each stored configuration to the database it was created for, because a user of one database could use a configuration stored for another. No tagged release contained that change when this file was written.

A stored credential should be bound to its destination at the moment it is stored. If the caller can still choose where the request goes, hiding the key from the caller protects nothing.
