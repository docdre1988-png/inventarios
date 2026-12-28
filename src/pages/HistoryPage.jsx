import React, { useMemo, useState } from 'react';
import { History, RotateCcw, Search } from 'lucide-react';
import { EmptyState } from '../components/ui/EmptyState';
import { UnitStateBadge } from '../components/ui/StatusBadge';
import { useVestia } from '../context/VestiaContext';
import { MOVEMENT_TYPE_LABELS } from '../domain/constants';
import { formatDateTimeDisplay } from '../utils/dateUtils';

export function HistoryPage() {
  const { movements, models } = useVestia();
  const [query, setQuery] = useState('');
  const [typeFilter, setTypeFilter] = useState('');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return movements.filter((mov) => {
      if (typeFilter && mov.movementType !== typeFilter) return false;
      if (!q) return true;
      const modelName = models.find((m) => m.id === mov.modelId)?.name || '';
      return (
        (mov.unitCode || '').toLowerCase().includes(q) ||
        modelName.toLowerCase().includes(q) ||
        (mov.actor || '').toLowerCase().includes(q) ||
        (mov.notes || '').toLowerCase().includes(q)
      );
    });
  }, [movements, models, query, typeFilter]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">
          Historial de movimientos
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          Registro inmutable de todas las operaciones realizadas sobre cada unidad física.
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
        <div className="relative flex-1 min-w-[220px]">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Buscar por código de unidad, modelo, responsable o nota..."
            className="w-full rounded-lg border border-slate-300 py-2 pl-9 pr-3 text-sm"
          />
        </div>

        <select
          value={typeFilter}
          onChange={(e) => setTypeFilter(e.target.value)}
          className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
        >
          <option value="">Todos los movimientos</option>
          {Object.entries(MOVEMENT_TYPE_LABELS).map(([k, label]) => (
            <option key={k} value={k}>
              {label}
            </option>
          ))}
        </select>

        <button
          type="button"
          onClick={() => {
            setQuery('');
            setTypeFilter('');
          }}
          className="rounded-lg border border-slate-300 p-2 text-slate-600 hover:bg-slate-50"
          title="Limpiar filtros"
        >
          <RotateCcw className="h-4 w-4" />
        </button>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon={History}
          title="No hay movimientos que coincidan"
          description="Ajusta la búsqueda o los filtros."
        />
      ) : (
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200 text-sm">
              <thead className="bg-slate-50 text-left text-xs font-semibold uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-5 py-3">Fecha y hora</th>
                  <th className="px-5 py-3">Unidad / Modelo</th>
                  <th className="px-5 py-3">Tipo de movimiento</th>
                  <th className="px-5 py-3">Estado anterior</th>
                  <th className="px-5 py-3">Estado nuevo</th>
                  <th className="px-5 py-3">Responsable</th>
                  <th className="px-5 py-3">Observaciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 bg-white">
                {filtered.map((mov) => {
                  const modelName = models.find((m) => m.id === mov.modelId)?.name || '—';
                  return (
                    <tr key={mov.id} className="hover:bg-slate-50/70">
                      <td className="whitespace-nowrap px-5 py-3 text-xs text-slate-500">
                        {formatDateTimeDisplay(mov.timestamp)}
                      </td>
                      <td className="whitespace-nowrap px-5 py-3">
                        <span className="font-mono text-xs font-bold text-slate-900">
                          {mov.unitCode}
                        </span>
                        <p className="text-xs text-slate-500">{modelName}</p>
                      </td>
                      <td className="whitespace-nowrap px-5 py-3 text-xs font-semibold text-slate-800">
                        {MOVEMENT_TYPE_LABELS[mov.movementType] || mov.movementType}
                      </td>
                      <td className="whitespace-nowrap px-5 py-3">
                        {mov.previousState ? (
                          <UnitStateBadge state={mov.previousState} />
                        ) : (
                          <span className="text-xs text-slate-400">—</span>
                        )}
                      </td>
                      <td className="whitespace-nowrap px-5 py-3">
                        <UnitStateBadge state={mov.newState} />
                      </td>
                      <td className="whitespace-nowrap px-5 py-3 text-xs text-slate-700">
                        {mov.actor}
                      </td>
                      <td className="max-w-sm px-5 py-3 text-xs text-slate-600">
                        {mov.notes || '—'}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
