import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { PackageCheck, Plus, Search, Truck } from 'lucide-react';
import { ConfirmDialog } from '../components/ui/ConfirmDialog';
import { EmptyState } from '../components/ui/EmptyState';
import { Modal } from '../components/ui/Modal';
import { RentalStatusBadge } from '../components/ui/StatusBadge';
import { useVestia } from '../context/VestiaContext';
import {
  RENTAL_STATUS,
  RENTAL_STATUS_META,
  RETURN_CONDITION_META,
  RETURN_CONDITIONS,
} from '../domain/constants';
import { checkUnitAvailability } from '../services/availabilityService';
import { createRental, processUnitReturn, recordRentalHandover } from '../services/operationsService';
import { addDays, formatDateDisplay, formatDateTimeDisplay, todayStr, validateDateRange } from '../utils/dateUtils';

export function RentalsPage() {
  const {
    rentals,
    reservations,
    units,
    models,
    settings,
    activeProfile,
    refresh,
    notify,
  } = useVestia();

  const [statusFilter, setStatusFilter] = useState('');
  const [query, setQuery] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [confirmHandover, setConfirmHandover] = useState(null);
  const [returnTarget, setReturnTarget] = useState(null);
  const [returnCondition, setReturnCondition] = useState(RETURN_CONDITIONS.GOOD);
  const [returnNotes, setReturnNotes] = useState('');
  const [repairReason, setRepairReason] = useState('');

  // Create Rental Form
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [startDate, setStartDate] = useState(todayStr());
  const [expectedReturnDate, setExpectedReturnDate] = useState(addDays(todayStr(), 3));
  const [estimatedAmount, setEstimatedAmount] = useState('');
  const [notes, setNotes] = useState('');
  const [deliverNow, setDeliverNow] = useState(true);
  const [selectedUnitIds, setSelectedUnitIds] = useState([]);
  const [unitSearch, setUnitSearch] = useState('');

  const dateValidation = useMemo(
    () => validateDateRange(startDate, expectedReturnDate),
    [startDate, expectedReturnDate]
  );

  const selectableUnits = useMemo(() => {
    const q = unitSearch.trim().toLowerCase();
    return units
      .filter((u) => u.active)
      .map((unit) => {
        const model = models.find((m) => m.id === unit.modelId);
        if (!model || !model.active) return null;
        if (
          q &&
          !unit.code.toLowerCase().includes(q) &&
          !model.name.toLowerCase().includes(q)
        ) {
          return null;
        }
        const avail = dateValidation.valid
          ? checkUnitAvailability(unit, startDate, expectedReturnDate, {
              reservations,
              rentals,
              settings,
            })
          : { available: false, reason: dateValidation.error };
        return { unit, model, avail };
      })
      .filter(Boolean);
  }, [units, models, unitSearch, dateValidation, startDate, expectedReturnDate, reservations, rentals, settings]);

  const handleCreateRental = (e) => {
    e.preventDefault();
    try {
      const created = createRental(
        {
          customerName,
          customerPhone,
          startDate,
          expectedReturnDate,
          unitIds: selectedUnitIds,
          estimatedAmount,
          notes,
          deliverNow,
        },
        activeProfile
      );
      refresh();
      notify(
        deliverNow
          ? `Alquiler ${created.code} entregado físicamente.`
          : `Alquiler ${created.code} registrado como "Por entregar".`
      );
      setModalOpen(false);
      setCustomerName('');
      setCustomerPhone('');
      setEstimatedAmount('');
      setNotes('');
      setSelectedUnitIds([]);
    } catch (err) {
      notify(err.message, 'error');
    }
  };

  const handleConfirmHandover = () => {
    if (!confirmHandover) return;
    try {
      const updated = recordRentalHandover(confirmHandover.id, activeProfile);
      refresh();
      notify(`Entrega física registrada para alquiler ${updated.code}.`);
    } catch (err) {
      notify(err.message, 'error');
    }
  };

  const filteredRentals = useMemo(() => {
    const q = query.trim().toLowerCase();
    return rentals
      .filter((r) => (statusFilter ? r.status === statusFilter : true))
      .filter((r) => {
        if (!q) return true;
        const matchesRental =
          r.code.toLowerCase().includes(q) ||
          r.customerName.toLowerCase().includes(q) ||
          r.customerPhone.toLowerCase().includes(q);
        const matchesUnit = r.items.some((it) => {
          const u = units.find((unit) => unit.id === it.unitId);
          return u && u.code.toLowerCase().includes(q);
        });
        return matchesRental || matchesUnit;
      })
      .sort((a, b) => (a.createdAt > b.createdAt ? -1 : 1));
  }, [rentals, statusFilter, query]);

  const handleSubmitReturn = (e) => {
    e.preventDefault();
    if (!returnTarget) return;
    try {
      processUnitReturn(
        returnTarget.rental.id,
        returnTarget.unit.id,
        { condition: returnCondition, notes: returnNotes, repairReason },
        activeProfile
      );
      refresh();
      const targetLabel = RETURN_CONDITION_META[returnCondition]?.shortLabel || '';
      notify(`Devolución de ${returnTarget.unit.code} registrada (${targetLabel}).`);
      setReturnTarget(null);
    } catch (err) {
      notify(err.message, 'error');
    }
  };

  return (
    <div className="space-y-6">
      <div data-tour="rentals-header" className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Alquileres y devoluciones
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Registra entregas físicas al cliente y procesa devoluciones por cada unidad en un solo lugar.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setModalOpen(true)}
          className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-indigo-700"
        >
          <Plus className="h-4 w-4" />
          Nuevo alquiler directo
        </button>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
        <div className="relative flex-1 min-w-[220px]">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Buscar por cliente, teléfono, código (ALQ-0001) o prenda (BLN-002)..."
            className="w-full rounded-lg border border-slate-300 py-2 pl-9 pr-3 text-sm"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
        >
          <option value="">Todos los estados</option>
          {Object.entries(RENTAL_STATUS_META).map(([k, m]) => (
            <option key={k} value={k}>
              {m.label}
            </option>
          ))}
        </select>
      </div>

      {/* Rentals List */}
      {filteredRentals.length === 0 ? (
        <EmptyState
          icon={PackageCheck}
          title="No hay alquileres registrados"
          description="Registra un alquiler directo o convierte una reserva confirmada."
        />
      ) : (
        <div className="space-y-3">
          {filteredRentals.map((rental) => {
            const itemsDetail = rental.items.map((item) => {
              const u = units.find((unit) => unit.id === item.unitId);
              const m = u ? models.find((mod) => mod.id === u.modelId) : null;
              return {
                ...item,
                code: u?.code || item.unitId,
                size: u?.size || '—',
                modelName: m?.name || '—',
              };
            });

            return (
              <div
                key={rental.id}
                className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm"
              >
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2.5">
                      <span className="font-mono text-xs font-bold text-indigo-700 bg-indigo-50 px-2 py-0.5 rounded">
                        {rental.code}
                      </span>
                      <h3 className="text-base font-bold text-slate-900">
                        {rental.customerName}
                      </h3>
                      <span className="text-xs text-slate-500">Tel: {rental.customerPhone}</span>
                      <RentalStatusBadge status={rental.status} />
                    </div>
                    <p className="text-xs text-slate-600">
                      Salida: <strong>{formatDateDisplay(rental.startDate)}</strong> · Devolución
                      prevista: <strong>{formatDateDisplay(rental.expectedReturnDate)}</strong>
                      {rental.estimatedAmount
                        ? ` · Importe est. informativo: S/ ${rental.estimatedAmount}`
                        : ''}
                    </p>
                    {rental.actualHandoverAt && (
                      <p className="text-[11px] text-slate-500">
                        Entregado físicamente el {formatDateTimeDisplay(rental.actualHandoverAt)} por{' '}
                        {rental.handoverBy}
                      </p>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {rental.status === RENTAL_STATUS.PREPARED && (
                      <button
                        type="button"
                        onClick={() => setConfirmHandover(rental)}
                        className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-indigo-700"
                      >
                        <Truck className="h-3.5 w-3.5" /> Registrar entrega física
                      </button>
                    )}
                    {(rental.status === RENTAL_STATUS.ACTIVE ||
                      rental.status === RENTAL_STATUS.PARTIAL_RETURN) && (
                      <Link
                        to="/devoluciones"
                        className="inline-flex items-center gap-1.5 rounded-lg border border-indigo-200 bg-indigo-50 px-3 py-1.5 text-xs font-semibold text-indigo-700 hover:bg-indigo-100"
                      >
                        Procesar devolución
                      </Link>
                    )}
                  </div>
                </div>

                <div className="mt-3 flex flex-wrap gap-2 border-t border-slate-100 pt-3">
                  {itemsDetail.map((it) => {
                    const unitObj = units.find((u) => u.id === it.unitId);
                    const canReturn =
                      (rental.status === RENTAL_STATUS.ACTIVE ||
                        rental.status === RENTAL_STATUS.PARTIAL_RETURN) &&
                      !it.returnedAt &&
                      unitObj;
                    return (
                      <div
                        key={it.unitId}
                        className={`inline-flex items-center gap-2 rounded-lg border px-2.5 py-1 text-xs ${
                          it.returnedAt
                            ? 'border-emerald-200 bg-emerald-50/60 text-emerald-800'
                            : 'border-slate-200 bg-slate-50 text-slate-800'
                        }`}
                      >
                        <span className="font-mono font-bold">{it.code}</span>
                        <span>
                          {it.modelName} ({it.size})
                        </span>
                        {it.returnedAt ? (
                          <span className="text-[11px] font-semibold">· Devuelto</span>
                        ) : (
                          canReturn && (
                            <button
                              type="button"
                              onClick={() => {
                                setReturnTarget({
                                  rental,
                                  unit: unitObj,
                                  modelName: it.modelName,
                                });
                                setReturnCondition(RETURN_CONDITIONS.GOOD);
                                setReturnNotes('');
                                setRepairReason('');
                              }}
                              className="ml-1 rounded bg-indigo-600 px-2 py-0.5 text-[11px] font-semibold text-white hover:bg-indigo-700"
                            >
                              Devolver
                            </button>
                          )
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

      {/* Create Rental Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Registrar nuevo alquiler"
        subtitle="Solo permite unidades disponibles para el periodo seleccionado."
        size="lg"
      >
        <form onSubmit={handleCreateRental} className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold text-slate-700">Cliente *</label>
              <input
                type="text"
                required
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700">Teléfono *</label>
              <input
                type="text"
                required
                value={customerPhone}
                onChange={(e) => setCustomerPhone(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700">
                Fecha de salida *
              </label>
              <input
                type="date"
                required
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700">
                Devolución prevista *
              </label>
              <input
                type="date"
                required
                value={expectedReturnDate}
                onChange={(e) => setExpectedReturnDate(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700">
                Importe estimado (solo informativo)
              </label>
              <input
                type="number"
                min={0}
                value={estimatedAmount}
                onChange={(e) => setEstimatedAmount(e.target.value)}
                placeholder="Opcional"
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
          </div>

          {/* Unit Picker */}
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-700">
                Unidades a entregar ({selectedUnitIds.length} seleccionada(s))
              </span>
              <input
                type="text"
                value={unitSearch}
                onChange={(e) => setUnitSearch(e.target.value)}
                placeholder="Buscar código o modelo..."
                className="rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-xs"
              />
            </div>
            <div className="max-h-52 space-y-1.5 overflow-y-auto pr-1">
              {selectableUnits.map(({ unit, model, avail }) => {
                const checked = selectedUnitIds.includes(unit.id);
                return (
                  <label
                    key={unit.id}
                    className={`flex items-center justify-between gap-3 rounded-lg border px-3 py-2 text-xs ${
                      checked
                        ? 'border-indigo-400 bg-indigo-50/70'
                        : !avail.available
                        ? 'border-slate-200 bg-slate-100 opacity-70'
                        : 'border-slate-200 bg-white hover:bg-slate-50 cursor-pointer'
                    }`}
                  >
                    <div className="flex items-center gap-2.5">
                      <input
                        type="checkbox"
                        disabled={!avail.available}
                        checked={checked}
                        onChange={() =>
                          setSelectedUnitIds((prev) =>
                            prev.includes(unit.id)
                              ? prev.filter((id) => id !== unit.id)
                              : [...prev, unit.id]
                          )
                        }
                        className="h-4 w-4 rounded border-slate-300 text-indigo-600"
                      />
                      <span className="font-mono font-bold text-slate-900">{unit.code}</span>
                      <span className="font-medium text-slate-800">{model.name}</span>
                      <span className="rounded bg-slate-100 px-1.5 py-0.5 text-slate-600">
                        Talla {unit.size}
                      </span>
                    </div>
                    <span
                      className={`text-[11px] font-medium ${
                        avail.available ? 'text-emerald-700' : 'text-rose-700'
                      }`}
                    >
                      {avail.available ? 'Disponible' : avail.reason}
                    </span>
                  </label>
                );
              })}
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700">Observaciones</label>
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>

          <label className="flex items-center gap-2 text-sm font-medium text-slate-700 cursor-pointer">
            <input
              type="checkbox"
              checked={deliverNow}
              onChange={(e) => setDeliverNow(e.target.checked)}
              className="h-4 w-4 rounded border-slate-300 text-indigo-600"
            />
            Registrar entrega física inmediatamente (cambia unidades a "Alquilada")
          </label>

          <div className="flex justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700"
            >
              Guardar alquiler
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(confirmHandover)}
        onClose={() => setConfirmHandover(null)}
        onConfirm={handleConfirmHandover}
        title="Registrar entrega física"
        message={`¿Confirmas la entrega física de las prendas del alquiler ${confirmHandover?.code} a ${confirmHandover?.customerName}? Todas sus unidades pasarán a estado "Alquilada".`}
        confirmLabel="Confirmar entrega"
      />

      {/* Return Modal per physical unit */}
      <Modal
        open={Boolean(returnTarget)}
        onClose={() => setReturnTarget(null)}
        title={`Devolución de unidad: ${returnTarget?.unit.code || ''}`}
        subtitle={`${returnTarget?.modelName || ''} · Talla ${returnTarget?.unit.size || ''}`}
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
                    returnCondition === key
                      ? 'border-indigo-500 bg-indigo-50/70 font-medium text-indigo-950'
                      : 'border-slate-200 bg-white hover:bg-slate-50'
                  }`}
                >
                  <input
                    type="radio"
                    name="returnCondition"
                    value={key}
                    checked={returnCondition === key}
                    onChange={() => setReturnCondition(key)}
                    className="h-4 w-4 text-indigo-600"
                  />
                  <span>{meta.label}</span>
                </label>
              ))}
            </div>
          </div>

          {(returnCondition === RETURN_CONDITIONS.REPAIR ||
            returnCondition === RETURN_CONDITIONS.DAMAGED) && (
            <div>
              <label className="block text-xs font-semibold text-slate-700">
                Motivo / detalle del daño *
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
              value={returnNotes}
              onChange={(e) => setReturnNotes(e.target.value)}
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
