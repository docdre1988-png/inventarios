---
name: vestia-react-architecture
description: Use when implementing VESTIA in React and Vite, organizing components, state, forms, routing, localStorage persistence, or preparing Supabase integration.
---

# VESTIA React implementation

1. Inspect package.json, source structure, routes, styles, and existing behavior before editing. Reuse working code.
2. Separate pages, reusable components, domain logic, and data access.
3. Keep business rules out of presentational components.
4. Put data access behind repositories/services. Prototype repository uses localStorage; production can later use Supabase.
5. Use stable IDs, never array indexes, for entity references or React keys.
6. Version localStorage data. Handle missing, malformed, or old data safely.
7. Do not overwrite user-entered demo data on every reload. Keep seed data separate from runtime records.
8. Derive dashboard counts and availability from canonical records; do not store duplicate counters.
9. Centralize state transitions and validate allowed transitions.
10. Keep dependencies minimal. Do not add backend, payment gateway, or external integration unless requested.
11. Handle loading, empty, error, and success states.
12. Do not claim functionality is complete until it has been exercised.
