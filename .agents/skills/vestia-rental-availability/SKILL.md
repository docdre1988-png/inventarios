---
name: vestia-rental-availability
description: Use when implementing or reviewing VESTIA reservations, rental periods, date conflicts, garment availability, returns, or preparation buffers.
---

# VESTIA rental and availability rules

## Separate concepts
Operational state describes where a unit is now: available, reserved, rented, inspection, laundry, repair, or out of service. Calendar availability answers whether it can be committed for a requested date range. Never infer future availability from today's status badge alone.

## Date logic
- Use one consistent interval convention. Prefer half-open intervals [start, end).
- Validate that end date is after start date.
- Detect overlaps against active confirmed reservations and rentals.
- Cancelled reservations must not block availability.
- Apply a configurable preparation buffer after expected return.
- A unit is not available merely because its expected return date passed. Actual return and condition must be recorded.
- Avoid timezone shifts when handling date-only values such as YYYY-MM-DD.

## Lifecycle
- Pending reservation does not block unless explicitly configured.
- Confirmed reservation blocks its unit for the interval.
- Converting reservation to rental must not create a duplicate block.
- Rental becomes operationally rented when physical handover is recorded.
- Process returns per physical unit; items in one rental may return separately.

## Returns
Record condition per unit: good, laundry, repair, damaged/incomplete. Do not automatically mark every returned unit available.
Centralize availability logic in one tested service. Show why a unit is unavailable and its next eligible date where calculable.
Test overlapping periods, adjacent intervals, cancellations, late returns, preparation buffers, and partial returns.
