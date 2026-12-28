import {
  RENTAL_STATUS,
  RESERVATION_STATUS,
  UNIT_STATES,
} from '../domain/constants';
import {
  addDays,
  formatDateDisplay,
  intervalsOverlap,
  todayStr,
  validateDateRange,
} from '../utils/dateUtils';

/**
 * Centralized availability engine.
 * Separates current operational state from calendar availability for [startDate, endDate).
 * Never duplicates availability rules in UI components.
 */

const BLOCKING_OPERATIONAL_STATES = new Set([
  UNIT_STATES.LAUNDRY,
  UNIT_STATES.REPAIR,
  UNIT_STATES.INSPECTION,
  UNIT_STATES.OUT_OF_SERVICE,
]);

/**
 * Computes blocking intervals for a single physical unit from reservations and rentals.
 */
export function getUnitBlockingIntervals(unit, reservations = [], rentals = [], settings = {}) {
  const prepBufferDays = Number.isFinite(settings.prepBufferDays) ? settings.prepBufferDays : 1;
  const pendingBlocks = Boolean(settings.pendingBlocksAvailability);
  const today = todayStr();
  const blocks = [];

  // 1. Reservations (confirmed always block; pending blocks only if configured; cancelled/converted never block)
  for (const res of reservations) {
    if (!res || !Array.isArray(res.unitIds) || !res.unitIds.includes(unit.id)) continue;
    const isBlockingRes =
      res.status === RESERVATION_STATUS.CONFIRMED ||
      (pendingBlocks && res.status === RESERVATION_STATUS.PENDING);
    if (!isBlockingRes) continue;

    const effectiveEnd = addDays(res.endDate, prepBufferDays);
    blocks.push({
      type: 'reservation',
      id: res.id,
      code: res.code,
      customerName: res.customerName,
      startDate: res.startDate,
      endDate: res.endDate,
      effectiveEnd,
      reason: `Reserva ${res.code} (${formatDateDisplay(res.startDate)} – ${formatDateDisplay(res.endDate)}${prepBufferDays > 0 ? ` + ${prepBufferDays}d prep.` : ''})`,
    });
  }

  // 2. Rentals (prepared, active, or partial_return where THIS unit has not been returned yet)
  for (const rental of rentals) {
    if (!rental || rental.status === RENTAL_STATUS.COMPLETED) continue;
    const item = (rental.items || []).find((it) => it.unitId === unit.id);
    if (!item || item.returnedAt) continue; // Already returned individually!

    // If expected return date already passed and unit is still out, block through at least tomorrow + buffer
    const minEndIfLate = addDays(today, 1);
    const rawEnd = rental.expectedReturnDate < minEndIfLate ? minEndIfLate : rental.expectedReturnDate;
    const effectiveEnd = addDays(rawEnd, prepBufferDays);

    blocks.push({
      type: 'rental',
      id: rental.id,
      code: rental.code,
      customerName: rental.customerName,
      startDate: rental.startDate,
      endDate: rental.expectedReturnDate,
      effectiveEnd,
      isLate: rental.expectedReturnDate < today,
      reason:
        rental.expectedReturnDate < today
          ? `Alquiler ${rental.code} con devolución vencida (prevista ${formatDateDisplay(rental.expectedReturnDate)})`
          : `Alquiler ${rental.code} (${formatDateDisplay(rental.startDate)} – ${formatDateDisplay(rental.expectedReturnDate)}${prepBufferDays > 0 ? ` + ${prepBufferDays}d prep.` : ''})`,
    });
  }

  return blocks.sort((a, b) => (a.startDate < b.startDate ? -1 : 1));
}

/**
 * Evaluates whether a single physical unit is available for [startDate, endDate).
 * Returns { available, reason, operationalState, conflicts, nextAvailableDate }.
 */
