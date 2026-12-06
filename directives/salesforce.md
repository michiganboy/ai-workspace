# Salesforce sandbox access

Use Salesforce's [External Client App JWT setup guide](https://help.salesforce.com/s/articleView?id=sf.meta_configure_oauth_jwt_flow_external_client_apps.htm&language=en_US&type=5) and [official Salesforce Skills Library](https://github.com/forcedotcom/sf-skills).

## One-time setup for the user and the sandbox admin

1. Run `/onboard` or `npm run setup` from the workspace root. Setup creates `keys/salesforce.crt`, `keys/salesforce.key`, and a local `.env`. The certificate is valid for one year.
2. Give the sandbox admin only `keys/salesforce.crt`. Have the admin configure an External Client App with OAuth and JWT Bearer Flow enabled, upload this certificate, and pre-authorize the sandbox user. Confirm that user has API access and the permissions required by the project.
3. Fill in the local `.env` directly in VS Code.

   | Setting | Value |
   | --- | --- |
   | `SF_CLIENT_ID` | External Client App consumer key |
   | `SF_USERNAME` | Full sandbox username |
   | `SF_INSTANCE_URL` | Sandbox My Domain HTTPS origin, e.g. `https://example--dev.sandbox.my.salesforce.com` |
   | `SF_LOGIN_URL` | `https://test.salesforce.com` or the same sandbox My Domain origin |

4. Confirm in Copilot Chat that the app is ready and `.env` is filled in. Copilot runs `npm run salesforce:login` to sign the JWT locally, exchange it at the configured Salesforce login URL, and query the configured sandbox directly. The script reads the org ID and display name from Salesforce, checks that the org is a sandbox, and saves verified entries in the local catalog for the browser views and project tools.

The root `.env` and everything under `keys/` are ignored by Git. Keep their contents out of chat and project records. Share the public certificate with the sandbox admin and keep the private key local.

## Multiple sandboxes

Use the root `.env` for the primary sandbox. For each additional authorized sandbox, create a local file named `.env.sandbox.<label>` with the same four Salesforce settings. Use its My Domain, username, External Client App consumer key, and login URL. The same public certificate can be registered in each approved External Client App whose corresponding private key this workspace uses. Git ignores the profiles and the generated catalog.

After the user confirms the apps and profiles are ready, run Salesforce verification in `/onboard`. It checks all configured profiles and lists only successfully verified sandboxes. The browser automatically selects a verified sandbox when only one is available.

## Discover and work in Salesforce

Handle Salesforce administrator and developer requests across the products and features available in the user's sandbox. Start from the desired outcome and use the official Salesforce Skills Library and documentation to identify the relevant capabilities, permissions, and supported interfaces. Check the workspace skills for reusable procedures.

- If planning depends on live org context, propose a read-only discovery scope for the user to approve. Identify what the inspection needs to establish, such as enabled features, existing configuration, metadata coverage, dependencies, or permission limits. Use those findings to draft the implementation plan and ask the user to approve it separately.
- Use the sandbox org ID in the approved plan. The workspace HTTP helper verifies the sandbox and checks that org ID before each project request. The token stays in memory.
- Use the official skill and documentation to choose the supported API and version, including REST, Tooling, Composite, or other product interfaces. For Salesforce HTTPS endpoints that accept bearer authorization, use `npm run salesforce:api -- <METHOD> </services/...> --org-id <approved-org-id>`. Add `--body-file <project-path>` for a request payload, `--content-type <type>` when required, and `--output <project-path>` for a response that belongs in a project artifact.
- For interfaces with a different transport or authorization format, use their official client or a project-local adapter. For work exposed only in Salesforce Setup, identify the specific UI step and any permissions it requires. Select tools based on the org’s supported interfaces and the approved work.
- Review the discovered state before changing it, verify the resulting behavior against the approved acceptance criteria, and capture sanitized evidence in the project progress log.
