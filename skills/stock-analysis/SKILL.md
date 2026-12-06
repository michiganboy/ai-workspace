---
name: stock-analysis
description: Research an equity using market data, filings, valuation, technicals, catalysts, and scenario analysis, then build a browser dashboard with a ticker strip and charts.
---

# Stock analysis

Confirm the symbol and exchange, the trading or investing horizon, and any benchmark preference. Propose the scope under the host workspace's approval process. Match the analysis to the requested horizon.

1. Get timestamped quotes and historical price and volume from an available market-data source. Check same-session comparisons, market hours, currency, and treatment of splits and dividends. Cite the source and date. Use comparable sessions for peer results. Mark missing, delayed, or conflicting data and explain which data governs the analysis. The browser shows a snapshot and updates when a fresh report is rendered.
2. Evaluate the trend, recent returns versus a sector and broad benchmark, range, unusual volume, volatility, liquidity, and price levels. Use enough observations for each indicator. Explain levels and windows in terms of the input series and avoid inferring trade direction from volume alone.
3. Review recent filings, earnings, guidance and relevant events. For US issuers, start with [SEC EDGAR](https://www.sec.gov/search-filings) and company investor relations. Evaluate revenue and margins, cash flow, balance sheet, valuation relative to peers or history, and what might already be reflected in the price. State fiscal periods, currencies, and metric definitions. Use sector-appropriate measures.
4. Give bull, base, and bear scenarios with the horizon, assumptions, catalysts, invalidation signals, and risks such as gaps or poor liquidity. Distinguish sourced facts and calculations from judgments and conditional scenarios. Keep the workflow focused on research.
5. Save an `analysis.json` in the active project. Use the [input format](input-format.md). Run `node <path-to-skill>/dashboard.mjs <path-to-analysis.json>` with Node.js 22 or later. Verify the prices, charts, timestamps, and source links, then open the resulting `stock-report.html` in the user's browser or provide the local path if the browser is unavailable.

## Browser search

Run `node <path-to-skill>/gui.mjs <workspace-root>`, then open the local URL printed in the terminal. Search for a US-listed company by name or ticker. The lookup uses the Nasdaq Trader symbol directories and falls back to manual ticker entry if lookup is unavailable. Select **Analyze stock** to open the research request in VS Code. Approve the plan there. Keep the local server running while the agent prepares the report. The browser switches to the new report when the agent saves it.

The GUI requires VS Code with GitHub Copilot signed in and the `code chat` terminal command available. Use the NVIDIA example button to preview the dashboard without starting a research request. [VS Code CLI](https://code.visualstudio.com/docs/configure/command-line#_start-chat-from-the-command-line)
