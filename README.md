# AI Workspace

Plan, carry out, and resume Salesforce sandbox projects and weekly meal plans with GitHub Copilot in VS Code. Each project has its own folder with an approved plan, progress notes, and its own project files.

## On this page

- [Open the workspace](#1-open-the-workspace)
- [Run onboarding](#2-run-onboard-in-copilot-chat)
- [Connect your Salesforce sandbox](#3-connect-your-salesforce-sandbox)
- [Start or resume a project](#4-start-a-project-or-pick-up-where-you-left-off)
- [Query Salesforce and save queries](#query-salesforce-and-save-queries)
- [Map flows, objects, and permissions](#map-flows-objects-and-permissions)
- [Search Salesforce logs](#search-salesforce-logs)
- [Plan meals and shop at ALDI](#plan-meals-open-your-calendar-and-shop-at-aldi)
- [Weekly calendar and recipe screenshots](#weekly-calendar-example)
- [Shopping list screenshot](#shopping-list-example)
- [Export a PDF](#export-a-pdf)
- [Set your name](#set-your-name)
- [Research a stock](#research-a-stock-in-the-browser)
- [Packages and skills](#packages-and-skills)

## 1. Open the workspace

Install [Git](https://git-scm.com/), [VS Code with GitHub Copilot](https://code.visualstudio.com/docs/copilot/setup), [Node.js 22.20 or later](https://nodejs.org/), and npm. Sign in to GitHub Copilot in VS Code. In a terminal, confirm that `node --version` and `npm --version` work.

```sh
git clone https://github.com/michiganboy/ai-workspace.git
cd ai-workspace
```

In VS Code, choose **File → Open Folder** and open the cloned `ai-workspace` folder.

## 2. Run `/onboard` in Copilot Chat

1. Open a new Copilot Chat. If the session picker offers **Local**, select it to run workspace prompt files.
2. Type `/onboard` in the chat box and press Enter. Copilot runs `npm run setup` for you. Approve it if VS Code asks. Setup uses bundled defaults and installs the PDF and diagram dependencies, Playwright CLI, and Chromium, then creates your local settings and Salesforce key pair. The first run needs internet access.
3. Add your [preferred name](#set-your-name) to `.env`. Copilot greets you by name and local time, then asks whether to start a project or continue one. Choose an existing project from the pick list or numbered choices in chat.

If `/onboard` doesn't appear, send **“Read `directives/onboarding.md` and follow it.”** You can also run `npm run setup` yourself in the VS Code terminal. Running setup again preserves the existing files. [VS Code prompt file documentation](https://code.visualstudio.com/docs/agent-customization/prompt-files)

## 3. Connect your Salesforce sandbox

Ask your sandbox admin for the sandbox My Domain URL and full sandbox username. Send the admin **`keys/salesforce.crt`** so they can upload it to an External Client App with OAuth JWT Bearer Flow enabled, pre-authorize your user, and give you the app’s consumer key. The certificate is valid for one year. [Salesforce External Client App setup](https://help.salesforce.com/s/articleView?id=sf.meta_configure_oauth_jwt_flow_external_client_apps.htm&language=en_US&type=5)

Open **`.env`** at the root of the workspace and fill in these values locally.

| Setting | What to enter |
| --- | --- |
| `SF_CLIENT_ID` | External Client App consumer key |
| `SF_USERNAME` | Your full sandbox username |
| `SF_INSTANCE_URL` | Sandbox My Domain origin, such as `https://example--dev.sandbox.my.salesforce.com` |
| `SF_LOGIN_URL` | `https://test.salesforce.com`, or the same sandbox My Domain origin if your admin specifies it |

Keep `.env` and `keys/salesforce.key` on your machine and out of chat. Git ignores both. When setup is ready, tell Copilot **“The External Client App is ready and I’ve filled in .env. Verify my sandbox connection.”**

Copilot exchanges the signed JWT directly with Salesforce and runs a read-only API query. It finds the org ID automatically and adds the verified sandbox to the dropdown in each Salesforce browser view. You can also run the same check from the workspace terminal with `npm run salesforce:login`.

For multiple sandboxes, add one local `.env.sandbox.<label>` profile per additional sandbox with the same four settings. Once each External Client App is authorized, run `/onboard` to verify all profiles. If only one sandbox verifies successfully, the browser selects it automatically.

## 4. Start a project or pick up where you left off

- **Start a project.** Ask for the Salesforce outcome you need. Copilot looks up the official skills and supported tools for Salesforce admin and developer work. If it needs to inspect the org to plan the work, it asks you to approve a read-only discovery plan first. For example, say “Start a project to build a record-triggered Flow for new Accounts in my sandbox.” Choose a verified sandbox if you have more than one. It creates a project folder and drafts a plan with scope and verification steps.
- **Approve the plan.** Review the proposed changes and explicitly approve the revision when it’s ready, for example “I approve revision 1 for the verified sandbox.” Copilot’s workspace instructions tell it to wait for approval before implementation or project operations in Salesforce.
- **Resume later.** Run `/onboard` in a fresh chat and select the existing project. Copilot reads the plan and progress notes, summarizes where it left off, and asks you to confirm before resuming.

| Location | What you’ll find |
| --- | --- |
| `projects/<name>/PLAN.md` | Scope, approval, implementation steps, and verification |
| `projects/<name>/PROGRESS.md` | Checkpoints, blockers, and the next action |
| `projects/<name>/` | Salesforce metadata and other project files |
| `skills/<name>/` | Reusable workflows you’ve approved, each packaged in its own folder |
| `directives/` | The instructions Copilot follows for onboarding, Salesforce work, and project handoff |

## Query Salesforce and save queries

Run **`/salesforce-query`** in Copilot Chat to open the local query view. Open **Salesforce sandbox (Org ID)** to pick a verified sandbox by name and ID. Then describe what you’d like to see. **Draft with Copilot** opens the request in VS Code. When the draft is ready, review the SOQL in the browser and select **Run query** to load the results table.

Copilot suggests an editable name for each draft. Select **Copy query** to copy the SOQL, or use the suggested name and select **Save query** to keep the SOQL and sandbox ID locally. Later, choose it from **Saved queries** and run it again for fresh results. Each run displays up to 500 rows. Saving a query stores its definition and leaves the returned rows in the current browser session.

![Salesforce query view with the Org ID dropdown expanded over sample SOQL and fictional results](skills/salesforce-query/examples/query-preview.png)

## Map flows, objects, and permissions

| Copilot Chat command | What the browser map shows |
| --- | --- |
| `/map-flow` | A selected Flow version with steps, decision outcomes, and fault paths from the retrieved metadata. |
| `/map-object` | The object and related fields, relationships, page layouts, Lightning pages, list views, triggers, automation, and access controls. |
| `/map-permissions` | Permission assignments and groups, their object and field grants, and separate record-sharing paths. |

Give Copilot a Flow or object API name, or a user, group, permission set, or other access scope. Approve the read-only discovery plan in chat. Copilot opens the resulting Mermaid map in the browser. Each diagram fits both the width and height of its browser panel by default. Click a node to inspect it. Use the mouse wheel to zoom toward the pointer and drag the diagram to pan. The zoom buttons also work. Select **Fit diagram** to reset. Large Flows can include an overview and detailed views in the **Diagram section** dropdown. Each map records the scope and anything discovery could not verify.

**Flow overview**

![A Salesforce Flow diagram with decision branches and fault paths](skills/salesforce-mapping/examples/flow-preview.png)

**Queue assignment and fault paths**

![A detailed view of the queue assignment and fault branches](skills/salesforce-mapping/examples/flow-detail-preview.png)

<details>
<summary>View sample object map</summary>

![A Salesforce object map linking Case to fields, layouts, automation, and permissions](skills/salesforce-mapping/examples/object-preview.png)

</details>

<details>
<summary>View sample permissions map</summary>

![A Salesforce permissions map showing assignments, grants, and record sharing](skills/salesforce-mapping/examples/permissions-preview.png)

</details>

## Search Salesforce logs

Run **`/salesforce-logs`** to open the browser log explorer. Use **Salesforce sandbox (Org ID)** to choose a verified sandbox, then choose sources and a time window, and search for a term, request ID, or errors. The view can read Apex debug logs, Event Monitoring files, Async Apex jobs, Setup Audit Trail, and login history when the org exposes them. Flow and Platform Event subscriber traces can appear in Apex debug logs.

Choose **Investigate** beside a match to send the selected excerpt to Copilot. Review any follow-up discovery in chat. The browser displays the cause, evidence, and next steps when Copilot finishes. Search coverage shows skipped or unavailable sources and sampling limits.

![Salesforce log explorer with the Org ID dropdown expanded above fictional log results](skills/salesforce-logs/examples/logs-preview.png)

## Plan meals, open your calendar, and shop at ALDI

Run these in Copilot Chat with the repo open. If your chat session doesn't show prompt commands, ask Copilot in plain language to follow the linked skill or prompt.

| Chat command | What it does |
| --- | --- |
| `/meal-plan` | Plans the requested week and, after approval, builds a browser calendar with a photo, ingredients, and cooking instructions for each meal. [Meal planning skill](skills/weekly-meals/SKILL.md) |
| `/open-calendar` | Opens the selected week's saved calendar in your browser. [Calendar prompt](.github/prompts/open-calendar.prompt.md) |
| `/shopping-list` | Turns the selected week’s ingredients into a printable grocery checklist grouped by meal with thumbnails and ingredient checkboxes. [Shopping list instructions](skills/weekly-meals/SKILL.md#in-store-shopping-list) |
| `/shop-aldi` | Reviews a combined shopping list with you and adds approved items to your ALDI cart after you sign in and hand over the browser. [ALDI shopping skill](skills/aldi-cart/SKILL.md) |

Both shopping commands ask about a grocery budget if you have one. Copilot compares available prices and pack sizes, then shows how the grocery total compares with your budget.

For ALDI shopping, Copilot uses the local Playwright CLI to open a visible browser. Sign in there, choose your store, and tell Copilot when it can take over. Review the finished cart and complete checkout yourself.

### Weekly calendar example

Click any meal card to open its photo, ingredients, and cooking instructions.

![Weekly meal calendar with seven dinner cards](skills/weekly-meals/examples/calendar-preview.png)

![Lemon chicken recipe open over the weekly calendar](skills/weekly-meals/examples/recipe-preview.png)

To open the interactive sample, run `/open-calendar example` in Copilot Chat.

### Shopping list example

Use `/shopping-list example` to open the sample checklist. The list starts with empty ingredient checkboxes beside each meal and its photo.

![Shopping checklist grouped into meals with photo thumbnails and empty ingredient checkboxes](skills/weekly-meals/examples/shopping-list-preview.png)

## Export a PDF

Each browser view has a **Theme** selector and a print control. Choose **Save as PDF** in the browser’s print dialog. Open a recipe and choose **Print recipe** for that recipe alone. The query view includes the SOQL and displayed result rows, the log view includes the matches and any investigation, and Salesforce maps include the overview and available detail sections.

Once onboarding finishes, ask Copilot **“Make a PDF of this week's menu”** or **“Export my project plan as a PDF.”** You can also run the command directly for a local Markdown or HTML document in a project folder.

```sh
npm run pdf -- projects/weekly-menu/calendar.html
npm run pdf -- projects/weekly-menu/shopping-list.html
npm run pdf -- projects/account-intake/PLAN.md
```

The PDF is saved next to its source. Keep document images in the same folder or a subfolder. For another document format, first use its native PDF export or save a Markdown or HTML version inside the project.

## Set your name

After onboarding creates your local `.env`, add or fill in the following line, using the name you go by.

```dotenv
WORKSPACE_USER_NAME="Carly"
```

Run `/onboard` again so Copilot reads the updated name and greets you based on your local time. Salesforce sign-in is only needed for Salesforce work.

## Research a stock in the browser

Run **`/stock-analysis`** in Copilot Chat to open the stock finder. Search by a US-listed company name or exchange ticker and choose **Analyze stock**. The request opens in VS Code Chat for plan approval. Keep the browser open and the local server running. The report appears there when Copilot finishes writing it.

Use **View NVDA example** to see the ticker strip, price and volume charts, company research, and bull, base, and bear scenarios. The scrolling ticker shows December 4, 2026 closing data in the example. New reports show timestamped quotes from the data sources Copilot checks for that request.

![NVIDIA stock research dashboard with ticker, price, and volume charts](skills/stock-analysis/examples/nvidia-dashboard.png)

You can also type `/stock-analysis NVDA` in chat or run `node skills/stock-analysis/gui.mjs` from the workspace terminal and open the URL it prints. Browser-to-chat handoff requires the [VS Code command-line launcher](https://code.visualstudio.com/docs/configure/command-line#_start-chat-from-the-command-line) and a signed-in Copilot session. [Stock analysis skill](skills/stock-analysis/SKILL.md)

## Packages and skills

`/onboard` installs the dependencies from [package.json](package.json) and downloads Chromium.

| Package | Used for |
| --- | --- |
| `@playwright/cli` | Visible, interactive browser sessions for ALDI cart assistance |
| `playwright` | Browser rendering for PDF exports and Salesforce diagrams |
| `markdown-it` | Rendering Markdown project documents for PDF |
| `mermaid` | Flow, object, and permissions diagrams |
| `selfsigned` | Generating the local Salesforce JWT certificate and private key |

| Skill | Chat command or trigger |
| --- | --- |
| [Weekly meals](skills/weekly-meals/SKILL.md) | `/meal-plan`, `/open-calendar`, and `/shopping-list` |
| [ALDI cart](skills/aldi-cart/SKILL.md) | `/shop-aldi` |
| [Stock analysis](skills/stock-analysis/SKILL.md) | `/stock-analysis` |
| [Salesforce query](skills/salesforce-query/SKILL.md) | `/salesforce-query` |
| [Salesforce logs](skills/salesforce-logs/SKILL.md) | `/salesforce-logs` |
| [Salesforce mapping](skills/salesforce-mapping/SKILL.md) | `/map-flow`, `/map-object`, and `/map-permissions` |
| [Project handoff](skills/write-handoff/SKILL.md) | Ask Copilot to save a checkpoint or prepare a handoff |
