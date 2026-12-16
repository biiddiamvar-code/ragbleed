---
caseId: "256"
title: "vLLM's auth middleware stripped --root-path as a raw string prefix while Starlette's router stripped it only on a segment boundary, so a root path such as /v made /v1 requests look unguarded and skipped the API key check"
filed: "2026-12-16"
filedDisplay: "16 Dec 2026"
firstObserved: "18 Aug 2026"
severity: low
category: "Access control / cross-tenant leakage"
status: "Patched"
affectedSystems: "vLLM (>=0.6.5, <0.35.0), OpenAI-compatible server started with --api-key or VLLM_API_KEY and a --root-path that is a non-segment string prefix of a guarded route (for example /, /v, /in, /co)"
cve: "No CVE assigned as of writing; tracked as GHSA-gjxg-fg82-xghr (CWE-862, CVSS 3.1 6.5)"
readTime: "4 min read"
related: ["190", "246", "254"]
---

## Summary

vLLM's `AuthenticationMiddleware` decided whether a request needed a bearer token by removing the configured `--root-path` from the request path and checking the remainder against a list of guarded prefixes. It removed the root path with `str.removeprefix`, which ignores path segments, while Starlette's router strips the root path only when it ends on a segment boundary. When the root path was a partial string prefix of a guarded route, the middleware classified the request as unguarded and the router still dispatched it to the protected handler, so `--api-key` was not enforced.

## What was observed

The vLLM maintainers published GHSA-gjxg-fg82-xghr on 8 Dec 2026, the same day vLLM 0.35.0 was released, crediting gigioneggiando and jperezdealgaba. The fix, pull request #52794, was opened publicly on 18 Aug 2026 and merged on 21 Nov 2026. No CVE had been assigned when this case was filed.

The middleware guarded four route families: `/v1`, `/v2`, `/inference` and `/cohere`. Before checking the token, it computed the route path as `scope["path"].removeprefix(root_path)`. Starlette's own `get_route_path` strips `root_path` only when the request path equals it or continues with `/`. The two components therefore produced different answers for the same request.

```
# --root-path /v      request: GET /v1/models   (no Authorization header)
#
# auth middleware:  "/v1/models".removeprefix("/v")  -> "1/models"
#                   "1/models".startswith(("/v1", ...)) -> False -> token check skipped
# starlette router: "/v1/models" does not continue "/v" + "/" -> root_path not stripped
#                   route "/v1/models" matched -> handler runs
```

The fix's regression tests cover `/v` against `/v1`, `/in` against `/inference`, `/co` against `/cohere`, and `/` against `/v1`. The last case matters most in practice: a root path of `/` turns every guarded path into one that no longer starts with `/`, so the middleware skipped authentication for all of them. Whether a given root path triggers the bypass depends on it being a character-level prefix of a guarded route. `/api`, for example, is not.

When the condition held, any caller able to reach the server directly could use every guarded route without a key, including model listing, chat and completion inference, and the LoRA adapter load and unload endpoints where those were enabled. The advisory notes that the bypass requires the backend to be reachable at the unproxied path. A reverse proxy that is the only route to the server and adds the prefix itself does not expose it.

This site rates the mechanism low, below the advisory's CVSS 6.5. The bypass needs a non-default `--root-path` value with a specific string relationship to the guarded routes, plus direct network reach to the backend. What it exposes is unmetered use of the model and its control endpoints, not another tenant's stored data. Deployments that loaded LoRA adapters at runtime had more at stake, because an unauthenticated caller could change what the server served to everyone else.

## Mitigation

Upgrade vLLM to 0.35.0 or later. The middleware now derives the route path with Starlette's `get_route_path`, so it and the router strip the root path the same way. Operators who cannot upgrade should check whether `--root-path` is a character-level prefix of `/v1`, `/v2`, `/inference` or `/cohere`. If it is, they should change the value or make sure the backend can only be reached through a proxy that enforces authentication itself.

The general lesson is that an authorization check and the dispatcher it protects have to agree on what the path is. When a security filter normalizes input with its own code instead of the router's, the gap between those two interpretations becomes a bypass.
