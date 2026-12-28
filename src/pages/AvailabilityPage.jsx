import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  CalendarCheck,
  CheckCircle2,
  MapPin,
  Search,
  XCircle,
} from 'lucide-react';
import { UnitStateBadge } from '../components/ui/StatusBadge';
import { useVestia } from '../context/VestiaContext';
import { checkUnitAvailability, getUnitBlockingIntervals } from '../services/availabilityService';
import { addDays, formatDateDisplay, todayStr, validateDateRange } from '../utils/dateUtils';

export function AvailabilityPage() {
  const { models, units, categories, sizes, reservations, rentals, settings } = useVestia();
  const navigate = useNavigate();

  const [startDate, setStartDate] = useState(addDays(todayStr(), 1));
  const [endDate, setEndDate] = useState(addDays(todayStr(), 4));
  const [query, setQuery] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [sizeFilter, setSizeFilter] = useState('');
  const [onlyAvailable, setOnlyAvailable] = useState(false);

  const rangeValidation = useMemo(
    () => validateDateRange(startDate, endDate),
    [startDate, endDate]
  );

  const evaluatedUnits = useMemo(() => {
    const q = query.trim().toLowerCase();

    return units
      .filter((u) => u.active)
      .map((unit) => {
        const model = models.find((m) => m.id === unit.modelId);
        if (!model || !model.active) return null;

        if (categoryId && model.categoryId !== categoryId) return null;
        if (sizeFilter && unit.size !== sizeFilter) return null;
        if (q) {
          const matches =
            unit.code.toLowerCase().includes(q) ||
            model.name.toLowerCase().includes(q) ||
            (unit.location || '').toLowerCase().includes(q);
          if (!matches) return null;
        }

        const availability = rangeValidation.valid
          ? checkUnitAvailability(unit, startDate, endDate, {
              reservations,
              rentals,
              settings,
            })
          : { available: false, reason: rangeValidation.error, conflicts: [], nextAvailableDate: null };

        if (onlyAvailable && !availability.available) return null;

        const blocks = getUnitBlockingIntervals(unit, reservations, rentals, settings);
        const catName = categories.find((c) => c.id === model.categoryId)?.name || '—';

        return { unit, model, catName, availability, blocks };
      })
      .filter(Boolean);
  }, [
    units,
    models,
    categories,
    categoryId,
    sizeFilter,
    query,
    onlyAvailable,
    rangeValidation,
    startDate,
    endDate,
    reservations,
    rentals,
    settings,
  ]);

  const availableCount = evaluatedUnits.filter((e) => e.availability.available).length;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">
          Disponibilidad por fechas
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          Verifica si una unidad física puede comprometerse para un periodo futuro considerando alquileres, reservas confirmadas, lavandería, reparaciones y {settings.prepBufferDays} día(s) de preparación.
        </p>
      </div>

      {/* Period & Filter Controls */}
      <div data-tour="availability-controls" className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm space-y-4">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
          <div>
            <label className="block text-xs font-semibold text-slate-700">Fecha de salida</label>
            <input
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700">
              Fecha de devolución prevista
            </label>
            <input
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700">Buscar</label>
            <div className="relative mt-1">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Modelo o código..."
                className="w-full rounded-lg border border-slate-300 py-2 pl-9 pr-3 text-sm"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700">Categoría</label>
            <select
              value={categoryId}
              onChange={(e) => setCategoryId(e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
            >
              <option value="">Todas</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700">Talla</label>
            <select
              value={sizeFilter}
              onChange={(e) => setSizeFilter(e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
            >
              <option value="">Todas</option>
              {sizes.map((s) => (
                <option key={s.id} value={s.name}>
                  {s.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-3">
          <label className="inline-flex cursor-pointer items-center gap-2 text-sm font-medium text-slate-700">
            <input
              type="checkbox"
              checked={onlyAvailable}
              onChange={(e) => setOnlyAvailable(e.target.checked)}
              className="h-4 w-4 rounded border-slate-300 text-indigo-600"
            />
            Mostrar solo unidades disponibles para el periodo
          </label>

          {rangeValidation.valid ? (
            <span className="text-xs font-medium text-slate-600">
              Resultado: <strong className="text-emerald-700">{availableCount}</strong> disponible(s) de{' '}
              <strong>{evaluatedUnits.length}</strong> unidad(es) evaluadas
            </span>
          ) : (
            <span className="text-xs font-semibold text-rose-600">{rangeValidation.error}</span>
          )}
        </div>
      </div>

      {/* Availability Table */}
      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-slate-200 text-sm">
            <thead className="bg-slate-50 text-left text-xs font-semibold uppercase tracking-wider text-slate-500">
              <tr>
                <th className="px-5 py-3">Unidad / Modelo</th>
                <th className="px-5 py-3">Talla y Ubicación</th>
                <th className="px-5 py-3">1. Estado operativo actual</th>
                <th className="px-5 py-3">2. Disponibilidad en periodo</th>
                <th className="px-5 py-3">Próxima fecha libre</th>
                <th className="px-5 py-3 text-right">Acción</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 bg-white">
              {evaluatedUnits.map(({ unit, model, catName, availability }) => (
                <tr key={unit.id} className="hover:bg-slate-50/70">
                  <td className="px-5 py-3.5">
                    <div className="flex items-center gap-2.5">
                      <span className="font-mono text-xs font-bold text-slate-900">
                        {unit.code}
                      </span>
                      <div>
                        <p className="font-semibold text-slate-900">{model.name}</p>
                        <p className="text-xs text-slate-500">{catName}</p>
                      </div>
                    </div>
                  </td>
                  <td className="whitespace-nowrap px-5 py-3.5 text-xs">
                    <p className="font-semibold text-slate-800">Talla {unit.size}</p>
                    <p className="inline-flex items-center gap-1 text-slate-500">
                      <MapPin className="h-3 w-3" /> {unit.location}
                    </p>
                  </td>
                  <td className="whitespace-nowrap px-5 py-3.5">
                    <UnitStateBadge state={unit.operationalState} />
                  </td>
                  <td className="px-5 py-3.5">
                    {availability.available ? (
                      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700">
                        <CheckCircle2 className="h-4 w-4 shrink-0" />
                        Disponible ({formatDateDisplay(startDate)} – {formatDateDisplay(endDate)})
                      </span>
                    ) : (
                      <div className="flex items-start gap-1.5 text-xs text-rose-700">
                        <XCircle className="mt-0.5 h-4 w-4 shrink-0" />
                        <span>{availability.reason}</span>
                      </div>
                    )}
                  </td>
                  <td className="whitespace-nowrap px-5 py-3.5 text-xs font-medium text-slate-700">
                    {availability.nextAvailableDate
                      ? formatDateDisplay(availability.nextAvailableDate)
                      : 'Requiere finalizar tarea'}
                  </td>
                  <td className="whitespace-nowrap px-5 py-3.5 text-right">
                    {availability.available && rangeValidation.valid ? (
                      <button
                        type="button"
                        onClick={() =>
                          navigate(
                            `/reservas?unit=${unit.id}&start=${startDate}&end=${endDate}`
                          )
                        }
                        className="inline-flex items-center gap-1 rounded-lg bg-indigo-50 px-2.5 py-1.5 text-xs font-semibold text-indigo-700 hover:bg-indigo-100"
                      >
                        <CalendarCheck className="h-3.5 w-3.5" /> Reservar
                      </button>
                    ) : (
                      <span className="text-xs text-slate-400">No elegible</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
