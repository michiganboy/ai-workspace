# AI Workspace

A Node.js starter workspace for Carly to plan, carry out, and resume Salesforce sandbox projects with GitHub Copilot in VS Code.

## Get started

1. Install Node.js 22.20 or later and open this folder in VS Code with GitHub Copilot. The project helper uses Node.js built-ins.
2. Start a new Copilot chat and run `/onboard`. You can also say “Onboard me into AI Workspace.” Copilot will ask whether you'd like to start or continue a project.
3. For Salesforce work, follow the [sandbox authentication guide](directives/salesforce.md) to configure the External Client App and sign in with Salesforce CLI.
4. Review the plan and explicitly approve its revision when ready. To resume later, run `/onboard` in a fresh chat and select the same project.

## Workspace layout

| Location | Contents |
| --- | --- |
| `directives/` | Onboarding, Salesforce setup, project workflow, and skill authoring |
| `projects/<slug>/` | Plan, approval record, progress, and project artifacts |
| `skills/<slug>/` | Portable skills, each with a `SKILL.md` and any supporting files |
| `.github/` | Copilot repository instructions and onboarding prompt |

You can also manage planning folders from a terminal:

```sh
node scripts/projects.mjs list
node scripts/projects.mjs new account-intake-flow
```

Creating a folder prepares draft planning records. The approval gate is an instruction Copilot follows in chat. Salesforce permissions and VS Code tool approvals govern actual tool access.
