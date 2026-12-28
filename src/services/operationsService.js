import {
  MOVEMENT_TYPES,
  RENTAL_STATUS,
  RESERVATION_STATUS,
  RETURN_CONDITION_META,
  RETURN_CONDITIONS,
  TASK_STATUS,
  UNIT_STATES,
} from '../domain/constants';
import {
  laundryRepository,
  movementRepository,
  rentalRepository,
  repairRepository,
  reservationRepository,
  settingsRepository,
  unitRepository,
} from '../repositories/entityRepositories';
import { todayStr, validateDateRange } from '../utils/dateUtils';
import { generateDocCode, generateId } from '../utils/idUtils';
import { checkUnitAvailability } from './availabilityService';

function appendUnitMovement({
  unit,
  movementType,
  previousState,
  newState,
  actor,
  notes = '',
  referenceId = null,
}) {
  return movementRepository.append({
    id: generateId('mov'),
    unitId: unit.id,
    unitCode: unit.code,
    modelId: unit.modelId,
    movementType,
    previousState,
    newState,
    actor: actor?.staffName || 'Sistema',
    actorRole: actor?.name || 'Sistema',
    timestamp: new Date().toISOString(),
    notes,
    referenceId,
  });
}

// ============================================================================
// RESERVATIONS
// ============================================================================

export function createReservation(
  { customerName, customerPhone, startDate, endDate, unitIds = [], status = RESERVATION_STATUS.CONFIRMED, notes = '' },
  actor
) {
  if (!(customerName || '').trim()) throw new Error('El nombre del cliente es obligatorio.');
  if (!(customerPhone || '').trim()) throw new Error('El teléfono del cliente es obligatorio.');
  if (!unitIds || unitIds.length === 0) throw new Error('Selecciona al menos una unidad física.');

  const rangeCheck = validateDateRange(startDate, endDate);
  if (!rangeCheck.valid) throw new Error(rangeCheck.error);

  const reservations = reservationRepository.getAll();
  const rentals = rentalRepository.getAll();
  const settings = settingsRepository.get();

  // If creating a confirmed reservation, validate availability for every unit
  if (status === RESERVATION_STATUS.CONFIRMED) {
    for (const unitId of unitIds) {
      const unit = unitRepository.getById(unitId);
      const check = checkUnitAvailability(unit, startDate, endDate, {
        reservations,
        rentals,
        settings,
      });
      if (!check.available) {
        throw new Error(`La unidad ${unit?.code || unitId} no está disponible: ${check.reason}`);
      }
    }
  }

  const code = generateDocCode('RES', reservations);
  const reservation = reservationRepository.create({
    id: generateId('res'),
    code,
    customerName: customerName.trim(),
    customerPhone: customerPhone.trim(),
    startDate,
    endDate,
    unitIds: [...new Set(unitIds)],
    status,
    notes: notes.trim(),
    createdAt: new Date().toISOString(),
    createdBy: actor?.staffName || 'Sistema',
    convertedRentalId: null,
  });

  if (status === RESERVATION_STATUS.CONFIRMED) {
    for (const unitId of reservation.unitIds) {
      const unit = unitRepository.getById(unitId);
      if (!unit) continue;
      const prev = unit.operationalState;
      const nextState =
        prev === UNIT_STATES.AVAILABLE ? UNIT_STATES.RESERVED : prev;
      if (nextState !== prev) {
        unitRepository.update(unit.id, { operationalState: nextState });
      }
      appendUnitMovement({
        unit,
        movementType: MOVEMENT_TYPES.RESERVED,
        previousState: prev,
        newState: nextState,
        actor,
        notes: `Reserva confirmada ${reservation.code} (${startDate} a ${endDate}) para ${reservation.customerName}.`,
        referenceId: reservation.id,
      });
    }
  }

  return reservation;
}

