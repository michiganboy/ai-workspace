---
name: salesforce-mapping
description: Discover Salesforce sandbox metadata and create interactive browser diagrams for a Flow, an object's dependencies, or permission assignments and record sharing.
---

# Salesforce mapping

Identify the requested Salesforce sandbox and scope. Use the workspace project workflow to obtain approval for read-only discovery. Use official Salesforce skills and docs to select the supported API and verify its schema. Save the map and its sanitized evidence inside the approved project folder.

## Map a Flow

Confirm the Flow API name, intended version, and status. Use [Tooling API Flow](https://developer.salesforce.com/docs/platform/api-tooling/references/tooling-objects/tooling-flow.html) or [Flow metadata](https://developer.salesforce.com/docs/platform/api-metadata/references/meta-types/metadata-flow.html) to retrieve the approved version. Map the entry conditions, executable steps, decisions with named outcomes, loops, screens, record or service calls, subflows, and fault paths when present. Trace connector targets from metadata. Distinguish a subflow boundary from a path actually inspected. Record the selected version and any unavailable branches. For large Flows, make the main map a readable overview of the major stages. Add detailed diagram sections for complex branches, fault handling, or subflows, with clear entry and exit labels so the views connect.

## Map an object

Start with [sObject Describe](https://developer.salesforce.com/docs/platform/api-rest/guide/resources-sobject-describe.html) for fields and relationships. Look for record types, validation or duplicate rules, sharing, field permissions, triggers, and flows. Inspect page layouts, their assignments, Lightning Record Pages, compact layouts, list views, and related lists where available. Read Tooling, Metadata, REST, or UI API sources appropriate to each category. Group the inventory into clickable nodes with identified components and references. Keep detailed inventories in project files when the visual overview would be too dense. Record coverage by category and note any unavailable metadata.

## Map permissions

Confirm whether the view starts from a person, profile, permission set, group, role, object, or record. For an org-wide overview, group results by access layer and build smaller maps for detailed access paths. Trace assignments, permission set group components and muting, profile and permission set grants, object CRUD, field visibility and edit access, system permissions, and other in-scope entitlements such as applications, tabs, record types, Apex classes, flows, licenses, and custom permissions. For record access, inspect applicable sharing defaults, rules, share entries, roles, territories, teams, public groups, queues, and restriction rules. Label grants, muting, inheritance, sharing, and bypass permissions distinctly.

Distinguish a configured grant from access verified for a specific user or record. Inspect all in-scope grant paths before interpreting muting as an effective restriction. Use sharing diagnostics for record-level conclusions where available. See [Salesforce sharing architecture](https://architect.salesforce.com/docs/architect/fundamentals/guide/platform-sharing-architecture.html) and [permission group muting](https://help.salesforce.com/s/articleView?id=perm_set_groups_muting.htm&language=en_US&type=5).

## Render the browser map

Use the [map input format](input-format.md). After workspace onboarding installs Mermaid, Playwright and Chromium, run `node skills/salesforce-mapping/render.mjs <project>/map.json`. Open the printed HTML URL in the user's browser. The report works offline after rendering. The browser fits the entire selected diagram by default. Use the mouse wheel to zoom toward the pointer and drag to pan. Select **Fit diagram** to reset, or choose a detailed section when one is available. Select nodes or use the node picker to inspect details and connections. In another workspace, install `mermaid` and `playwright` with npm and run `npx playwright install chromium`.

To preview without Salesforce access, use `node skills/salesforce-mapping/render.mjs skills/salesforce-mapping/examples/<flow|object|permissions>.json` and open the printed URL.
