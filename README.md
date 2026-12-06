# AI Workspace

Plan, carry out, and resume Salesforce sandbox projects and weekly meal plans with GitHub Copilot in VS Code. Each project has its own folder with an approved plan, progress notes, and Salesforce files.

## 1. Open the workspace

Install [Git](https://git-scm.com/), [VS Code with GitHub Copilot](https://code.visualstudio.com/docs/copilot/setup), [Node.js 22.20 or later](https://nodejs.org/), and npm. For Salesforce projects, also install [Salesforce CLI](https://developer.salesforce.com/tools/salesforcecli) and OpenSSL. Sign in to GitHub Copilot in VS Code. In a terminal, confirm that `node --version`, `sf --version`, and `openssl version` work.

```sh
git clone https://github.com/michiganboy/ai-workspace.git
cd ai-workspace
```

In VS Code, choose **File → Open Folder** and open the cloned `ai-workspace` folder.

## 2. Run `/onboard` in Copilot Chat

1. Open a new Copilot Chat. If the session picker offers **Local**, select it to run workspace prompt files.
2. Type `/onboard` in the chat box and press Enter. If Copilot asks to run `node scripts/setup-salesforce.mjs`, approve that command to create your local settings and, when OpenSSL is installed, the Salesforce key pair.
3. Add your [preferred name](#set-your-name) to `.env`, then tell Copilot whether you'd like to start or continue a project.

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

## Plan meals, open your calendar, and shop at ALDI

Run these in Copilot Chat with the repo open. If your chat session doesn't show prompt commands, ask Copilot in plain language to follow the linked skill or prompt.

| Chat command | What it does |
| --- | --- |
| `/meal-plan` | Plans the requested week and, after approval, builds a browser calendar with a photo, ingredients, and cooking instructions for each meal. [Meal planning skill](skills/weekly-meals/SKILL.md) |
| `/open-calendar` | Opens the selected week's saved calendar in your browser. [Calendar prompt](.github/prompts/open-calendar.prompt.md) |
| `/shopping-list` | Turns the selected week’s ingredients into a printable grocery checklist grouped by store section. [Shopping list instructions](skills/weekly-meals/SKILL.md#in-store-shopping-list) |
| `/shop-aldi` | Reviews a combined shopping list with you and adds approved items to your ALDI cart after you sign in and hand over the browser. [ALDI shopping skill](skills/aldi-cart/SKILL.md) |

Both shopping commands ask about a grocery budget if you have one. Copilot compares available prices and pack sizes, then shows how the grocery total compares with your budget.

For ALDI shopping, install the [Playwright CLI](https://playwright.dev/docs/getting-started-cli) with `npm install -g @playwright/cli`. Copilot opens a visible browser. Sign in there, choose your store, and tell Copilot when it can take over. Review the finished cart and complete checkout yourself.

## Export a PDF

From the workspace terminal, run these once to install the PDF tool and its browser.

```sh
npm ci
npx playwright install chromium
```

Then ask Copilot **“Make a PDF of this week's menu”** or **“Export my project plan as a PDF.”** You can also run the command directly for a local Markdown or HTML document in a project folder.

```sh
npm run pdf -- projects/weekly-menu/calendar.html
npm run pdf -- projects/account-intake/PLAN.md
```

The PDF is saved next to its source. Keep document images in the same folder or a subfolder. For another document format, first use its native PDF export or save a Markdown or HTML version inside the project.

## Set your name

After onboarding creates your local `.env`, add or fill in the following line, using the name you go by.

```dotenv
WORKSPACE_USER_NAME="Carly"
```

Run `/onboard` again so Copilot reads the updated name. Salesforce sign-in is only needed for Salesforce work.

## Research a stock in the browser

Run **`/stock-analysis`** in Copilot Chat to open the stock finder. Search by a US-listed company name or exchange ticker and choose **Analyze stock**. The request opens in VS Code Chat for plan approval. Keep the browser open and the local server running. The report appears there when Copilot finishes writing it.

Use **View NVDA example** to see the ticker strip, price and volume charts, company research, and bull, base, and bear scenarios. The example uses December 4, 2026 closing data. New reports show timestamped quotes from the data sources Copilot checks for that request. [View the NVIDIA dashboard screenshot](skills/stock-analysis/examples/nvidia-dashboard.png)

You can also type `/stock-analysis NVDA` in chat or run `node skills/stock-analysis/gui.mjs` from the workspace terminal and open the URL it prints. Browser-to-chat handoff requires the [VS Code command-line launcher](https://code.visualstudio.com/docs/configure/command-line#_start-chat-from-the-command-line) and a signed-in Copilot session. [Stock analysis skill](skills/stock-analysis/SKILL.md)
