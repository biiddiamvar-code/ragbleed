---
caseId: "261"
title: "FrontMCP transparent auth added the token's own unverified iss claim to the accepted-issuer list and never checked aud, so any token signed by the provider's keys authenticated to the MCP server"
filed: "2026-12-18"
filedDisplay: "18 Dec 2026"
firstObserved: "18 Jul 2026"
severity: high
category: "Access control / cross-tenant leakage"
status: "Patched"
affectedSystems: "@frontmcp/auth and @frontmcp/sdk (npm, <1.5.4; analyzed on 1.4.0; fixed in 1.5.4), servers configured with auth.mode \"transparent\""
cve: "CVE-2026-67532 (GHSA-hvvp-67p3-j379, CWE-287, CVSS 3.1 8.1)"
readTime: "4 min read"
related: ["187", "186", "231"]
---

## Summary

FrontMCP's transparent authentication mode verified bearer JWTs against an external identity provider's JWKS. Before verification, `verifyTransparentToken()` decoded the untrusted payload and appended its `iss` value to the issuer list passed to `jose`'s `jwtVerify`, so the issuer check always passed. The `session:verify` flow then checked scopes but never checked `aud`. A token minted by the same identity provider for any other application or API was accepted by the MCP server, with full access to its tools and resources.

## What was observed

The FrontMCP maintainers (agentfront/frontmcp) published GHSA-hvvp-67p3-j379 on 18 Jul 2026, crediting EQSTLab as reporter. The fix shipped in `@frontmcp/auth` and `@frontmcp/sdk` 1.5.4 through pull request #502. The advisory entered the GitHub-reviewed database on 11 Dec 2026 with CVE-2026-67532 and CVSS 3.1 8.1 (PR:L, C:H, I:H). The reporter analyzed version 1.4.0. The advisory states that transparent mode is the documented mode for external IdP integration.

The first flaw was in `libs/auth/src/jwks/jwks.service.ts`. The function decoded the token without verifying it, then built the issuer allowlist from the configured provider URL plus the token's own claim:

```ts
const draftPayload = decodeJwtPayloadSafe(token);   // unverified
await jwtVerify(token, JWKS, {
  issuer: [normalizeIssuer(p.issuerUrl)]
    .concat(draftPayload?.iss ? [draftPayload.iss] : []),  // token vouches for itself
});
```

Because the token's `iss` was always in the accepted set, `jwtVerify` checked only the signature. The reporter's proof of concept registered a key under issuer `https://victim.example`, signed a token with `iss: "https://attacker.example"`, and `verifyTransparentToken()` returned `ok: true`. A strict single-issuer control rejected the same token.

The second flaw was in `libs/sdk/src/auth/flows/session.verify.flow.ts`. After a successful transparent verification, the flow stored the payload, checked required scopes and returned `authorized`. The `aud` claim was never compared with the server's own identifier.

The audience gap carried most of the practical impact. An organization usually runs one IdP tenant whose signing keys issue tokens for many applications. A user holding any legitimate token from that tenant, whether for a web app, a different API or another MCP server, could replay it unchanged against a FrontMCP server and reach every tool the server exposed, as long as the token carried the scopes the server required. The issuer flaw mattered where one JWKS signed tokens for several logical issuers.

The fix commit removed the decoded-payload issuer, validated `iss` strictly against the configured issuer and an explicit `additionalIssuers` allowlist, and added audience validation to `session:verify`. The expected audience comes from `auth.expectedAudience` when set; otherwise it is derived from the server's base URL, and the server logs a one-time warning recommending `auth.expectedAudience` or `FRONTMCP_PUBLIC_URL` so that the audience is not taken from the request `Host`. Regression tests for both flaws carry the advisory ID. The same change pinned transparent verification to asymmetric algorithms, so a symmetric key published in a provider JWKS could not verify an HMAC-signed token.

## Mitigation

Upgrade `@frontmcp/auth` and `@frontmcp/sdk` to 1.5.4 or later. Set `auth.expectedAudience` (or `FRONTMCP_PUBLIC_URL`) explicitly for each FrontMCP server rather than relying on the host-derived default, and register the server as its own API or resource in the IdP so its tokens carry a distinct `aud`. Where the IdP tenant is shared, review access logs for tokens whose `aud` or `azp` named another application.

The configured issuer was correct in every deployment. The code accepted whatever issuer the token declared, which meant the token's unverified claim defined what counted as valid for that same token.
