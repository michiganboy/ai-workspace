# Dashboard input

Create a JSON object with these fields. Use the same currency for the chart series and the first quote.

| Field | Shape |
| --- | --- |
| `symbol`, `company`, `horizon`, `summary` | Text |
| `quotes` | Array of `{ symbol, price, currency, changePercent, asOf, session, url }`. Put the subject first. Use ISO timestamps with zone offsets and identify the session or data delay. |
| `history` | Array of `{ date, close, volume }` in ascending ISO date order. Use daily sessions from a single source and positive close values. |
| `historyLabel`, `historyUrl` | Price basis and direct data source URL |
| `metrics` | Array of `{ label, value, detail }` for key findings, with units and date windows |
| `sections` | Array of `{ title, paragraphs }`. Each paragraph is text and may reference named sources listed below. |
| `scenarios` | Array of `{ name, thesis, trigger }` for conditional outcomes and what would change the view |
| `sources` | Array of `{ label, url }` with direct source URLs |

Use `history: []` if verified history is unavailable. The chart area then explains the missing data. Quote and source links use HTTPS.
