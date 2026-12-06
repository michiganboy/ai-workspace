---
description: Open a planned week's meal calendar in the default browser.
---

If the user asks for the example, run `node skills/weekly-meals/calendar.mjs skills/weekly-meals/examples/menu.json` and open the resulting HTML. Otherwise, find the requested week's `calendar.html` in the active meal project or under `projects/`. If several calendars match and there is no active project, ask which week to open. If there is a `menu.json` but the calendar has yet to be built, follow the [weekly meals skill](../../skills/weekly-meals/SKILL.md) to render it within the approved scope. Open the local HTML file with the default browser using an available browser tool or the operating system's opener (`xdg-open` on Linux, `open` on macOS, or PowerShell `Start-Process` on Windows). If no local browser can be launched, return the absolute path for the user to open.
