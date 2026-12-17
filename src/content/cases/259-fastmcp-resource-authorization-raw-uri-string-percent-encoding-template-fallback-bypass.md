---
caseId: "259"
title: "FastMCP authorized resource reads by exact URI string, so a percent-encoded, fragment-suffixed or trailing-? URI fell through to an untagged template and reached a resource the gateway denied"
filed: "2026-12-17"
filedDisplay: "17 Dec 2026"
firstObserved: "04 Dec 2026"
severity: low
category: "Access control / cross-tenant leakage"
status: "Patched"
affectedSystems: "fastmcp and fastmcp-slim (>=3.0.0, <3.4.13 and >=4.0.0, <4.2.7; fastmcp-slim from 3.3.0), mounted or proxied servers only"
cve: "No CVE assigned as of writing; tracked as GHSA-53cj-f5h2-r9x2 (suggested CVSS 3.1 5.3); bypass of the shadow guard added for GHSA-7xgj-8392-5q4r"
readTime: "4 min read"
related: ["231", "157", "254"]
---

## Summary

FastMCP's authorization middleware and its resource shadow guard looked up a requested resource by the exact URI string the client sent. A URI with a percent-encoded character, a `#fragment` or a trailing `?` matched no concrete resource, so the request was authorized against an overlapping template that carried no restriction. Template matching then decoded the parameter and forwarded the canonical URI to the mounted or proxied backend, which served the resource the gateway had denied. Validation ran before canonicalization.

## What was observed

The FastMCP maintainers published GHSA-53cj-f5h2-r9x2 on 4 Dec 2026, crediting YusefSyed as reporter and zachary-satterly as finder. The reporter confirmed the issue on 4.1.8, then the latest stable release, and on 4.2.0a5. Fixes shipped in fastmcp and fastmcp-slim 3.4.13 and 4.2.7. The advisory lists CWE-863, with CWE-180 as the mechanism.

Two checks compared raw strings. `AuthMiddleware.check_resource_access` in `server/middleware/authorization.py` looked up the concrete resource by the URI as received. The shadow guard in the `read_resource` path of `server/server.py`, added in October for GHSA-7xgj-8392-5q4r to stop templates from shadowing protected concrete resources, did the same. When the lookup missed, both checks moved on to template resolution. Template matching in `resources/template.py` URL-decoded the captured parameter, and `forward_uri` rebuilt the canonical URI and sent it to the child server.

```
# gateway denies:            data://report-q4        (concrete, tagged/disabled)
# backend also defines:      data://{name}           (template, untagged)
# client requests:           data://report%2Dq4
#   exact lookup  -> miss    (string differs)
#   authorize     -> template data://{name}, allowed
#   decode+forward-> data://report-q4  -> backend serves it
```

The reproduction worked with `%2D` or `%2d` in place of a hyphen, with a `#fragment` suffix, and with a trailing `?`. Double encoding, an encoded slash and `?x=1` did not get through.

The bypass required a specific composition. The gateway had to mount or proxy a backend that defined a template overlapping the protected resource's URI, and the backend could not enforce authorization itself. A single server with no mount or proxy was not affected, and neither was a backend resource carrying its own `auth=`, since the child enforced it. The caller needed an authenticated low-scope session, and access was read-only. The advisory noted that the proposed patch did not cover custom middleware that overrides `check_resource_access` with its own exact-string lookup, or the skills directory provider's separate template lookup.

This site rates the mechanism low, below the suggested CVSS 5.3. The exposed data could be anything the gateway was configured to withhold, but exploitation depended on an uncommon pairing of gateway-side policy with an unprotected overlapping template in the backend, plus authenticated access.

## Mitigation

Upgrade fastmcp or fastmcp-slim to 3.4.13 or 4.2.7. Deployments that subclass `AuthMiddleware` and override `check_resource_access` should canonicalize the URI, or authorize the URI produced by template expansion, rather than the string the client sent. Backends behind a FastMCP gateway should carry their own `auth=` on sensitive resources instead of relying on the gateway alone.

The October shadow guard fixed one route to the protected resource and compared strings the same way the middleware did. An authorization decision has to be made on the identifier the backend will actually resolve, not on the client's spelling of it.