export function checkUnitAvailability(
  unit,
  startDate,
  endDate,
  { reservations = [], rentals = [], settings = {}, excludeReservationId = null, excludeRentalId = null } = {}
) {
  if (!unit || !unit.active) {
    return {
      available: false,
      reason: 'Unidad inactiva o dada de baja.',
      conflicts: [],
      nextAvailableDate: null,
    };
  }

  const rangeCheck = validateDateRange(startDate, endDate);
  if (!rangeCheck.valid) {
    return {
      available: false,
      reason: rangeCheck.error,
      conflicts: [],
      nextAvailableDate: null,
    };
  }

  // Operational blockers (laundry, repair, inspection, out_of_service) block availability immediately
  if (BLOCKING_OPERATIONAL_STATES.has(unit.operationalState)) {
    const stateReasons = {
      [UNIT_STATES.LAUNDRY]: 'Actualmente en lavandería (bloquea disponibilidad hasta finalizar).',
      [UNIT_STATES.REPAIR]: 'Actualmente en reparación (bloquea disponibilidad hasta finalizar).',
      [UNIT_STATES.INSPECTION]: 'En revisión y preparación tras devolución.',
      [UNIT_STATES.OUT_OF_SERVICE]: 'Fuera de servicio / dañado.',
    };
    return {
      available: false,
      reason: stateReasons[unit.operationalState] || 'No disponible operativamente.',
      conflicts: [],
      nextAvailableDate: null,
    };
  }

  const filteredReservations = excludeReservationId
    ? reservations.filter((r) => r.id !== excludeReservationId)
    : reservations;
  const filteredRentals = excludeRentalId
    ? rentals.filter((r) => r.id !== excludeRentalId)
    : rentals;

  const blocks = getUnitBlockingIntervals(unit, filteredReservations, filteredRentals, settings);
  const prepBufferDays = Number.isFinite(settings.prepBufferDays) ? settings.prepBufferDays : 1;
  const requestedEffectiveEnd = addDays(endDate, prepBufferDays);

  // Check overlap: [startDate, requestedEffectiveEnd) against [block.startDate, block.effectiveEnd)
  // Note: If we only apply prep buffer after a booking ends, an adjacent booking starting ON block.effectiveEnd is valid!
  // And a new booking [startDate, endDate) with its own prep buffer [startDate, endDate + buffer) must not overlap block.startDate.
  const conflicts = blocks.filter((block) =>
    intervalsOverlap(startDate, requestedEffectiveEnd, block.startDate, block.effectiveEnd)
  );

  const nextAvailableDate = computeNextAvailableDate(unit, blocks);

  if (conflicts.length > 0) {
    return {
      available: false,
      reason: conflicts[0].reason,
      conflicts,
      nextAvailableDate,
    };
  }

  return {
    available: true,
    reason: 'Disponible para el periodo consultado.',
    conflicts: [],
    nextAvailableDate,
  };
}

/**
 * Computes the next eligible date from today (or after current contiguous blocks) when a unit can be rented.
 */
export function computeNextAvailableDate(unit, blocks = []) {
  if (!unit || !unit.active) return null;
  if (BLOCKING_OPERATIONAL_STATES.has(unit.operationalState)) return null;

  const today = todayStr();
  let candidate = today;

  for (const block of blocks) {
    if (block.effectiveEnd <= candidate) continue;
    if (block.startDate <= candidate && candidate < block.effectiveEnd) {
      candidate = block.effectiveEnd;
    } else if (block.startDate > candidate) {
      break;
    }
  }

  return candidate;
}

/**
 * Summarizes availability for all units of a model for a given date range (or today if omitted).
 */
export function getModelAvailabilitySummary(
  modelId,
  units = [],
  { startDate = null, endDate = null, reservations = [], rentals = [], settings = {} } = {}
) {
  const modelUnits = units.filter((u) => u.modelId === modelId && u.active);
  const today = todayStr();
  const queryStart = startDate || today;
  const queryEnd = endDate || addDays(queryStart, 1);
  const hasExplicitRange = Boolean(startDate && endDate);

  const evaluatedUnits = modelUnits.map((unit) => {
    const blocks = getUnitBlockingIntervals(unit, reservations, rentals, settings);
    const nextAvailableDate = computeNextAvailableDate(unit, blocks);
    const rangeResult = hasExplicitRange
      ? checkUnitAvailability(unit, queryStart, queryEnd, { reservations, rentals, settings })
      : {
          available: unit.operationalState === UNIT_STATES.AVAILABLE && blocks.every((b) => !(b.startDate <= today && today < b.effectiveEnd)),
          reason:
            unit.operationalState === UNIT_STATES.AVAILABLE
              ? 'Disponible hoy'
              : 'No disponible operativamente hoy',
          conflicts: [],
          nextAvailableDate,
        };

    return {
      unit,
      ...rangeResult,
      nextAvailableDate,
      blocks,
    };
  });

  const availableCount = evaluatedUnits.filter((e) => e.available).length;
  const sizesMap = {};
  for (const item of evaluatedUnits) {
    const sz = item.unit.size;
    if (!sizesMap[sz]) {
      sizesMap[sz] = { size: sz, total: 0, available: 0 };
    }
    sizesMap[sz].total += 1;
    if (item.available) sizesMap[sz].available += 1;
  }

  const nextDates = evaluatedUnits
    .map((e) => e.nextAvailableDate)
    .filter(Boolean)
    .sort();

  return {
    totalUnits: modelUnits.length,
    availableCount,
    sizes: Object.values(sizesMap),
    evaluatedUnits,
    earliestNextAvailable: nextDates[0] || null,
  };
}
