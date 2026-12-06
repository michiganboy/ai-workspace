# Map input

Create a JSON file using these fields:

| Field | Shape |
| --- | --- |
| `kind` | `flow`, `object`, or `permissions` |
| `title`, `subtitle`, `summary` | Text. Include sandbox and version or scope when relevant. |
| `nodes` | Array of `{ id, label, type, details }`. Use unique IDs, short labels, and an array of text details. Supported types are `start`, `decision`, `action`, `fault`, `object`, `group`, `permission`, and `record`. |
| `edges` | Array of `{ from, to, label }` using node IDs, with an optional short label. |
| `sections` | Optional array of `{ title, nodes, edges }` for detailed views. The top-level nodes and edges form the overview. |
| `coverage` | Text array describing scope, missing surfaces or permission limits. |
| `sources` | Array of `{ label, url }` with direct HTTPS sources. |

Each diagram supports up to 75 nodes or 150 edges. Group related components or include narrower sections if an inventory is larger. Use meaningful labels even when an edge's reason appears in a node detail.
