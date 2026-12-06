---
name: weekly-meals
description: Build a dated weekly meal plan with recipe photos, ingredients, instructions, a browser calendar, and an optional printable PDF.
---

# Weekly meal planning

Confirm the week, which meals to cover, servings, dietary needs, budget, and any ingredients already on hand. Propose a menu before producing the recipes and images. Follow the host workspace's project approval workflow.

After approval, save the menu as `menu.json` in the active project folder. Use a Monday ISO date for `weekOf` and ISO dates within that week for the meals. Store a relevant photo for each meal in the adjacent `photos/` folder. Use user-provided images, generated food photography when available, or images with permission for reuse. Record credits or generated-image provenance in project notes. Verify each photo exists before calling the menu complete.

```json
{
  "weekOf": "2026-12-07",
  "meals": [{
    "date": "2026-12-07",
    "slot": "Dinner",
    "title": "Lemon chicken and broccoli for two",
    "photo": "photos/lemon-chicken.jpg",
    "ingredients": ["2 chicken breasts", "1 head broccoli", "1 lemon", "1 tbsp olive oil"],
    "instructions": ["Cut the broccoli into florets.", "Toss the chicken and broccoli with oil and lemon juice.", "Roast at 425°F until the chicken reaches 165°F and the broccoli is tender."]
  }]
}
```

Run `node <path-to-this-skill>/calendar.mjs <path-to-menu.json>` with Node.js 22 or newer. Open the returned local URL in a browser to view the week. Open the HTML file directly from the project folder if the chat client cannot open local links. Click a meal card to open its recipe. Regenerate the calendar after editing the menu.

For a PDF, run `npm run pdf -- projects/<slug>/calendar.html` if the workspace PDF command is available or open the calendar in a browser and choose **Print → Save as PDF**. Check that the output includes all planned meals, photos, ingredients, and instructions.

The adjacent `menu.json` is the source for grocery quantities. Keep its ingredient amounts and recipe servings up to date when the menu changes.

## In-store shopping list

Use the chosen week's `menu.json` and the recipe quantities already recorded there. Confirm any changes to servings or pantry items the user wants to skip. If the user hasn't already supplied a budget, ask whether they have one and whether it's a hard cap or a target. For a priced list, confirm the store or location if needed for current prices. Combine repeated ingredients when the units are compatible and preserve distinctions that matter, such as fresh versus dried. When units cannot be combined reliably, show the separate amounts on the same line.

When store prices are available, compare suitable products and pack sizes against the quantities needed. Use the price for the number of packs the user would buy, while respecting diet and substitution preferences. Prefer a complete list within budget, using economical options and avoiding unnecessary extras. If it doesn't fit, show the best available subtotal and ask about substitutions or menu changes. Mark unknown prices and distinguish the estimate from any tax or fees. Share the source and date for prices when available.

Organize the browser checklist by meal, with an empty checkbox beside every ingredient and the meal photo as a thumbnail. Preserve each meal's ingredient quantities. If ingredients appear in more than one meal, compare the combined amount when estimating prices and optionally mention shared purchases in the shopping notes.

Save any confirmed pantry exclusions or product choices in project-local `shopping.json` as `{"items":[["ingredient or selected product", "..."]],"budgetSummary":"..."}`. Include one item array per meal in the exact order of `menu.json`. Use an empty array if the user has everything for that meal. Run `node skills/weekly-meals/shopping-list.mjs <project>/menu.json <project>/shopping.json` and open the returned HTML. You can omit the shopping JSON for a full list using the recipe ingredients. Use the browser’s **Print / Save PDF** button or export the HTML using the workspace PDF command.

For a single recipe PDF, open the meal and choose **Print recipe**. For an agent-generated file, render `node skills/weekly-meals/calendar.mjs <project>/menu.json --recipe "<recipe title>" --date YYYY-MM-DD`, then export the resulting recipe HTML with the workspace PDF command.
