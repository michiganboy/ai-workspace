# AI Workspace

Plan, carry out, and resume Salesforce sandbox projects with GitHub Copilot in VS Code. Each project has its own folder with an approved plan, progress notes, and Salesforce files.

## 1. Open the workspace

Install [Git](https://git-scm.com/), [VS Code with GitHub Copilot](https://code.visualstudio.com/docs/copilot/setup), [Node.js 22.20 or later](https://nodejs.org/), [Salesforce CLI](https://developer.salesforce.com/tools/salesforcecli), and OpenSSL. Sign in to GitHub Copilot in VS Code. In a terminal, confirm that `node --version`, `sf --version`, and `openssl version` work.

```sh
git clone https://github.com/michiganboy/ai-workspace.git
cd ai-workspace
```

In VS Code, choose **File → Open Folder** and open the cloned `ai-workspace` folder.

## 2. Run `/onboard` in Copilot Chat

1. Open a new Copilot Chat. If the session picker offers **Local**, select it to run workspace prompt files.
2. Type `/onboard` in the chat box and press Enter. If Copilot asks to run `node scripts/setup-salesforce.mjs`, approve that command to generate the local Salesforce setup files.
3. Copilot will ask whether you'd like to start a new project or continue an existing one.

If `/onboard` doesn't appear, send **“Read `directives/onboarding.md` and follow it.”** You can also generate the setup files yourself from the VS Code terminal with `node scripts/setup-salesforce.mjs`. Running setup again preserves the existing files. [VS Code prompt file documentation](https://code.visualstudio.com/docs/agent-customization/prompt-files)

## 3. Connect your Salesforce sandbox

Ask your sandbox admin for the sandbox My Domain URL, org ID, and full sandbox username. Send the admin **`keys/salesforce.crt`** so they can upload it to an External Client App with OAuth JWT Bearer Flow enabled, pre-authorize your user, and give you the app’s consumer key. The certificate is valid for one year. [Salesforce External Client App setup](https://developer.salesforce.com/docs/platform/sfdx-dev/guide/sfdx-dev-auth-eca.html)

Open **`.env`** at the root of the workspace and fill in these values locally.

| Setting | What to enter |
| --- | --- |
| `SF_CLIENT_ID` | External Client App consumer key |
| `SF_USERNAME` | Your full sandbox username |
| `SF_INSTANCE_URL` | Sandbox My Domain origin, such as `https://example--dev.sandbox.my.salesforce.com` |
| `SF_LOGIN_URL` | `https://test.salesforce.com`, or the same sandbox My Domain origin if your admin specifies it |
| `SF_ORG_ALIAS` | Local Salesforce CLI alias. Keep `ai-workspace-sandbox` or choose your own. |

Keep `.env` and `keys/salesforce.key` on your machine and out of chat. Git ignores both. When setup is ready, tell Copilot **“The External Client App is ready and I’ve filled in .env. Verify my sandbox connection.”**

Copilot exchanges the signed JWT through Salesforce CLI and runs a read-only API query. It reports the sandbox org ID so you can compare it with the one your admin supplied. You can also run the same check from the workspace terminal with `node scripts/login-salesforce.mjs`. See the [Salesforce setup directive](directives/salesforce.md) if Node cannot launch `sf` on Windows.

## 4. Start a project or pick up where you left off

- **Start a project.** Ask for the Salesforce outcome you need. Copilot looks up the official skills and supported tools for Salesforce admin and developer work. If it needs to inspect the org to plan the work, it asks you to approve a read-only discovery plan first. For example, say “Start a project to build a record-triggered Flow for new Accounts in my sandbox.” Give Copilot your sandbox alias and org ID. It creates a project folder and drafts a plan with scope and verification steps.
- **Approve the plan.** Review the proposed changes and explicitly approve the revision when it’s ready, for example “I approve revision 1 for ai-workspace-sandbox.” Copilot’s workspace instructions tell it to wait for approval before implementation or project operations in Salesforce.
- **Resume later.** Run `/onboard` in a fresh chat and select the existing project. Copilot reads the plan and progress notes, summarizes where it left off, and asks you to confirm before resuming.

| Location | What you’ll find |
| --- | --- |
| `projects/<name>/PLAN.md` | Scope, approval, implementation steps, and verification |
| `projects/<name>/PROGRESS.md` | Checkpoints, blockers, and the next action |
| `projects/<name>/` | Salesforce metadata and other project files |
| `skills/<name>/` | Reusable workflows you’ve approved, each packaged in its own folder |
| `directives/` | The instructions Copilot follows for onboarding, Salesforce work, and project handoff |
