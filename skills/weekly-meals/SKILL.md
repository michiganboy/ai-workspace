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

Run `node <path-to-this-skill>/calendar.mjs <path-to-menu.json>` with Node.js 22 or newer. Open the returned local URL in a browser to view the week. Open the HTML file directly from the project folder if the chat client cannot open local links. Regenerate the calendar after editing the menu.

For a PDF, run `npm run pdf -- projects/<slug>/calendar.html` if the workspace PDF command is available or open the calendar in a browser and choose **Print → Save as PDF**. Check that the output includes all planned meals, photos, ingredients, and instructions.

The adjacent `menu.json` is the source for grocery quantities. Keep its ingredient amounts and recipe servings up to date when the menu changes.
