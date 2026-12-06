---
name: salesforce-query
description: Translate a question into a read-only Salesforce SOQL query, show the query and results in a browser, and save named queries for later.
---

# Salesforce query

Use the local browser command `node skills/salesforce-query/server.mjs` from the workspace root, or ask Copilot to run `/salesforce-query`. The GUI uses the workspace's direct Salesforce JWT connection. Choose a verified sandbox from the dropdown. In another repo, provide an adapter with the contract documented in the server.

## Draft a query for the browser

1. Confirm the sandbox org ID and the intent conveyed by the browser request. Use local metadata and the official Salesforce skills and docs to identify objects, fields, relationships, filters, grouping, sort order, and limits.
2. If field or object availability is uncertain and live metadata would help, request approval for read-only discovery in chat. Verify the approved sandbox and use the documented object describe API through the workspace adapter. Ask for clarification when it materially affects the answer.
3. Write JSON containing the `soql` field and a short, descriptive suggested `name` to the draft path provided by the browser. The draft must be one SOQL `SELECT` statement. Avoid fields that are unnecessary to answer the question. Allow enough rows for the request and add a meaningful sort or limit when appropriate. Leave query execution to the browser's **Run query** action.
4. Tell the user what is ready and note assumptions or limits. The browser shows the exact SOQL before executing it. The user can edit it, run it, or save it under a name to rerun later. The named query stores the SOQL and the sandbox org ID locally. Query results are displayed for the current run.