export function confirmReservation(reservationId, actor) {
  const res = reservationRepository.getById(reservationId);
  if (!res) throw new Error('Reserva no encontrada.');
  if (res.status !== RESERVATION_STATUS.PENDING) {
    throw new Error('Solo se pueden confirmar reservas pendientes.');
  }

  const reservations = reservationRepository.getAll();
  const rentals = rentalRepository.getAll();
  const settings = settingsRepository.get();

  for (const unitId of res.unitIds) {
    const unit = unitRepository.getById(unitId);
    const check = checkUnitAvailability(unit, res.startDate, res.endDate, {
      reservations,
      rentals,
      settings,
      excludeReservationId: res.id,
    });
    if (!check.available) {
      throw new Error(`No se puede confirmar. Unidad ${unit?.code || unitId}: ${check.reason}`);
    }
  }

  const updated = reservationRepository.update(res.id, {
    status: RESERVATION_STATUS.CONFIRMED,
  });

  for (const unitId of res.unitIds) {
    const unit = unitRepository.getById(unitId);
    if (!unit) continue;
    const prev = unit.operationalState;
    const nextState = prev === UNIT_STATES.AVAILABLE ? UNIT_STATES.RESERVED : prev;
    if (nextState !== prev) {
      unitRepository.update(unit.id, { operationalState: nextState });
    }
    appendUnitMovement({
      unit,
      movementType: MOVEMENT_TYPES.RESERVED,
      previousState: prev,
      newState: nextState,
      actor,
      notes: `Reserva ${res.code} confirmada para ${res.customerName}.`,
      referenceId: res.id,
    });
  }

  return updated;
}

export function cancelReservation(reservationId, actor) {
  const res = reservationRepository.getById(reservationId);
  if (!res) throw new Error('Reserva no encontrada.');
  if (res.status === RESERVATION_STATUS.CONVERTED) {
    throw new Error('No se puede cancelar una reserva ya convertida en alquiler.');
  }

  const updated = reservationRepository.update(res.id, {
    status: RESERVATION_STATUS.CANCELLED,
  });

  // Release 'reserved' badge if unit has no other active confirmed reservation
  const remainingConfirmed = reservationRepository
    .getAll()
    .filter((r) => r.id !== res.id && r.status === RESERVATION_STATUS.CONFIRMED);

  for (const unitId of res.unitIds) {
    const unit = unitRepository.getById(unitId);
    if (!unit) continue;
    if (unit.operationalState === UNIT_STATES.RESERVED) {
      const stillReserved = remainingConfirmed.some((r) => r.unitIds.includes(unit.id));
      if (!stillReserved) {
        unitRepository.update(unit.id, { operationalState: UNIT_STATES.AVAILABLE });
        appendUnitMovement({
          unit,
          movementType: MOVEMENT_TYPES.UPDATED,
          previousState: UNIT_STATES.RESERVED,
          newState: UNIT_STATES.AVAILABLE,
          actor,
          notes: `Reserva ${res.code} cancelada; unidad liberada.`,
          referenceId: res.id,
        });
      }
    }
  }

  return updated;
}

/**
 * Converts a confirmed reservation into a prepared rental without creating duplicate blocking.
 * Rental becomes 'active' (rented) only when physical handover is recorded.
 */
export function convertReservationToRental(reservationId, { deliverNow = false, estimatedAmount = '' } = {}, actor) {
  const res = reservationRepository.getById(reservationId);
  if (!res) throw new Error('Reserva no encontrada.');
  if (res.status !== RESERVATION_STATUS.CONFIRMED) {
    throw new Error('Solo se pueden convertir reservas confirmadas.');
  }

  const rentals = rentalRepository.getAll();
  const code = generateDocCode('ALQ', rentals);

  const rental = rentalRepository.create({
    id: generateId('ren'),
    code,
    reservationId: res.id,
    customerName: res.customerName,
    customerPhone: res.customerPhone,
    startDate: res.startDate,
    expectedReturnDate: res.endDate,
    actualHandoverAt: null,
    handoverBy: null,
    items: res.unitIds.map((unitId) => ({
      unitId,
      returnedAt: null,
      returnCondition: null,
      returnNotes: '',
      returnedBy: null,
    })),
    status: RENTAL_STATUS.PREPARED,
    estimatedAmount: estimatedAmount ? String(estimatedAmount) : '',
    notes: res.notes,
    createdAt: new Date().toISOString(),
  });

  reservationRepository.update(res.id, {
    status: RESERVATION_STATUS.CONVERTED,
    convertedRentalId: rental.id,
  });

  if (deliverNow) {
    return recordRentalHandover(rental.id, actor);
  }

  return rental;
}

// ============================================================================
// RENTALS & HANDOVER
// ============================================================================

