# Project workflow

## Start or resume

- For a new project, agree on its outcome and slug with the user, then run `node scripts/projects.mjs new <slug>`. Creating the planning files and reading local context are planning steps.
- For an existing project, read its `PLAN.md` and `PROGRESS.md`. Summarize the approved scope, last verified checkpoint, and next step. Wait for the user to confirm they want to resume. A recorded approval carries forward for the same plan revision and scope.
- Keep Salesforce DX configuration, manifests, source, scripts, notes, test artifacts, and sanitized evidence under `projects/<slug>/`. Run project-scoped Salesforce commands from that directory. Keep raw logs, if needed, in the ignored project-local `logs/` folder and follow company data handling rules.

## Plan and get approval

1. Clarify the goal, and acceptance criteria. For Salesforce projects, identify the target sandbox, relevant official Salesforce skills and known metadata or org dependencies. For other projects, identify the applicable workspace skills and dependencies. Use local reference material and documentation during planning. When live org context is needed to plan, present a read-only discovery plan and wait for the user to approve it before inspection. Record the discovery approval and findings in the project folder. Present a separate implementation plan for approval before making changes.
2. Write the draft in `PLAN.md` with numbered steps, expected reads and writes, verification, and applicable rollback or cleanup. Call out deployment, activation, trace flags, event operations, and changes to Salesforce data when in scope.
3. Present the plan and ask the user to approve its revision explicitly. Wait. Record their approval with the revision, date, and approved sandbox if applicable in `PLAN.md`. For a material scope, target, or remote-effect change, increment the revision and return it to draft for approval before continuing with the revised work.

## Execute and checkpoint

1. For Salesforce projects, confirm the sandbox identity using the approved sandbox origin and org ID before project operations. Use the approved org ID on each workspace Salesforce API request. Follow the approved plan and review the current state before retrying a change that may already have succeeded.
2. After each meaningful step and before pausing, update `PROGRESS.md` with completed steps, verification evidence or job IDs, blockers, and the next concrete action. Keep progress linked to the plan revision. Record pending or partial operations so a later session can reconcile them.
3. Mark the project complete when the acceptance criteria are verified. Record any reusable skill candidates in `PROGRESS.md` and ask the user to approve promotion to `skills/`.
