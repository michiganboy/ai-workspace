# Salesforce sandbox access

Use Salesforce's [External Client App setup guide](https://developer.salesforce.com/docs/platform/sfdx-dev/guide/sfdx-dev-auth-eca.html) and [official Salesforce Skills Library](https://github.com/forcedotcom/sf-skills).

## One-time setup for the user and the sandbox admin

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

## Discover and work in Salesforce

Handle Salesforce administrator and developer requests across the products and features available in the user's sandbox. Start from the desired outcome and use the official Salesforce Skills Library and documentation to identify the relevant capabilities, permissions, and supported interfaces. Check the workspace skills for reusable procedures.

- If planning depends on live org context, propose a read-only discovery scope for the user to approve. Identify what the inspection needs to establish, such as enabled features, existing configuration, metadata coverage, dependencies, or permission limits. Use those findings to draft the implementation plan and ask the user to approve it separately.
- Before approved org operations, verify the named target and compare the org ID with the approved plan. Use an explicit target for each operation and work from the active project directory when the tooling uses local project context.
- Choose the supported Salesforce CLI command, API, or Setup UI workflow based on the task and what the org supports. Where a tool or permission is unavailable, identify the specific dependency or step the user or their admin needs to perform.
- Review the discovered state before changing it, verify the resulting behavior against the approved acceptance criteria, and capture sanitized evidence in the project progress log.