export function createRental(
  {
    customerName,
    customerPhone,
    startDate,
    expectedReturnDate,
    unitIds = [],
    estimatedAmount = '',
    notes = '',
    deliverNow = true,
  },
  actor
) {
  if (!(customerName || '').trim()) throw new Error('El nombre del cliente es obligatorio.');
  if (!(customerPhone || '').trim()) throw new Error('El teléfono del cliente es obligatorio.');
  if (!unitIds || unitIds.length === 0) throw new Error('Selecciona al menos una unidad física.');

  const rangeCheck = validateDateRange(startDate, expectedReturnDate);
  if (!rangeCheck.valid) throw new Error(rangeCheck.error);

  const reservations = reservationRepository.getAll();
  const rentals = rentalRepository.getAll();
  const settings = settingsRepository.get();

  for (const unitId of unitIds) {
    const unit = unitRepository.getById(unitId);
    const check = checkUnitAvailability(unit, startDate, expectedReturnDate, {
      reservations,
      rentals,
      settings,
    });
    if (!check.available) {
      throw new Error(`La unidad ${unit?.code || unitId} no está disponible: ${check.reason}`);
    }
  }

  const code = generateDocCode('ALQ', rentals);
  const rental = rentalRepository.create({
    id: generateId('ren'),
    code,
    reservationId: null,
    customerName: customerName.trim(),
    customerPhone: customerPhone.trim(),
    startDate,
    expectedReturnDate,
    actualHandoverAt: null,
    handoverBy: null,
    items: [...new Set(unitIds)].map((unitId) => ({
      unitId,
      returnedAt: null,
      returnCondition: null,
      returnNotes: '',
      returnedBy: null,
    })),
    status: RENTAL_STATUS.PREPARED,
    estimatedAmount: estimatedAmount ? String(estimatedAmount) : '',
    notes: notes.trim(),
    createdAt: new Date().toISOString(),
  });

  if (deliverNow) {
    return recordRentalHandover(rental.id, actor);
  }

  return rental;
}

export function recordRentalHandover(rentalId, actor) {
  const rental = rentalRepository.getById(rentalId);
  if (!rental) throw new Error('Alquiler no encontrado.');
  if (rental.status !== RENTAL_STATUS.PREPARED) {
    throw new Error('Este alquiler ya fue entregado.');
  }

  // Validate every unit can be physically handed over
  for (const item of rental.items) {
    const unit = unitRepository.getById(item.unitId);
    if (!unit || !unit.active) {
      throw new Error(`La unidad ${item.unitId} no está activa.`);
    }
    if (
      unit.operationalState === UNIT_STATES.RENTED ||
      unit.operationalState === UNIT_STATES.LAUNDRY ||
      unit.operationalState === UNIT_STATES.REPAIR ||
      unit.operationalState === UNIT_STATES.OUT_OF_SERVICE
    ) {
      throw new Error(
        `No se puede entregar ${unit.code}: su estado actual es "${unit.operationalState}".`
      );
    }
  }

  const nowIso = new Date().toISOString();
  const updated = rentalRepository.update(rental.id, {
    status: RENTAL_STATUS.ACTIVE,
    actualHandoverAt: nowIso,
    handoverBy: actor?.staffName || 'Sistema',
  });

  for (const item of rental.items) {
    const unit = unitRepository.getById(item.unitId);
    if (!unit) continue;
    const prev = unit.operationalState;
    unitRepository.update(unit.id, { operationalState: UNIT_STATES.RENTED });
    appendUnitMovement({
      unit,
      movementType: MOVEMENT_TYPES.HANDOVER,
      previousState: prev,
      newState: UNIT_STATES.RENTED,
      actor,
      notes: `Entrega física registrada (${rental.code}) a ${rental.customerName}.`,
      referenceId: rental.id,
    });
  }

  return updated;
}

// ============================================================================
// RETURNS (per physical unit, partial returns supported)
// ============================================================================

