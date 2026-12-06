# Salesforce sandbox access

Use Salesforce's [External Client App setup guide](https://developer.salesforce.com/docs/platform/sfdx-dev/guide/sfdx-dev-auth-eca.html) and [official Salesforce Skills Library](https://github.com/forcedotcom/sf-skills).

## One-time setup for Carly and the sandbox admin

1. Install Salesforce CLI and OpenSSL. Run `/onboard` or `node scripts/setup-salesforce.mjs` from the workspace root. Setup creates `keys/salesforce.crt`, `keys/salesforce.key`, and a local `.env`. The certificate is valid for one year.
2. Give the sandbox admin only `keys/salesforce.crt`. Have the admin configure an External Client App with OAuth and JWT Bearer Flow enabled, upload this certificate, and pre-authorize the sandbox user. Confirm that user has API access and the permissions required by the project.
3. Fill in the local `.env` directly in VS Code.

   | Setting | Value |
   | --- | --- |
   | `SF_CLIENT_ID` | External Client App consumer key |
   | `SF_USERNAME` | Full sandbox username |
   | `SF_INSTANCE_URL` | Sandbox My Domain HTTPS origin, e.g. `https://example--dev.sandbox.my.salesforce.com` |
   | `SF_LOGIN_URL` | `https://test.salesforce.com` or the same sandbox My Domain origin |
   | `SF_ORG_ALIAS` | Local CLI alias to use in project plans |

4. Confirm in Copilot Chat that the app is ready and `.env` is filled in. Copilot runs `node scripts/login-salesforce.mjs` where the `sf` executable is available to Node. The script verifies API access with a read-only Organization query and reports the sandbox org ID. Salesforce CLI signs the assertion and uses the login URL for the exchange. Salesforce returns the instance URL for authenticated requests. Keep the configured instance URL as the expected sandbox reference and verify the org ID before project work.

On Windows, if Node cannot launch the Salesforce CLI shim, run this directly in PowerShell with your local values:

```powershell
sf org login jwt --client-id "<consumer-key>" --username "<sandbox-username>" --jwt-key-file "keys/salesforce.key" --instance-url "https://test.salesforce.com" --alias "<sandbox-alias>"
```

The root `.env` and everything under `keys/` are ignored by Git. Keep their contents out of chat and project records. Share the public certificate with the sandbox admin and keep the private key local.

## Working in the sandbox

Carly can request work across Salesforce. Use the examples below as starting points. For each request, identify the relevant Salesforce product, org features, and supported tools. Check the official skills and documentation for API or metadata coverage, version requirements, and permissions. Plan the work through the supported CLI, API, or Salesforce tool. When a step requires a Salesforce Setup UI action or a permission the user lacks, identify the specific step and who can perform it. Keep all project work within the verified sandbox and approved scope.

- Before approved project operations, confirm the target by querying `SELECT Id, IsSandbox FROM Organization` with `sf data query --target-org "<sandbox-alias>" --query "SELECT Id, IsSandbox FROM Organization"`. Require `IsSandbox = true` and an org ID matching the plan. If authentication fails or the target differs, pause and ask Carly to resolve it.
- Find and read the applicable Salesforce skill's `SKILL.md`, its referenced files, and relevant official API docs. Use Salesforce CLI where it supports the task. For direct calls, use the verified sandbox instance returned by authentication and a supported API version. Use REST API for data, Metadata API for supported configuration, Tooling API for debug logs and trace flags, and Pub/Sub API or the documented event monitoring surface for the relevant platform event.
- For Flow and page layout changes, inspect approved existing metadata and dependencies before editing. Track activation and layout assignments explicitly in the plan when needed. For OmniScripts and Data Mappers, confirm the OmniStudio runtime and supported metadata or tooling path in the org. Verify the mapping and the calling script together.
- For debug logs, scope the user and time window, and account for any trace flags that need setup or cleanup. For Platform Events, establish whether Carly needs event payloads, delivery or subscriber diagnostics, or debug logs from subscriber execution. Keep sanitized findings in the project folder.
