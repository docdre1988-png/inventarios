---
name: vestia-qa-demo
description: Use when testing, debugging, or preparing VESTIA for a client demo, especially inventory, date availability, rental, return, and localStorage.
---

# VESTIA QA and demo readiness

Do not rely only on compilation. Run the app and exercise workflows in the browser. Fix console errors, broken navigation, overflow, and nonfunctional buttons.

## Acceptance scenarios
1. Create a model with multiple sizes and several physical units.
2. Verify unique codes.
3. Search by model name and unit code.
4. Filter by category, size, and operational state.
5. Create confirmed reservation and verify it blocks the correct date range.
6. Attempt overlapping reservation and verify rejection with explanation.
7. Convert reservation to rental without duplicate blocking.
8. Record handover and verify unit becomes rented.
9. Return one unit to laundry and another in good condition; verify different paths.
10. Complete laundry and verify eligibility follows availability rules.
11. Record repair and completion.
12. Reload and verify localStorage persistence.
13. Reset demo data and verify seed records return.
14. Test desktop and mobile layouts.

## Edge cases
Invalid date order, overlapping periods, adjacent intervals, cancelled reservation, late return, preparation buffer, multiple units of same size, partial return.

## Demo story
Customer asks for a costume and size; staff searches; sees units and availability; reserves/rents; records return; sends to laundry/repair; sees next eligible availability.

Be honest: demo data is fictitious and localStorage is browser-local. Do not describe it as production multi-user software or claim data is shared between devices.
