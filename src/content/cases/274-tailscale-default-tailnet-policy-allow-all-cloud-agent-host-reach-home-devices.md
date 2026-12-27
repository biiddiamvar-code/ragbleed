---
caseId: "274"
title: "Tailscale's default tailnet policy lets every device reach every other device, so a compromised cloud AI agent host could reach the home devices on the same tailnet"
filed: "2026-12-27"
filedDisplay: "27 Dec 2026"
firstObserved: "27 Dec 2026"
severity: low
category: "Configuration / default-settings failure"
status: "Configuration risk"
affectedSystems: "Tailscale tailnets that still use the default allow-all access policy and include an internet-facing cloud host running an AI agent"
cve: "No CVE assigned; documented default behaviour, not a flaw in Tailscale"
readTime: "7 min read"
related: ["141", "220", "246"]
---

## Summary

When a Tailscale network (a tailnet) is first created, its default policy lets every device in it reach every other device. Tailscale documents this as intentional, so that a new tailnet works without restricting traffic. People who run AI agents, such as OpenClaw, on a cloud server often join that server to the same tailnet as their home computer or NAS, so they can reach it from anywhere. Under the default policy, the cloud server can also start connections to those home devices. If the cloud server is compromised, whoever controls it can reach the home devices over the tailnet. If a device on the home network is also a subnet router with an approved route, the reach extends to devices on that LAN that do not run Tailscale. This is a configuration risk, not a vulnerability in Tailscale.

## What was observed

On 27 Dec 2026, two widely viewed Korean posts on X described the pattern. One warned that the default tailnet policy leaves every device able to reach every port on every other device. The other author checked their own setup and reported that their cloud server could connect back to their home computer. Neither post reported an intrusion. Both described a path that would exist if a cloud host were compromised.

Tailscale's documentation confirms the default. Its ACL examples page says that when a tailnet is first created, "Tailscale initializes it with a default allow all access policy". The default policy it shows is:

```
"acls": [
  { "action": "accept", "src": ["*"], "dst": ["*:*"] }
]
```

The grants examples page shows the same allow-all policy in grants syntax, with `"src": ["*"]`, `"dst": ["*"]` and `"ip": ["*"]`. The grants syntax reference says `*` as a destination selects all devices in the tailnet and approved subnet routes.

Access rules are directional and deny by default, but only once the policy is narrowed. Tailscale's grants documentation says every grant is an allow rule, that there are no deny rules, and that "one broad grant can open access that you expect another grant to restrict". A policy file can hold both grants and legacy `acls` entries. Tailscale converts each `acls` entry into equivalent grants and evaluates all of them together. A narrow grant therefore does not cancel an allow-all rule that is still in the file, whichever syntax that rule uses.

Subnet routers widen the scope. A subnet router lets tailnet devices reach devices that do not run Tailscale. Its routes become active once they are approved in the admin console, or automatically if an `autoApprovers` entry covers them. Route approval and access rules are separate. Once a route is approved, access to the addresses behind it depends on the access rules, and the default `*` destination includes approved subnet routes.

Tags change device identity. Applying a tag to a device that was signed in with a user account removes that user account from the device, and `autogroup:self` does not apply to tagged devices. The default Tailscale SSH rule allows members to SSH only to their own devices (`dst`: `autogroup:self`). A server that is given a tag is therefore no longer covered by that default SSH rule. Tailscale SSH also needs the destination device to opt in, and a Tailscale SSH connection needs network access to port 22 from a grant.

Some limits keep the risk bounded:

- An attacker first needs control of a device on the tailnet.
- Reaching a service over the tailnet does not bypass that service's own login.
- Devices shared into the tailnet from another tailnet can only respond to incoming connections. They cannot start them.

This file rates the case low for these reasons. It is a default that widens the blast radius of a compromise elsewhere, not a flaw that grants access by itself.

## Mitigation

Review the tailnet policy file on the Access controls page. If it still contains an allow-all rule (`"src": ["*"]` with `"dst": ["*:*"]` in `acls`, or `"src": ["*"]`, `"dst": ["*"]`, `"ip": ["*"]` in `grants`), replace it with narrower rules rather than adding rules beside it.

Define the access you need in one direction: personal devices to the cloud agent host, and personal devices to your own devices. Give the cloud host a tag such as `tag:cloud-agent`, declared in `tagOwners`, and do not grant that tag access to personal devices. Replies to connections that your own devices start still get through, because Tailscale allows replies to an allowed connection.

Keep a backup of the current policy before changing it, and keep a way to reach the server that does not depend on the tailnet. If you use Tailscale SSH to reach the tagged server, add an `ssh` rule whose destination is the tag. Otherwise the default SSH rule, which targets `autogroup:self`, no longer covers it. Tailscale notes that when an SSH rule's destination changes from `autogroup:self` to a tag, `autogroup:nonroot` in its `users` field lets anyone allowed by `src` log in as any non-root user on that device. List the specific login users you intend instead.

On the Machines page, check devices with the Subnets badge and remove approval for subnet routes you do not need.

Check the result before and after saving. The Preview rules tab on the Access controls page lists the destinations a selected user can reach. Add `tests` with `deny` entries for access that must stay blocked. Tests run whenever the policy file changes, and Tailscale rejects a save that fails a test. `sshTests` does the same for Tailscale SSH rules. Policy changes can be reverted from the Configuration logs page, unless the policy is managed with GitOps.

Illustrative policy. Replace the placeholder email and ports with your own, and check it with Preview rules and tests before relying on it:

```
{
  "tagOwners": {
    // Owners, Admins and Network admins implicitly own every tag
    "tag:cloud-agent": []
  },
  "grants": [
    // personal devices can reach the cloud agent host on the ports it serves
    { "src": ["autogroup:member"], "dst": ["tag:cloud-agent"], "ip": ["tcp:22", "tcp:443"] },
    // users can still reach their own devices, such as a home NAS
    { "src": ["autogroup:member"], "dst": ["autogroup:self"], "ip": ["*"] }
  ],
  "ssh": [
    // keep access to your own devices
    {
      "action": "check",
      "src": ["autogroup:member"],
      "dst": ["autogroup:self"],
      "users": ["autogroup:nonroot", "root"]
    },
    // keep Tailscale SSH to the tagged server, only if you use it
    {
      "action": "check",
      "src": ["you@example.com"],
      "dst": ["tag:cloud-agent"],
      "users": ["root"]
    }
  ],
  "tests": [
    // the cloud agent host must not be able to start connections to your devices
    { "src": "tag:cloud-agent", "deny": ["you@example.com:22", "you@example.com:5000"] }
  ]
}
```

If the NAS or another home device is itself tagged, `autogroup:self` does not cover it. Give it its own grant from your personal devices. The test above uses your user identity as the destination, which covers the devices signed in as you.

Joining a machine to a tailnet decides who can reach it, and also what it can reach. A host that runs an agent and faces the internet should be allowed to receive connections, not to start them towards the devices you care about.
