---
name: vestia-domain-model
description: Use when designing or changing VESTIA inventory entities, costume models, physical units, variants, categories, or movement history.
---

# VESTIA domain model

- A costume model is the catalog concept (e.g. Blancanieves).
- A physical unit is one real garment that can be handed to a customer. Each unit has a stable ID, unique human-readable code, size, location, and operational state.
- One model can have many physical units, including multiple units of the same size.
- Categories, subcategories, and sizes must be configurable, not hard-coded.
- Rentals and reservations reference physical unit IDs, never only a model name.
- Keep model data separate from physical-unit data.
- Keep an append-only movement history: timestamp, actor, previous state, new state, movement type, notes.
- Prefer deactivation over hard deletion when history exists.
- For the demo, use localStorage behind a repository/service layer so Supabase can replace it later.
- Before schema changes, inspect existing code, identify dependencies, and preserve existing demo data.
