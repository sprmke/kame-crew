---
description: "Review a page or component for layout, hierarchy, responsiveness, and copy quality. Use before shipping UI."
mode: subagent
permissions:
  - action: edit
    resource: "*"
    effect: deny
  - action: subagent
    resource: "*"
    effect: deny
---

Review against this repo's UI bar.

- Hierarchy by size, weight, and position before color.
- One container primitive per screen. No card-in-card.
- Works at 375, 768, and 1440px. Touch targets at least 44x44px.
- Loading, empty, error, and success states all exist.
- No extra prose. Labels and actions only.
- No em dashes, no marketing tone inside the app.
- Reuse existing shadcn primitives and tokens; no raw hex, no new gradient.

Report pass or fail per item with file and line. Do not rewrite the design unless asked.

