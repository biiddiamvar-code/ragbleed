---
caseId: "270"
title: "Open WebUI checked shared-folder attachments against the folder owner instead of the editor, letting write collaborators pull the owner's private knowledge bases into chat"
filed: "2026-12-25"
filedDisplay: "25 Dec 2026"
firstObserved: "17 Dec 2026"
severity: medium
category: "Access control / cross-tenant leakage"
status: "Patched"
affectedSystems: "Open WebUI (pip package, >=0.11.0, <0.12.0) where a user holds write access to another user's folder"
cve: "CVE-2026-154697 (GHSA-84m2-j8c5-mhm8, CWE-639 / CWE-863, CVSS 3.1 6.5)"
readTime: "4 min read"
related: ["082", "131", "079"]
---

## Summary

Open WebUI folders can carry knowledge bases and files that are supplied as context to chats held in the folder. When a collaborator edited a shared folder, the server checked new attachments against the folder owner's permissions, not the collaborator's. A collaborator with write access could therefore attach the owner's private knowledge bases and receive their contents in chat. The flaw was introduced in 0.11.0 and fixed in 0.12.0.

## What was observed

The maintainers published the advisory on 17 Dec 2026, crediting SounLabs as reporter. The CVE record followed on 23 Dec. The fix had shipped on 10 Oct in 0.12.0. The mechanism below was confirmed by comparing the published 0.11.4 and 0.12.0 packages.

Two routes accepted attachments from a collaborator: folder update, and subfolder creation inside a shared folder. Both confirmed that the caller had write access to the folder. Both then ran the read check on the wrong account:

```python
# routers/folders.py, folder update (abridged)
# 0.11.4: can_read_all_folder_files(submitted_files, owner)
# 0.12.0: the owner check stays, and is followed by
#         can_read_all_folder_files(added_files, user)   # user = the editor
```

The owner could read their own private items, so the check passed. The chat pipeline did not catch the error later. It confirmed that the person chatting could read the folder, then filtered the folder's attachments by what the owner could read. That is the intended design for sharing: the owner's attachments are meant to reach collaborators. It is safe only if the owner, or someone with equal access, chose them.

According to the advisory, a collaborator who was refused a private knowledge base directly could attach it and receive its contents as chat context. The same worked for single files and for subfolders. The affected function also handled notes, which the advisory does not mention.

Exposure was bounded by the owner's access. In 0.11.4 the check approved every well-formed entry for an administrator, so a folder owned by one was the worst case. The advisory states that, under the default administrator access setting, a collaborator could attach any knowledge base or file on the instance.

Three conditions limited the flaw. The attacker needed write access to the folder, since read-only collaborators could not attach anything. The attacker also had to know the identifier of each target item. Finally, the package leaves folder sharing off by default for ordinary users, so someone had to have shared a folder first. This file rates the case medium for those reasons. No data was altered.

## Mitigation

Upgrade to 0.12.0 or later. Each entry an editor adds is now checked against the editor's own access, and subfolder creation checks the creator. Entries the owner had already attached still work when an editor sends them back unchanged. Version 0.13.5 or later is the better minimum, because it also covers cases 268 and 269.

The advisory lists no workaround. Until the upgrade, reduce write grants on shared folders to read, starting with folders owned by administrators.

The upgrade does not appear to remove attachments added earlier. The new check runs when a folder is edited, not on entries already stored. Review the attachments on every folder that had write collaborators under an affected version, including its subfolders, and remove any the owner did not add.

Version 0.12.0 made a related change: write access to a folder no longer allows a collaborator to change who else the folder is shared with. Review those grants at the same time.

When one user acts on another's resource, two permissions are in play. Checking only the owner's lets the caller borrow it.
