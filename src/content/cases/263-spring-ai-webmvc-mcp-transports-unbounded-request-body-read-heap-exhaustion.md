---
caseId: "263"
title: "Spring AI's WebMVC MCP server transports read each POST body into a String with no size limit before any validation, letting unauthenticated oversized requests exhaust the JVM heap"
filed: "2026-12-20"
filedDisplay: "20 Dec 2026"
firstObserved: "17 Dec 2026"
severity: medium
category: "Denial of service / resource exhaustion"
status: "Patched"
affectedSystems: "Spring AI mcp-spring-webmvc (org.springframework.ai, 2.0.0 through 2.0.3 and 2.1.0; fixed in 2.0.4 and 2.1.1 OSS, 2.0.3.1 and 2.1.0.1 Enterprise Support)"
cve: "CVE-2026-59493 (CWE-770, CVSS 3.1 7.5)"
readTime: "3 min read"
related: ["242", "198", "202"]
---

## Summary

Spring AI exposes MCP servers from Spring Boot applications, and its WebMVC transports accept JSON-RPC messages as HTTP POST bodies. All three WebMVC transports read the complete body into memory as a String before deserializing it, with no byte limit and no `Content-Length` check. An unauthenticated client that could reach the endpoint could send oversized or repeated large bodies and drive the JVM into `OutOfMemoryError`. Fixed in Spring AI 2.0.4 and 2.1.1.

## What was observed

Spring published the advisory for CVE-2026-59493 on 17 Dec 2026, crediting Daehyun Kang and, independently, thientc (VinSOC). The affected classes were `WebMvcSseServerTransportProvider`, `WebMvcStreamableServerTransportProvider` and `WebMvcStatelessServerTransport` in `mcp-spring-webmvc`.

Each transport's POST handler extracted the transport context and then read the body in one call:

```
// handlePost(ServerRequest request), pre-fix (abridged)
// String body = request.body(String.class);   // no byte cap
// JSONRPCMessage msg = McpSchema.deserializeJsonRpcMessage(mapper, body);
```

`ServerRequest#body(String.class)` imposes no limit of its own. Chunked requests without a declared length were read until the client stopped sending. The read happened before any MCP-level validation, so the body did not need to be valid JSON-RPC to be buffered in full. The Streamable HTTP and Stateless transports accepted any POST carrying the expected `Accept` headers; the SSE transport required only a session ID, which any client obtained by opening the SSE stream. Parallel requests multiplied the allocation.

The advisory stated that applications which do not expose the endpoint to untrusted clients, or which enforce a body size limit in front of it, are not affected. The same release cycle also closed CVE-2026-59490, in which the Streamable HTTP starters offered no properties to cap or evict server-side sessions; an August advisory, CVE-2026-59279, had addressed unbounded session allocation on the same transports.

Spring rated the issue high, CVSS 3.1 7.5. This file rates it medium: the endpoint was reachable without authentication in the default starter configuration, but the consequence was loss of availability, with no confidentiality or integrity impact.

## Mitigation

Upgrade Spring AI to 2.0.4 or 2.1.1 (or the Enterprise Support releases 2.0.3.1 and 2.1.0.1). Where an upgrade is not immediate, enforce a maximum request body size at a reverse proxy, API gateway, servlet container or servlet filter in front of the MCP endpoint, and require authentication on it, for example with Spring Security. The releases fixing CVE-2026-59490 add the `spring.ai.mcp.server.streamable-http.max-sessions` and `session-idle-timeout` properties; set them deliberately rather than relying on defaults.

An MCP endpoint is an HTTP endpoint first. Size limits belong ahead of the protocol parser, because a transport that reads before it validates has already spent the memory by the time it rejects the message.
