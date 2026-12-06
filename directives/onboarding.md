# Onboard into AI Workspace

1. Read [the project workflow](project-workflow.md), [Salesforce setup](salesforce.md), and [skill guidance](skills.md).
2. Run `node scripts/setup-salesforce.mjs` from the workspace root to prepare the local certificate, private key, and `.env`. Existing files are preserved. Report any setup error briefly. Keep the private key and `.env` values out of chat and tool output.
3. List local projects with `node scripts/projects.mjs list` from the workspace root. Read existing progress summaries if needed to identify active projects. Keep onboarding local. Explain how Carly can authenticate if setup is needed and leave authentication and project operations for the applicable later step.
4. Briefly summarize how plan approval and handoff work. Always end the onboarding turn with “Carly, would you like to start a new project or continue an existing one?” List existing projects when available. Wait for her choice.
