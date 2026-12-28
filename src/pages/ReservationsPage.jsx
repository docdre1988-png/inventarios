import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  ArrowRightCircle,
  CalendarClock,
  CheckCircle2,
  Plus,
  Search,
  XCircle,
} from 'lucide-react';
import { ConfirmDialog } from '../components/ui/ConfirmDialog';
import { EmptyState } from '../components/ui/EmptyState';
import { Modal } from '../components/ui/Modal';
import { ReservationStatusBadge } from '../components/ui/StatusBadge';
import { useVestia } from '../context/VestiaContext';
import { RESERVATION_STATUS, RESERVATION_STATUS_META } from '../domain/constants';
import { checkUnitAvailability } from '../services/availabilityService';
import {
  cancelReservation,
  confirmReservation,
  convertReservationToRental,
  createReservation,
} from '../services/operationsService';
import { addDays, formatDateDisplay, todayStr, validateDateRange } from '../utils/dateUtils';

export function ReservationsPage() {
  const {
    reservations,
    rentals,
    units,
    models,
    settings,
    activeProfile,
    refresh,
    notify,
  } = useVestia();
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();

  const [statusFilter, setStatusFilter] = useState('');
  const [query, setQuery] = useState('');

  // Create Reservation Modal
  const [modalOpen, setModalOpen] = useState(false);
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [startDate, setStartDate] = useState(addDays(todayStr(), 1));
  const [endDate, setEndDate] = useState(addDays(todayStr(), 4));
  const [resStatus, setResStatus] = useState(RESERVATION_STATUS.CONFIRMED);
  const [selectedUnitIds, setSelectedUnitIds] = useState([]);
  const [notes, setNotes] = useState('');
  const [unitSearch, setUnitSearch] = useState('');

  // Confirm dialogs
  const [confirmCancel, setConfirmCancel] = useState(null);
  const [confirmConvert, setConfirmConvert] = useState(null);

  // Handle deep links from Search / Availability pages
  useEffect(() => {
    const modelParam = searchParams.get('model');
    const unitParam = searchParams.get('unit');
    const startParam = searchParams.get('start');
    const endParam = searchParams.get('end');

    if (modelParam || unitParam || startParam || endParam) {
      if (startParam) setStartDate(startParam);
      if (endParam) setEndDate(endParam);
      if (unitParam) setSelectedUnitIds([unitParam]);
      if (modelParam) {
        const m = models.find((item) => item.id === modelParam);
        if (m) setUnitSearch(m.name);
      }
      setModalOpen(true);
      setSearchParams({});
    }
  }, [searchParams, setSearchParams, models]);

  const dateValidation = useMemo(
    () => validateDateRange(startDate, endDate),
    [startDate, endDate]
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
          !model.name.toLowerCase().includes(q) &&
          !unit.size.toLowerCase().includes(q)
        ) {
          return null;
        }
        const avail = dateValidation.valid
          ? checkUnitAvailability(unit, startDate, endDate, { reservations, rentals, settings })
          : { available: false, reason: dateValidation.error };
        return { unit, model, avail };
      })
      .filter(Boolean);
  }, [units, models, unitSearch, dateValidation, startDate, endDate, reservations, rentals, settings]);

  const toggleUnitSelection = (unitId) => {
    setSelectedUnitIds((prev) =>
      prev.includes(unitId) ? prev.filter((id) => id !== unitId) : [...prev, unitId]
    );
  };

  const handleCreateReservation = (e) => {
    e.preventDefault();
    try {
      const created = createReservation(
        {
          customerName,
          customerPhone,
          startDate,
          endDate,
          unitIds: selectedUnitIds,
          status: resStatus,
          notes,
        },
        activeProfile
      );
      refresh();
      notify(`Reserva ${created.code} registrada (${RESERVATION_STATUS_META[created.status].label}).`);
      setModalOpen(false);
      setCustomerName('');
      setCustomerPhone('');
      setSelectedUnitIds([]);
      setNotes('');
    } catch (err) {
      notify(err.message, 'error');
    }
  };

  const handleConfirmPending = (resId) => {
    try {
      const updated = confirmReservation(resId, activeProfile);
      refresh();
      notify(`Reserva ${updated.code} confirmada y unidades bloqueadas.`);
    } catch (err) {
      notify(err.message, 'error');
    }
  };

  const handleCancel = () => {
    if (!confirmCancel) return;
    try {
      const updated = cancelReservation(confirmCancel.id, activeProfile);
      refresh();
      notify(`Reserva ${updated.code} cancelada.`, 'info');
    } catch (err) {
      notify(err.message, 'error');
    }
  };

  const handleConvert = (deliverNow) => {
    if (!confirmConvert) return;
    try {
      const rental = convertReservationToRental(
        confirmConvert.id,
        { deliverNow },
        activeProfile
      );
      refresh();
      notify(
        deliverNow
          ? `Reserva convertida y entregada como alquiler ${rental.code}.`
          : `Reserva convertida en alquiler ${rental.code} (por entregar).`
      );
      setConfirmConvert(null);
      if (deliverNow) navigate('/alquileres');
    } catch (err) {
      notify(err.message, 'error');
    }
  };

  const filteredReservations = useMemo(() => {
    const q = query.trim().toLowerCase();
    return reservations
      .filter((r) => (statusFilter ? r.status === statusFilter : true))
      .filter((r) => {
        if (!q) return true;
        return (
          r.code.toLowerCase().includes(q) ||
          r.customerName.toLowerCase().includes(q) ||
          r.customerPhone.toLowerCase().includes(q)
        );
      })
      .sort((a, b) => (a.createdAt > b.createdAt ? -1 : 1));
  }, [reservations, statusFilter, query]);

  return (
    <div className="space-y-6">
      <div data-tour="reservations-header" className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Reservas</h1>
          <p className="mt-1 text-sm text-slate-500">
            Las reservas confirmadas bloquean las unidades físicas en el calendario sin iniciar el alquiler hasta la entrega física.
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            setSelectedUnitIds([]);
            setUnitSearch('');
            setModalOpen(true);
          }}
          className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-indigo-700"
        >
          <Plus className="h-4 w-4" />
          Nueva reserva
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
            placeholder="Buscar por código, cliente o teléfono..."
            className="w-full rounded-lg border border-slate-300 py-2 pl-9 pr-3 text-sm"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
        >
          <option value="">Todos los estados</option>
          {Object.entries(RESERVATION_STATUS_META).map(([k, m]) => (
            <option key={k} value={k}>
              {m.label}
            </option>
          ))}
        </select>
      </div>

      {/* Reservations List */}
      {filteredReservations.length === 0 ? (
        <EmptyState
          icon={CalendarClock}
          title="No hay reservas que coincidan"
          description="Crea una nueva reserva o limpia los filtros."
        />
      ) : (
        <div className="space-y-3">
          {filteredReservations.map((res) => {
            const resUnits = res.unitIds
              .map((id) => {
                const u = units.find((item) => item.id === id);
                const m = u ? models.find((mod) => mod.id === u.modelId) : null;
                return u ? { ...u, modelName: m?.name || '—' } : null;
              })
              .filter(Boolean);

            return (
              <div
                key={res.id}
                className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm"
              >
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2.5">
                      <span className="font-mono text-xs font-bold text-indigo-700 bg-indigo-50 px-2 py-0.5 rounded">
                        {res.code}
                      </span>
                      <h3 className="text-base font-bold text-slate-900">{res.customerName}</h3>
                      <span className="text-xs text-slate-500">Tel: {res.customerPhone}</span>
                      <ReservationStatusBadge status={res.status} />
                    </div>
                    <p className="text-xs text-slate-600">
                      Periodo: <strong>{formatDateDisplay(res.startDate)}</strong> al{' '}
                      <strong>{formatDateDisplay(res.endDate)}</strong>
                      {res.notes ? ` · ${res.notes}` : ''}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {res.status === RESERVATION_STATUS.PENDING && (
                      <button
                        type="button"
                        onClick={() => handleConfirmPending(res.id)}
                        className="inline-flex items-center gap-1 rounded-lg bg-sky-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-sky-700"
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" /> Confirmar
                      </button>
                    )}

                    {res.status === RESERVATION_STATUS.CONFIRMED && (
                      <button
                        type="button"
                        onClick={() => setConfirmConvert(res)}
                        className="inline-flex items-center gap-1 rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-indigo-700"
                      >
                        <ArrowRightCircle className="h-3.5 w-3.5" /> Convertir a alquiler
                      </button>
                    )}

                    {(res.status === RESERVATION_STATUS.PENDING ||
                      res.status === RESERVATION_STATUS.CONFIRMED) && (
                      <button
                        type="button"
                        onClick={() => setConfirmCancel(res)}
                        className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-100"
                      >
                        <XCircle className="h-3.5 w-3.5" /> Cancelar
                      </button>
                    )}
                  </div>
                </div>

                <div className="mt-3 flex flex-wrap gap-2 border-t border-slate-100 pt-3">
                  {resUnits.map((u) => (
                    <span
                      key={u.id}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs"
                    >
                      <span className="font-mono font-bold text-slate-800">{u.code}</span>
                      <span className="text-slate-600">
                        {u.modelName} ({u.size})
                      </span>
                    </span>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Create Reservation Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Registrar nueva reserva"
        subtitle="Selecciona el periodo y las unidades físicas disponibles."
        size="lg"
      >
        <form onSubmit={handleCreateReservation} className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold text-slate-700">Cliente *</label>
              <input
                type="text"
                required
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                placeholder="Nombre o institución"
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
                placeholder="999-000-000"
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
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700">
                Estado inicial
              </label>
              <select
                value={resStatus}
                onChange={(e) => setResStatus(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
              >
                <option value={RESERVATION_STATUS.CONFIRMED}>
                  Confirmada (bloquea fechas)
                </option>
                <option value={RESERVATION_STATUS.PENDING}>
                  Pendiente (no bloquea)
                </option>
              </select>
            </div>
          </div>

          {!dateValidation.valid && (
            <p className="text-xs font-semibold text-rose-600">{dateValidation.error}</p>
          )}

          {/* Unit Picker with real-time availability check */}
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-700">
                Unidades físicas ({selectedUnitIds.length} seleccionada(s))
              </span>
              <input
                type="text"
                value={unitSearch}
                onChange={(e) => setUnitSearch(e.target.value)}
                placeholder="Filtrar unidad o modelo..."
                className="rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-xs"
              />
            </div>

            <div className="max-h-56 space-y-1.5 overflow-y-auto pr-1">
              {selectableUnits.map(({ unit, model, avail }) => {
                const checked = selectedUnitIds.includes(unit.id);
                const disabled = resStatus === RESERVATION_STATUS.CONFIRMED && !avail.available;
                return (
                  <label
                    key={unit.id}
                    className={`flex items-center justify-between gap-3 rounded-lg border px-3 py-2 text-xs ${
                      checked
                        ? 'border-indigo-400 bg-indigo-50/70'
                        : disabled
                        ? 'border-slate-200 bg-slate-100 opacity-70'
                        : 'border-slate-200 bg-white hover:bg-slate-50 cursor-pointer'
                    }`}
                  >
                    <div className="flex items-center gap-2.5">
                      <input
                        type="checkbox"
                        disabled={disabled}
                        checked={checked}
                        onChange={() => toggleUnitSelection(unit.id)}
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
              placeholder="Notas del evento o detalles de talla..."
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>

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
              Guardar reserva
            </button>
          </div>
        </form>
      </Modal>

      {/* Convert Reservation to Rental Modal */}
      <Modal
        open={Boolean(confirmConvert)}
        onClose={() => setConfirmConvert(null)}
        title={`Convertir reserva ${confirmConvert?.code || ''} en alquiler`}
        subtitle="El alquiler solo pasa a estado 'Alquilado' cuando se registra la entrega física."
        size="sm"
      >
        <div className="space-y-4">
          <p className="text-sm text-slate-600">
            Cliente: <strong>{confirmConvert?.customerName}</strong> ({confirmConvert?.unitIds.length}{' '}
            unidad(es)). ¿Deseas registrar la entrega física en este momento o dejarlo preparado para entregar luego?
          </p>
          <div className="flex flex-col gap-2">
            <button
              type="button"
              onClick={() => handleConvert(true)}
              className="w-full rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700"
            >
              Convertir y registrar entrega física ahora
            </button>
            <button
              type="button"
              onClick={() => handleConvert(false)}
              className="w-full rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
            >
              Convertir y dejar "Por entregar"
            </button>
          </div>
        </div>
      </Modal>

      <ConfirmDialog
        open={Boolean(confirmCancel)}
        onClose={() => setConfirmCancel(null)}
        onConfirm={handleCancel}
        title="Cancelar reserva"
        message={`¿Seguro que deseas cancelar la reserva ${confirmCancel?.code} de ${confirmCancel?.customerName}? Las unidades quedarán liberadas en el calendario.`}
        confirmLabel="Sí, cancelar reserva"
        variant="danger"
      />
    </div>
  );
}
