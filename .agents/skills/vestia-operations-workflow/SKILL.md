---
name: vestia-operations-workflow
description: Use when implementing VESTIA staff workflows for receiving garments, reservations, handover, returns, laundry, repairs, roles, or movement logs.
---

# VESTIA operational workflows

## Demo roles
- Administrator: full access and configuration.
- Customer service: search, availability, reservations, prepare rentals.
- Warehouse: physical handover, returns, location changes.
- Laundry/repair: assigned garments and completion.
For the prototype, role switching may be simulated. Do not present it as production authentication.

## Receiving inventory
Create model, choose/create category, add photos and description, add physical units by size and quantity, assign unique code and location, record initial movement.

## Reservation
Search model, select date range and size, show eligible units and exclusion reasons, enter customer name/phone and notes, confirm, record actor and timestamp.

## Handover
Open reservation or create rental, verify each unit, record actual handover date and responsible staff member, mark handed-over units rented, preserve expected return date.

## Return
Open active rental, process each unit individually, record actual return date and condition, route to inspection/laundry/repair/available, record actor/time/notes.

## Laundry and repair
Staff explicitly marks work complete. Completion must not bypass unresolved damage or conflicting reservations. Every transition creates a movement-log entry.

Every important state change records who did it and when. If the prototype uses a simulated user selector, include that user in the movement log and label the environment as demo.
