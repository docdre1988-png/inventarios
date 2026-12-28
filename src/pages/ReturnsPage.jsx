import React, { useMemo, useState } from 'react';
import { CheckCircle2, CheckSquare, ClipboardCheck, Search } from 'lucide-react';
import { EmptyState } from '../components/ui/EmptyState';
import { Modal } from '../components/ui/Modal';
import { RentalStatusBadge, UnitStateBadge } from '../components/ui/StatusBadge';
import { useVestia } from '../context/VestiaContext';
import {
  RENTAL_STATUS,
  RETURN_CONDITION_META,
  RETURN_CONDITIONS,
  UNIT_STATES,
} from '../domain/constants';
import { completeUnitInspection, processUnitReturn } from '../services/operationsService';
import { formatDateDisplay, todayStr } from '../utils/dateUtils';

export function ReturnsPage() {
  const { rentals, units, models, activeProfile, refresh, notify } = useVestia();
  const today = todayStr();

  const [returnTarget, setReturnTarget] = useState(null); // { rental, unit, model }
  const [query, setQuery] = useState('');
  const [condition, setCondition] = useState(RETURN_CONDITIONS.GOOD);
  const [notes, setNotes] = useState('');
  const [repairReason, setRepairReason] = useState('');

  const activeRentals = useMemo(() => {
    const q = query.trim().toLowerCase();
    return rentals
      .filter(
        (r) => r.status === RENTAL_STATUS.ACTIVE || r.status === RENTAL_STATUS.PARTIAL_RETURN
      )
      .filter((r) => {
        if (!q) return true;
        const matchesRental =
          r.code.toLowerCase().includes(q) ||
          r.customerName.toLowerCase().includes(q) ||
          (r.customerPhone || '').toLowerCase().includes(q);
        const matchesUnit = r.items.some((it) => {
          const u = units.find((unit) => unit.id === it.unitId);
          return u && u.code.toLowerCase().includes(q);
        });
        return matchesRental || matchesUnit;
      })
      .sort((a, b) => (a.expectedReturnDate < b.expectedReturnDate ? -1 : 1));
  }, [rentals, query, units]);

  const inspectionUnits = useMemo(() => {
    return units
      .filter((u) => u.active && u.operationalState === UNIT_STATES.INSPECTION)
      .map((u) => ({
        unit: u,
        model: models.find((m) => m.id === u.modelId),
      }));
  }, [units, models]);

  const openReturnModal = (rental, unit, model) => {
    setReturnTarget({ rental, unit, model });
    setCondition(RETURN_CONDITIONS.GOOD);
    setNotes('');
    setRepairReason('');
  };

  const handleSubmitReturn = (e) => {
    e.preventDefault();
    if (!returnTarget) return;
    try {
      processUnitReturn(
        returnTarget.rental.id,
        returnTarget.unit.id,
        { condition, notes, repairReason },
        activeProfile
      );
      refresh();
      const targetLabel = RETURN_CONDITION_META[condition]?.shortLabel || '';
      notify(`Devolución de ${returnTarget.unit.code} registrada (${targetLabel}).`);
      setReturnTarget(null);
    } catch (err) {
      notify(err.message, 'error');
    }
  };

  const handleCompleteInspection = (unit) => {
    try {
      completeUnitInspection(unit.id, 'Revisión post-devolución aprobada.', activeProfile);
      refresh();
      notify(`Unidad ${unit.code} revisada y liberada.`);
    } catch (err) {
      notify(err.message, 'error');
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">
          Devoluciones y revisión
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          Registra la devolución por cada unidad física. Ninguna prenda vuelve a disponible sin pasar por revisión, lavandería o reparación.
        </p>
      </div>

      {/* Search active rentals */}
      <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
        <div className="relative max-w-xl">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Buscar por cliente, teléfono, código de alquiler (ALQ-0001) o prenda (BLN-002)..."
            className="w-full rounded-lg border border-slate-300 py-2 pl-9 pr-3 text-sm focus:border-indigo-500 focus:outline-none"
          />
        </div>
      </div>

      {/* Units pending inspection */}
      {inspectionUnits.length > 0 && (
        <section className="rounded-xl border border-amber-200 bg-amber-50/50 p-4 shadow-sm space-y-3">
          <div className="flex items-center gap-2">
            <ClipboardCheck className="h-5 w-5 text-amber-700" />
            <div>
              <h2 className="text-sm font-bold text-amber-900">
                Unidades en revisión y preparación ({inspectionUnits.length})
              </h2>
              <p className="text-xs text-amber-800">
                Prendas devueltas en buen estado que requieren verificación final antes de volver a estar disponibles.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
            {inspectionUnits.map(({ unit, model }) => (
              <div
                key={unit.id}
                className="flex items-center justify-between gap-3 rounded-lg border border-amber-200 bg-white p-3"
              >
                <div>
                  <p className="font-mono text-xs font-bold text-slate-900">{unit.code}</p>
                  <p className="text-xs font-medium text-slate-700">
                    {model?.name || '—'} · Talla {unit.size}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => handleCompleteInspection(unit)}
                  className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700"
                >
                  <CheckCircle2 className="h-3.5 w-3.5" /> Liberar
                </button>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Active Rentals awaiting return */}
      {activeRentals.length === 0 ? (
        <EmptyState
          icon={CheckSquare}
          title="No hay devoluciones pendientes"
          description="Todos los alquileres entregados han sido devueltos."
        />
      ) : (
        <div className="space-y-4">
          {activeRentals.map((rental) => {
            const isLate = rental.expectedReturnDate < today;
            return (
              <div
                key={rental.id}
                className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm space-y-3"
              >
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-xs font-bold text-indigo-700 bg-indigo-50 px-2 py-0.5 rounded">
                        {rental.code}
                      </span>
                      <h3 className="text-base font-bold text-slate-900">
                        {rental.customerName}
                      </h3>
                      <RentalStatusBadge status={rental.status} />
                    </div>
                    <p className="mt-0.5 text-xs text-slate-500">
                      Devolución prevista:{' '}
                      <strong className={isLate ? 'text-rose-600' : 'text-slate-800'}>
                        {formatDateDisplay(rental.expectedReturnDate)}
                        {isLate ? ' (Atrasado)' : ''}
                      </strong>
                    </p>
                  </div>
                </div>

                <div className="space-y-2">
                  {rental.items.map((item) => {
                    const unit = units.find((u) => u.id === item.unitId);
                    const model = unit ? models.find((m) => m.id === unit.modelId) : null;
                    if (!unit) return null;

                    return (
                      <div
                        key={item.unitId}
                        className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-xs"
                      >
                        <div className="flex flex-wrap items-center gap-2.5">
                          <span className="font-mono font-bold text-slate-900">{unit.code}</span>
                          <span className="font-semibold text-slate-800">
                            {model?.name || '—'}
                          </span>
                          <span className="rounded bg-white px-1.5 py-0.5 border border-slate-200 text-slate-600">
                            Talla {unit.size}
                          </span>
                          <UnitStateBadge state={unit.operationalState} />
                        </div>

                        {item.returnedAt ? (
                          <span className="font-medium text-emerald-700">
                            Devuelto ({RETURN_CONDITION_META[item.returnCondition]?.shortLabel || ''})
                          </span>
                        ) : (
                          <button
                            type="button"
                            onClick={() => openReturnModal(rental, unit, model)}
                            className="rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-indigo-700"
                          >
                            Registrar devolución
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Return Modal per physical unit */}
      <Modal
        open={Boolean(returnTarget)}
        onClose={() => setReturnTarget(null)}
        title={`Devolución de unidad: ${returnTarget?.unit.code || ''}`}
        subtitle={`${returnTarget?.model?.name || ''} · Talla ${returnTarget?.unit.size || ''}`}
        size="md"
      >
        <form onSubmit={handleSubmitReturn} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-2">
              Estado en que retorna la prenda *
            </label>
            <div className="space-y-2">
              {Object.entries(RETURN_CONDITION_META).map(([key, meta]) => (
                <label
                  key={key}
                  className={`flex cursor-pointer items-center gap-3 rounded-lg border px-3.5 py-2.5 text-sm ${
                    condition === key
                      ? 'border-indigo-500 bg-indigo-50/70 font-medium text-indigo-950'
                      : 'border-slate-200 bg-white hover:bg-slate-50'
                  }`}
                >
                  <input
                    type="radio"
                    name="returnCondition"
                    value={key}
                    checked={condition === key}
                    onChange={() => setCondition(key)}
                    className="h-4 w-4 text-indigo-600"
                  />
                  <span>{meta.label}</span>
                </label>
              ))}
            </div>
          </div>

          {(condition === RETURN_CONDITIONS.REPAIR ||
            condition === RETURN_CONDITIONS.DAMAGED) && (
            <div>
              <label className="block text-xs font-semibold text-slate-700">
                Motivo / detalle del daño o reparación *
              </label>
              <input
                type="text"
                required
                value={repairReason}
                onChange={(e) => setRepairReason(e.target.value)}
                placeholder="Ej. Cierre roto, bastilla descosida..."
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-slate-700">Observaciones</label>
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Anotaciones adicionales de recepción..."
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>

          <div className="flex justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={() => setReturnTarget(null)}
              className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700"
            >
              Confirmar devolución
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