export function processUnitReturn(
  rentalId,
  unitId,
  { condition, notes = '', repairReason = '' },
  actor
) {
  const rental = rentalRepository.getById(rentalId);
  if (!rental) throw new Error('Alquiler no encontrado.');
  if (rental.status === RENTAL_STATUS.PREPARED) {
    throw new Error('No se puede devolver un alquiler que aún no ha sido entregado.');
  }

  const itemIndex = rental.items.findIndex((i) => i.unitId === unitId);
  if (itemIndex === -1) throw new Error('La unidad no pertenece a este alquiler.');
  if (rental.items[itemIndex].returnedAt) {
    throw new Error('Esta unidad ya fue devuelta.');
  }

  const condMeta = RETURN_CONDITION_META[condition];
  if (!condMeta) throw new Error('Condición de devolución no válida.');

  const unit = unitRepository.getById(unitId);
  if (!unit) throw new Error('Unidad física no encontrada.');

  const nowIso = new Date().toISOString();
  const nextItems = rental.items.map((item) =>
    item.unitId === unitId
      ? {
          ...item,
          returnedAt: nowIso,
          returnCondition: condition,
          returnNotes: (notes || '').trim(),
          returnedBy: actor?.staffName || 'Sistema',
        }
      : item
  );

  const allReturned = nextItems.every((i) => Boolean(i.returnedAt));
  const nextRentalStatus = allReturned
    ? RENTAL_STATUS.COMPLETED
    : RENTAL_STATUS.PARTIAL_RETURN;

  const updatedRental = rentalRepository.update(rental.id, {
    items: nextItems,
    status: nextRentalStatus,
  });

  const prevState = unit.operationalState;
  const targetState = condMeta.targetState;
  unitRepository.update(unit.id, { operationalState: targetState });

  appendUnitMovement({
    unit,
    movementType: MOVEMENT_TYPES.RETURNED,
    previousState: prevState,
    newState: targetState,
    actor,
    notes: `Devolución (${rental.code}) — ${condMeta.shortLabel}${notes ? `: ${notes.trim()}` : ''}`,
    referenceId: rental.id,
  });

  // Route to Laundry or Repair if needed
  if (condition === RETURN_CONDITIONS.LAUNDRY) {
    const lau = laundryRepository.create({
      id: generateId('lau'),
      unitId: unit.id,
      rentalId: rental.id,
      entryDate: nowIso,
      assignedTo: actor?.staffName || 'Lavandería',
      notes: (notes || 'Enviado desde devolución de alquiler.').trim(),
      status: TASK_STATUS.PENDING,
      completedAt: null,
      completedBy: null,
    });
    appendUnitMovement({
      unit,
      movementType: MOVEMENT_TYPES.SENT_LAUNDRY,
      previousState: targetState,
      newState: UNIT_STATES.LAUNDRY,
      actor,
      notes: `Ingreso automático a lavandería desde devolución ${rental.code}.`,
      referenceId: lau.id,
    });
  } else if (
    condition === RETURN_CONDITIONS.REPAIR ||
    condition === RETURN_CONDITIONS.DAMAGED
  ) {
    const rep = repairRepository.create({
      id: generateId('rep'),
      unitId: unit.id,
      rentalId: rental.id,
      reason: (repairReason || notes || (condition === RETURN_CONDITIONS.DAMAGED ? 'Prenda dañada en devolución' : 'Requiere reparación')).trim(),
      entryDate: nowIso,
      assignedTo: actor?.staffName || 'Taller de costura',
      notes: (notes || '').trim(),
      status: TASK_STATUS.PENDING,
      completedAt: null,
      completedBy: null,
    });
    appendUnitMovement({
      unit,
      movementType: MOVEMENT_TYPES.SENT_REPAIR,
      previousState: targetState,
      newState: UNIT_STATES.REPAIR,
      actor,
      notes: `Ingreso automático a reparación desde devolución ${rental.code}.`,
      referenceId: rep.id,
    });
  }

  return updatedRental;
}

/**
 * Completes post-return inspection/preparation so a unit in 'inspection' becomes 'available' (or 'reserved').
 */
export function completeUnitInspection(unitId, notes = '', actor) {
  const unit = unitRepository.getById(unitId);
  if (!unit) throw new Error('Unidad no encontrada.');
  if (unit.operationalState !== UNIT_STATES.INSPECTION) {
    throw new Error('La unidad no está en estado de revisión.');
  }

  const nextState = resolvePostWorkState(unit.id);
  unitRepository.update(unit.id, { operationalState: nextState });

  appendUnitMovement({
    unit,
    movementType: MOVEMENT_TYPES.INSPECTION_DONE,
    previousState: UNIT_STATES.INSPECTION,
    newState: nextState,
    actor,
    notes: (notes || 'Revisión y preparación completadas.').trim(),
  });

  return unitRepository.getById(unit.id);
}

// ============================================================================
// LAUNDRY & REPAIRS
// ============================================================================

function resolvePostWorkState(unitId) {
  // Check if there is still an open laundry or repair task for this unit
  const openLaundry = laundryRepository
    .getAll()
    .some((l) => l.unitId === unitId && l.status !== TASK_STATUS.COMPLETED);
  if (openLaundry) return UNIT_STATES.LAUNDRY;

  const openRepair = repairRepository
    .getAll()
    .some((r) => r.unitId === unitId && r.status !== TASK_STATUS.COMPLETED);
  if (openRepair) return UNIT_STATES.REPAIR;

  // Check if a confirmed reservation starts today or is currently active
  const today = todayStr();
  const hasTodayReservation = reservationRepository
    .getAll()
    .some(
      (r) =>
        r.status === RESERVATION_STATUS.CONFIRMED &&
        r.unitIds.includes(unitId) &&
        r.startDate <= today &&
        today < r.endDate
    );

  return hasTodayReservation ? UNIT_STATES.RESERVED : UNIT_STATES.AVAILABLE;
}

