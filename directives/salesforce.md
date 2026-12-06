# Salesforce sandbox access

Use Salesforce's [External Client App setup guide](https://developer.salesforce.com/docs/platform/sfdx-dev/guide/sfdx-dev-auth-eca.html) and [official Salesforce Skills Library](https://github.com/forcedotcom/sf-skills).

## One-time setup for Carly and the sandbox admin

1. Install Salesforce CLI and obtain the intended sandbox's alias, org ID, and Salesforce username. Have the sandbox admin configure an External Client App with OAuth and JWT Bearer Flow enabled, upload the public certificate, and pre-authorize the sandbox user through an approved profile or permission set. Confirm that user has API access and the permissions required by the project.
2. Store the corresponding private key outside this workspace. Keep keys, tokens, assertions, and raw auth output out of chat and project records. The consumer key is the OAuth client ID.
3. From a local terminal, substitute the values below. Use `https://test.salesforce.com` for a sandbox or the sandbox-specific My Domain URL supplied by the admin. The CLI signs the JWT and exchanges it for an access token.

   ```sh
   sf org login jwt --client-id "<consumer-key>" --username "<sandbox-username>" --jwt-key-file "<absolute-private-key-path>" --instance-url "https://test.salesforce.com" --alias "<sandbox-alias>"
   ```

## Working in the sandbox

- Before approved project operations, confirm the target by querying `SELECT Id, IsSandbox FROM Organization` with `sf data query --target-org "<sandbox-alias>" --query "SELECT Id, IsSandbox FROM Organization"`. Require `IsSandbox = true` and an org ID matching the plan. If authentication fails or the target differs, pause and ask Carly to resolve it.
- Find and read the applicable Salesforce skill's `SKILL.md`, its referenced files, and relevant official API docs. Use Salesforce CLI where it supports the task. For direct calls, use the verified sandbox instance returned by authentication and a supported API version. Use REST API for data, Metadata API for supported configuration, Tooling API for debug logs and trace flags, and Pub/Sub API or the documented event monitoring surface for the relevant platform event.
- For Flow and page layout changes, inspect approved existing metadata and dependencies before editing. Track activation and layout assignments explicitly in the plan when needed. For OmniScripts and Data Mappers, confirm the OmniStudio runtime and supported metadata or tooling path in the org. Verify the mapping and the calling script together.
- For debug logs, scope the user and time window, and account for any trace flags that need setup or cleanup. For Platform Events, establish whether Carly needs event payloads, delivery or subscriber diagnostics, or debug logs from subscriber execution. Keep sanitized findings in the project folder.
