---
name: aldi-cart
description: Turn an approved meal plan into a consolidated grocery list and add the approved products to the user's ALDI cart after they sign in and hand over the browser.
---

# ALDI cart

Use a local VS Code session and the official [Playwright CLI](https://playwright.dev/docs/getting-started-cli). Node.js and npm are prerequisites. Install with `npm install -g @playwright/cli` or invoke it through `npx @playwright/cli`. Run `playwright-cli --help` to check available commands.

1. Read the selected menu and confirm servings, pantry items, dietary restrictions, and substitution preferences. Combine ingredient quantities only when the units are compatible. Preview the resulting list and ask the user which items to add. Follow the workspace's plan approval workflow.
2. For a US store, start a dedicated visible session with `playwright-cli -s=aldi open https://shop.aldi.us/ --headed`. For another country, use its official ALDI storefront URL. Ask the user to sign in, handle any MFA or CAPTCHA, set their store or fulfillment location, and explicitly confirm you may take over that same window. Wait for confirmation before reading signed-in pages or interacting with the cart. Keep credentials and browser session data out of chat and project files.
3. Use `playwright-cli -s=aldi snapshot` to identify the current controls. Search through the storefront UI and check the item name, size, price, and availability. Read the existing cart before adding items. Determine the pack count needed, respect the user's substitution preferences, and ask about material substitutions or quantity differences. Leave unrelated cart contents intact.
4. Use the current snapshot references to add approved products and set quantities. Verify the cart after each change. If a change times out or the session closes, inspect the cart before retrying to avoid duplicates. If a challenge or sign-in screen appears, hand the session back to the user.
5. Review the final cart and report added items, quantities, and any items skipped. Leave the browser open for the user's review. The user handles checkout and payment.

The plan, shopping list, and a summary without account details belong in the active project folder. Keep browser traces and session credentials out of the workspace.
