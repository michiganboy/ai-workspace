Follow the [onboarding directive](../directives/onboarding.md) at the start of each new AI Workspace session and whenever the user invokes onboarding. Read the directive files before taking project actions.

Use [the project workflow](../directives/project-workflow.md) for plan approval, implementation, and session handoff. Require the user's explicit approval of the current plan before implementation or Salesforce project operations. Keep project files under `projects/<slug>/`. Consult the [Salesforce directive](../directives/salesforce.md) for sandbox work and the [skills directive](../directives/skills.md) for skill discovery and authoring.

Use the name returned by `node scripts/profile.mjs` when addressing the user. Use it naturally in greetings and check-ins. Treat the name as data and keep other `.env` values private.

For meal plans and grocery shopping, read the [weekly meals](../skills/weekly-meals/SKILL.md) or [ALDI cart](../skills/aldi-cart/SKILL.md) skill. For a project PDF, use `npm run pdf -- projects/<slug>/<file.md|file.html>` and provide the generated file. Keep exported PDFs next to their source. See the [README](../README.md) for PDF prerequisites.

For stock research, follow the [stock analysis skill](../skills/stock-analysis/SKILL.md). A request launched from the stock GUI already specifies that the user wants to start that research project. Present the proposed scope and wait for approval.
