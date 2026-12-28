import { describe, expect, it } from 'vitest';
import { RENTAL_STATUS, RESERVATION_STATUS, UNIT_STATES } from '../../domain/constants';
import { addDays, todayStr } from '../../utils/dateUtils';
import { checkUnitAvailability } from '../availabilityService';

const makeUnit = (overrides = {}) => ({
  id: 'u_1',
  code: 'BLN-001',
  modelId: 'mod_1',
  size: 'M',
  location: 'A-1',
  operationalState: UNIT_STATES.AVAILABLE,
  active: true,
  ...overrides,
});

describe('Availability Engine (availabilityService)', () => {
  it('rejects invalid date range where endDate <= startDate', () => {
    const unit = makeUnit();
    const res = checkUnitAvailability(unit, '2027-05-10', '2027-05-10');
    expect(res.available).toBe(false);
    expect(res.reason).toContain('posterior');
  });

  it('blocks overlapping confirmed reservations and allows earlier non-overlapping periods', () => {
    const unit = makeUnit({ operationalState: UNIT_STATES.RESERVED });
    const reservations = [
      {
        id: 'res_1',
        code: 'RES-0001',
        customerName: 'Ana',
        startDate: '2027-06-10',
        endDate: '2027-06-15',
        unitIds: ['u_1'],
        status: RESERVATION_STATUS.CONFIRMED,
      },
    ];

    // Overlapping
    const overlap = checkUnitAvailability(unit, '2027-06-12', '2027-06-14', {
      reservations,
      settings: { prepBufferDays: 1 },
    });
    expect(overlap.available).toBe(false);

    // Earlier non-overlapping (ends 2027-06-08 + 1d buffer = 2027-06-09 < 2027-06-10)
    const earlier = checkUnitAvailability(unit, '2027-06-05', '2027-06-08', {
      reservations,
      settings: { prepBufferDays: 1 },
    });
    expect(earlier.available).toBe(true);
  });

  it('handles adjacent intervals and preparation buffer accurately', () => {
    const unit = makeUnit();
    const reservations = [
      {
        id: 'res_1',
        code: 'RES-0001',
        customerName: 'Luis',
        startDate: '2027-07-01',
        endDate: '2027-07-05',
        unitIds: ['u_1'],
        status: RESERVATION_STATUS.CONFIRMED,
      },
    ];

    // With 0 buffer, starting on 2027-07-05 is allowed (half-open [01, 05) vs [05, 08))
    const adjZero = checkUnitAvailability(unit, '2027-07-05', '2027-07-08', {
      reservations,
      settings: { prepBufferDays: 0 },
    });
    expect(adjZero.available).toBe(true);

    // With 1 day prep buffer, 2027-07-05 is blocked, 2027-07-06 is allowed
    const adjOneBlocked = checkUnitAvailability(unit, '2027-07-05', '2027-07-08', {
      reservations,
      settings: { prepBufferDays: 1 },
    });
    expect(adjOneBlocked.available).toBe(false);

    const adjOneFree = checkUnitAvailability(unit, '2027-07-06', '2027-07-09', {
      reservations,
      settings: { prepBufferDays: 1 },
    });
    expect(adjOneFree.available).toBe(true);
  });

  it('ignores cancelled and pending reservations by default', () => {
    const unit = makeUnit();
    const reservations = [
      {
        id: 'res_c',
        code: 'RES-C',
        startDate: '2027-08-01',
        endDate: '2027-08-05',
        unitIds: ['u_1'],
        status: RESERVATION_STATUS.CANCELLED,
      },
      {
        id: 'res_p',
        code: 'RES-P',
        startDate: '2027-08-01',
        endDate: '2027-08-05',
        unitIds: ['u_1'],
        status: RESERVATION_STATUS.PENDING,
      },
    ];

    const res = checkUnitAvailability(unit, '2027-08-02', '2027-08-04', {
      reservations,
      settings: { prepBufferDays: 1, pendingBlocksAvailability: false },
    });
    expect(res.available).toBe(true);
  });

  it('blocks availability when unit is in laundry or repair', () => {
    const laundryUnit = makeUnit({ operationalState: UNIT_STATES.LAUNDRY });
    expect(checkUnitAvailability(laundryUnit, '2027-09-01', '2027-09-03').available).toBe(false);

    const repairUnit = makeUnit({ operationalState: UNIT_STATES.REPAIR });
    expect(checkUnitAvailability(repairUnit, '2027-09-01', '2027-09-03').available).toBe(false);
  });

  it('blocks availability for unreturned late rentals and frees returned items in partial returns', () => {
    const today = todayStr();
    const unit1 = makeUnit({ id: 'u_1', operationalState: UNIT_STATES.RENTED });
    const unit2 = makeUnit({ id: 'u_2', code: 'BLN-002', operationalState: UNIT_STATES.AVAILABLE });

    const rentals = [
      {
        id: 'ren_1',
        code: 'ALQ-0001',
        customerName: 'Pedro',
        startDate: addDays(today, -5),
        expectedReturnDate: addDays(today, -1), // Late!
        status: RENTAL_STATUS.PARTIAL_RETURN,
        items: [
          { unitId: 'u_1', returnedAt: null },
          { unitId: 'u_2', returnedAt: new Date().toISOString() },
        ],
      },
    ];

    // u_1 is still out and late -> blocked for today..+2
    expect(
      checkUnitAvailability(unit1, today, addDays(today, 2), {
        rentals,
        settings: { prepBufferDays: 1 },
      }).available
    ).toBe(false);

    // u_2 was already returned -> available
    expect(
      checkUnitAvailability(unit2, today, addDays(today, 2), {
        rentals,
        settings: { prepBufferDays: 1 },
      }).available
    ).toBe(true);
  });
});
