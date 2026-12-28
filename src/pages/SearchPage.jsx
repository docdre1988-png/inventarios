import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  Calendar,
  CalendarCheck,
  CheckCircle2,
  MapPin,
  RotateCcw,
  Search,
  XCircle,
} from 'lucide-react';
import { EmptyState } from '../components/ui/EmptyState';
import { UnitStateBadge } from '../components/ui/StatusBadge';
import { useVestia } from '../context/VestiaContext';
import { getModelAvailabilitySummary } from '../services/availabilityService';
import { addDays, formatDateDisplay, todayStr, validateDateRange } from '../utils/dateUtils';

export function SearchPage() {
  const { models, units, categories, subcategories, reservations, rentals, settings } = useVestia();
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();

  const [query, setQuery] = useState(searchParams.get('q') || '');
  const [categoryId, setCategoryId] = useState('');
  const [subcategoryId, setSubcategoryId] = useState('');
  const [useDateFilter, setUseDateFilter] = useState(false);
  const [startDate, setStartDate] = useState(todayStr());
  const [endDate, setEndDate] = useState(addDays(todayStr(), 3));

  useEffect(() => {
    const qParam = searchParams.get('q') || '';
    setQuery(qParam);
  }, [searchParams]);

  const dateValidation = useMemo(() => {
    if (!useDateFilter) return { valid: true, error: null };
    return validateDateRange(startDate, endDate);
  }, [useDateFilter, startDate, endDate]);

  const availableSubcategories = useMemo(() => {
    if (!categoryId) return subcategories;
    return subcategories.filter((s) => s.categoryId === categoryId);
  }, [subcategories, categoryId]);

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();

    return models
      .filter((m) => m.active)
      .filter((m) => {
        if (categoryId && m.categoryId !== categoryId) return false;
        if (subcategoryId && m.subcategoryId !== subcategoryId) return false;
        if (!q) return true;

        const modelUnits = units.filter((u) => u.modelId === m.id && u.active);
        const cat = categories.find((c) => c.id === m.categoryId)?.name || '';
        const sub = subcategories.find((s) => s.id === m.subcategoryId)?.name || '';

        const matchesModel =
          m.name.toLowerCase().includes(q) ||
          (m.description || '').toLowerCase().includes(q) ||
          (m.codePrefix || '').toLowerCase().includes(q) ||
          cat.toLowerCase().includes(q) ||
          sub.toLowerCase().includes(q);

        const matchesUnit = modelUnits.some(
          (u) =>
            u.code.toLowerCase().includes(q) ||
            u.size.toLowerCase().includes(q) ||
            (u.location || '').toLowerCase().includes(q)
        );

        return matchesModel || matchesUnit;
      })
      .map((model) => {
        const summary = getModelAvailabilitySummary(model.id, units, {
          startDate: useDateFilter && dateValidation.valid ? startDate : null,
          endDate: useDateFilter && dateValidation.valid ? endDate : null,
          reservations,
          rentals,
          settings,
        });
        const catName = categories.find((c) => c.id === model.categoryId)?.name || 'Sin categoría';
        const subName = subcategories.find((s) => s.id === model.subcategoryId)?.name || '';
        return { model, summary, catName, subName };
      });
  }, [
    models,
    units,
    categories,
    subcategories,
    query,
    categoryId,
    subcategoryId,
    useDateFilter,
    dateValidation.valid,
    startDate,
    endDate,
    reservations,
    rentals,
    settings,
  ]);

  const resetFilters = () => {
    setQuery('');
    setCategoryId('');
    setSubcategoryId('');
    setUseDateFilter(false);
    setSearchParams({});
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">
          Buscador rápido de vestuarios
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          Consulta qué modelos existen, sus unidades físicas, ubicación y disponibilidad por fechas.
        </p>
      </div>

      {/* Filter Panel */}
      <div data-tour="search-filters" className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm space-y-4">
        <div className="grid grid-cols-1 gap-3 md:grid-cols-12">
          <div className="relative md:col-span-5">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Personaje, vestuario o código (ej. Blancanieves, BLN-001)..."
              className="w-full rounded-lg border border-slate-300 py-2 pl-9 pr-3 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            />
          </div>

          <div className="md:col-span-3">
            <select
              value={categoryId}
              onChange={(e) => {
                setCategoryId(e.target.value);
                setSubcategoryId('');
              }}
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
            >
              <option value="">Todas las categorías</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-3">
            <select
              value={subcategoryId}
              onChange={(e) => setSubcategoryId(e.target.value)}
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
            >
              <option value="">Todas las subcategorías</option>
              {availableSubcategories.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-1 flex justify-end">
            <button
              type="button"
              onClick={resetFilters}
              className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
              title="Restablecer filtros"
            >
              <RotateCcw className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Optional Date Period Consultation */}
        <div className="flex flex-wrap items-center gap-4 border-t border-slate-100 pt-3">
          <label className="inline-flex cursor-pointer items-center gap-2 text-sm font-medium text-slate-700">
            <input
              type="checkbox"
              checked={useDateFilter}
              onChange={(e) => setUseDateFilter(e.target.checked)}
              className="h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
            />
            <Calendar className="h-4 w-4 text-indigo-600" />
            Consultar disponibilidad para fechas específicas
          </label>

          {useDateFilter && (
            <div className="flex flex-wrap items-center gap-3">
              <div className="flex items-center gap-2">
                <span className="text-xs font-medium text-slate-500">Salida:</span>
                <input
                  type="date"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  className="rounded-lg border border-slate-300 px-2.5 py-1.5 text-sm"
                />
              </div>
              <div className="flex items-center gap-2">
                <span className="text-xs font-medium text-slate-500">Devolución:</span>
                <input
                  type="date"
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                  className="rounded-lg border border-slate-300 px-2.5 py-1.5 text-sm"
                />
              </div>
              {!dateValidation.valid && (
                <span className="text-xs font-medium text-rose-600">{dateValidation.error}</span>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Results */}
      {results.length === 0 ? (
        <EmptyState
          icon={Search}
          title="No se encontraron vestuarios"
          description="Prueba con otro nombre, código de unidad o limpia los filtros activos."
          action={
            <button
              type="button"
              onClick={resetFilters}
              className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700"
            >
              Limpiar filtros
            </button>
          }
        />
      ) : (
        <div className="grid grid-cols-1 gap-5 xl:grid-cols-2">
          {results.map(({ model, summary, catName, subName }) => (
            <div
              key={model.id}
              className="flex flex-col overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm"
            >
              <div className="flex flex-col gap-4 p-4 sm:flex-row">
                <img
                  src={model.photos?.[0]}
                  alt={model.name}
                  className="h-32 w-full rounded-lg border border-slate-200 object-cover sm:w-40 shrink-0 bg-slate-100"
                />
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <span className="text-xs font-semibold text-indigo-600">
                        {catName}
                        {subName ? ` · ${subName}` : ''}
                      </span>
                      <h3 className="text-lg font-bold text-slate-900">{model.name}</h3>
                    </div>
                    <span
                      className={`rounded-full border px-2.5 py-0.5 text-xs font-semibold ${
                        summary.availableCount > 0
                          ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                          : 'border-rose-200 bg-rose-50 text-rose-700'
                      }`}
                    >
                      {summary.availableCount} / {summary.totalUnits} disponibles
                    </span>
                  </div>

                  <p className="mt-1 line-clamp-2 text-xs text-slate-500">{model.description}</p>

                  {/* Sizes summary */}
                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {summary.sizes.map((sz) => (
                      <span
                        key={sz.size}
                        className={`rounded-md border px-2 py-0.5 text-xs font-medium ${
                          sz.available > 0
                            ? 'border-slate-200 bg-slate-50 text-slate-700'
                            : 'border-slate-200 bg-slate-100 text-slate-400 line-through'
                        }`}
                      >
                        {sz.size}: {sz.available}/{sz.total}
                      </span>
                    ))}
                  </div>

                  <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
                    <span>
                      Próxima disponibilidad:{' '}
                      <strong className="text-slate-800">
                        {summary.earliestNextAvailable
                          ? formatDateDisplay(summary.earliestNextAvailable)
                          : 'Sin fecha estimada'}
                      </strong>
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        navigate(
                          useDateFilter && dateValidation.valid
                            ? `/reservas?model=${model.id}&start=${startDate}&end=${endDate}`
                            : `/reservas?model=${model.id}`
                        )
                      }
                      className="inline-flex items-center gap-1 font-semibold text-indigo-600 hover:text-indigo-700"
                    >
                      <CalendarCheck className="h-3.5 w-3.5" />
                      Reservar unidad
                    </button>
                  </div>
                </div>
              </div>

              {/* Unit-level breakdown */}
              <div className="border-t border-slate-100 bg-slate-50/70 px-4 py-3">
                <p className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                  Unidades físicas ({summary.evaluatedUnits.length})
                </p>
                <div className="space-y-1.5">
                  {summary.evaluatedUnits.map(({ unit, available, reason, nextAvailableDate }) => (
                    <div
                      key={unit.id}
                      className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-200/80 bg-white px-3 py-2 text-xs"
                    >
                      <div className="flex flex-wrap items-center gap-2.5">
                        <span className="font-mono font-semibold text-slate-900">{unit.code}</span>
                        <span className="rounded bg-slate-100 px-1.5 py-0.5 font-medium text-slate-700">
                          Talla {unit.size}
                        </span>
                        <span className="inline-flex items-center gap-1 text-slate-500">
                          <MapPin className="h-3 w-3" />
                          {unit.location}
                        </span>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        <UnitStateBadge state={unit.operationalState} />
                        {useDateFilter && dateValidation.valid && (
                          <span
                            className={`inline-flex items-center gap-1 font-medium ${
                              available ? 'text-emerald-700' : 'text-rose-700'
                            }`}
                            title={reason}
                          >
                            {available ? (
                              <>
                                <CheckCircle2 className="h-3.5 w-3.5" /> Libre en fechas
                              </>
                            ) : (
                              <>
                                <XCircle className="h-3.5 w-3.5" /> {reason}
                              </>
                            )}
                          </span>
                        )}
                        {!useDateFilter && !available && nextAvailableDate && (
                          <span className="text-[11px] text-slate-500">
                            Libre aprox: {formatDateDisplay(nextAvailableDate)}
                          </span>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