export function createLaundryRecord({ unitId, assignedTo = '', notes = '' }, actor) {
  const unit = unitRepository.getById(unitId);
  if (!unit) throw new Error('Unidad no encontrada.');
  if (unit.operationalState === UNIT_STATES.RENTED) {
    throw new Error('No se puede enviar a lavandería una unidad que está alquilada.');
  }

  const record = laundryRepository.create({
    id: generateId('lau'),
    unitId: unit.id,
    rentalId: null,
    entryDate: new Date().toISOString(),
    assignedTo: (assignedTo || actor?.staffName || 'Lavandería').trim(),
    notes: (notes || '').trim(),
    status: TASK_STATUS.PENDING,
    completedAt: null,
    completedBy: null,
  });

  const prev = unit.operationalState;
  unitRepository.update(unit.id, { operationalState: UNIT_STATES.LAUNDRY });
  appendUnitMovement({
    unit,
    movementType: MOVEMENT_TYPES.SENT_LAUNDRY,
    previousState: prev,
    newState: UNIT_STATES.LAUNDRY,
    actor,
    notes: (notes || 'Enviado manualmente a lavandería.').trim(),
    referenceId: record.id,
  });

  return record;
}

export function updateLaundryStatus(recordId, nextStatus, actor) {
  const record = laundryRepository.getById(recordId);
  if (!record) throw new Error('Registro de lavandería no encontrado.');

  const isCompleting = nextStatus === TASK_STATUS.COMPLETED;
  const updated = laundryRepository.update(record.id, {
    status: nextStatus,
    completedAt: isCompleting ? new Date().toISOString() : null,
    completedBy: isCompleting ? actor?.staffName || 'Sistema' : null,
  });

  if (isCompleting) {
    const unit = unitRepository.getById(record.unitId);
    if (unit) {
      const prev = unit.operationalState;
      const nextUnitState = resolvePostWorkState(unit.id);
      unitRepository.update(unit.id, { operationalState: nextUnitState });
      appendUnitMovement({
        unit,
        movementType: MOVEMENT_TYPES.DONE_LAUNDRY,
        previousState: prev,
        newState: nextUnitState,
        actor,
        notes: 'Lavandería finalizada.',
        referenceId: record.id,
      });
    }
  }

  return updated;
}

export function createRepairRecord({ unitId, reason, assignedTo = '', notes = '' }, actor) {
  const unit = unitRepository.getById(unitId);
  if (!unit) throw new Error('Unidad no encontrada.');
  if (unit.operationalState === UNIT_STATES.RENTED) {
    throw new Error('No se puede enviar a reparación una unidad que está alquilada.');
  }
  if (!(reason || '').trim()) throw new Error('El motivo de reparación es obligatorio.');

  const record = repairRepository.create({
    id: generateId('rep'),
    unitId: unit.id,
    rentalId: null,
    reason: reason.trim(),
    entryDate: new Date().toISOString(),
    assignedTo: (assignedTo || actor?.staffName || 'Taller de costura').trim(),
    notes: (notes || '').trim(),
    status: TASK_STATUS.PENDING,
    completedAt: null,
    completedBy: null,
  });

  const prev = unit.operationalState;
  unitRepository.update(unit.id, { operationalState: UNIT_STATES.REPAIR });
  appendUnitMovement({
    unit,
    movementType: MOVEMENT_TYPES.SENT_REPAIR,
    previousState: prev,
    newState: UNIT_STATES.REPAIR,
    actor,
    notes: `Motivo: ${reason.trim()}`,
    referenceId: record.id,
  });

  return record;
}

export function updateRepairStatus(recordId, nextStatus, actor) {
  const record = repairRepository.getById(recordId);
  if (!record) throw new Error('Registro de reparación no encontrado.');

  const isCompleting = nextStatus === TASK_STATUS.COMPLETED;
  const updated = repairRepository.update(record.id, {
    status: nextStatus,
    completedAt: isCompleting ? new Date().toISOString() : null,
    completedBy: isCompleting ? actor?.staffName || 'Sistema' : null,
  });

  if (isCompleting) {
    const unit = unitRepository.getById(record.unitId);
    if (unit) {
      const prev = unit.operationalState;
      const nextUnitState = resolvePostWorkState(unit.id);
      unitRepository.update(unit.id, { operationalState: nextUnitState });
      appendUnitMovement({
        unit,
        movementType: MOVEMENT_TYPES.DONE_REPAIR,
        previousState: prev,
        newState: nextUnitState,
        actor,
        notes: `Reparación finalizada (${record.reason}).`,
        referenceId: record.id,
      });
    }
  }

  return updated;
}
