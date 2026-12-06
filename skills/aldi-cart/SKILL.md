---
name: aldi-cart
description: Turn an approved meal plan into a consolidated grocery list and add the approved products to the user's ALDI cart after they sign in and hand over the browser.
---

# ALDI cart

Use a local VS Code session. In AI Workspace, `/onboard` installs the [Playwright CLI](https://playwright.dev/docs/getting-started-cli) and browser. Run it from the workspace root with `npm run browser -- <arguments>`. When using this skill in another workspace, use its local Playwright CLI or install it with `npm install @playwright/cli` and `npx playwright-cli install-browser chromium`.

1. Read the selected menu and confirm servings, pantry items, dietary restrictions, and substitution preferences. Combine ingredient quantities only when the units are compatible. If no grocery budget was supplied, ask whether the user has one and whether it's a hard cap or a target. Clarify whether it covers the planned additions or the entire cart, including any known fees or taxes. Preview the resulting list and ask the user which items to add. Follow the workspace's plan approval workflow.
2. For a US store, start a dedicated visible session with `npm run browser -- -s=aldi open https://shop.aldi.us/ --headed --browser=chromium`. For another country, use its official ALDI storefront URL. Ask the user to sign in, handle any MFA or CAPTCHA, set their store or fulfillment location, and explicitly confirm you may take over that same window. Wait for confirmation before reading signed-in pages or interacting with the cart. Keep credentials and browser session data out of chat and project files.
3. Use `npm run browser -- -s=aldi snapshot` to identify the current controls. Search through the storefront UI and check the item name, size, price, and availability. Read the existing cart before adding items. Compare suitable products and pack sizes using the total cost for the quantity needed. Prefer a complete selection within budget and respect the user's substitution preferences. Check that any promotion applies and and ask about material substitutions or quantity differences. Leave unrelated cart contents intact.
4. Check the expected total before adding products and compare the actual cart subtotal as you go. If a price is unknown or the selection would exceed the budget, ask the user to approve a substitution, omit an item, or revise the budget before exceeding it.
5. Use the current snapshot references to add approved products and set quantities. Verify the cart after each change. If a change times out or the session closes, inspect the cart before retrying to avoid duplicates. If a challenge or sign-in screen appears, hand the session back to the user.
6. Review the final cart and report added items, quantities, any items skipped, and the subtotal compared with the budget. Call out any fees or taxes that remain unknown. Leave the browser open for the user's review. The user handles checkout and payment.

The plan, shopping list, and a summary without account details belong in the active project folder. Keep browser traces and session credentials out of the workspace.
