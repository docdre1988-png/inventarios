import React, { useMemo, useState } from 'react';
import { CheckCircle2, Play, Plus, Wrench } from 'lucide-react';
import { ConfirmDialog } from '../components/ui/ConfirmDialog';
import { EmptyState } from '../components/ui/EmptyState';
import { Modal } from '../components/ui/Modal';
import { TaskStatusBadge } from '../components/ui/StatusBadge';
import { useVestia } from '../context/VestiaContext';
import { TASK_STATUS, TASK_STATUS_META, UNIT_STATES } from '../domain/constants';
import { createRepairRecord, updateRepairStatus } from '../services/operationsService';
import { formatDateTimeDisplay } from '../utils/dateUtils';

export function RepairsPage() {
  const { repairs, units, models, activeProfile, refresh, notify } = useVestia();
  const [statusFilter, setStatusFilter] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [unitId, setUnitId] = useState('');
  const [reason, setReason] = useState('');
  const [assignedTo, setAssignedTo] = useState(activeProfile.staffName);
  const [notes, setNotes] = useState('');
  const [confirmComplete, setConfirmComplete] = useState(null);

  const eligibleUnits = useMemo(() => {
    return units.filter(
      (u) => u.active && u.operationalState !== UNIT_STATES.RENTED && u.operationalState !== UNIT_STATES.REPAIR
    );
  }, [units]);

  const filtered = useMemo(() => {
    return repairs
      .filter((r) => (statusFilter ? r.status === statusFilter : true))
      .sort((a, b) => (a.entryDate > b.entryDate ? -1 : 1));
  }, [repairs, statusFilter]);

  const handleCreate = (e) => {
    e.preventDefault();
    try {
      createRepairRecord({ unitId, reason, assignedTo, notes }, activeProfile);
      refresh();
      notify('Unidad ingresada a reparación.');
      setModalOpen(false);
      setReason('');
      setNotes('');
    } catch (err) {
      notify(err.message, 'error');
    }
  };

  const handleUpdateStatus = (recordId, nextStatus) => {
    try {
      updateRepairStatus(recordId, nextStatus, activeProfile);
      refresh();
      notify(
        nextStatus === TASK_STATUS.COMPLETED
          ? 'Reparación finalizada. Estado de la unidad actualizado.'
          : 'Estado de reparación actualizado.'
      );
    } catch (err) {
      notify(err.message, 'error');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Reparaciones</h1>
          <p className="mt-1 text-sm text-slate-500">
            Registro de arreglos de costura, cierres, bordados y accesorios dañados.
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            setUnitId(eligibleUnits[0]?.id || '');
            setAssignedTo(activeProfile.staffName);
            setModalOpen(true);
          }}
          className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-indigo-700"
        >
          <Plus className="h-4 w-4" /> Registrar reparación
        </button>
      </div>

      <div className="flex items-center gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
        >
          <option value="">Todos los estados</option>
          {Object.entries(TASK_STATUS_META).map(([k, m]) => (
            <option key={k} value={k}>
              {m.label}
            </option>
          ))}
        </select>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon={Wrench}
          title="No hay reparaciones registradas"
          description="Las prendas que requieran costura o arreglo aparecerán aquí."
        />
      ) : (
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200 text-sm">
              <thead className="bg-slate-50 text-left text-xs font-semibold uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-5 py-3">Unidad / Modelo</th>
                  <th className="px-5 py-3">Motivo</th>
                  <th className="px-5 py-3">Fecha ingreso</th>
                  <th className="px-5 py-3">Responsable</th>
                  <th className="px-5 py-3">Estado</th>
                  <th className="px-5 py-3">Finalización</th>
                  <th className="px-5 py-3 text-right">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 bg-white">
                {filtered.map((rec) => {
                  const unit = units.find((u) => u.id === rec.unitId);
                  const model = unit ? models.find((m) => m.id === unit.modelId) : null;
                  return (
                    <tr key={rec.id} className="hover:bg-slate-50/70">
                      <td className="px-5 py-3.5">
                        <span className="font-mono text-xs font-bold text-slate-900">
                          {unit?.code || rec.unitId}
                        </span>
                        <p className="text-xs text-slate-500">
                          {model?.name || '—'} · Talla {unit?.size || '—'}
                        </p>
                      </td>
                      <td className="max-w-xs px-5 py-3.5 text-xs font-medium text-slate-800">
                        {rec.reason}
                        {rec.notes && <p className="mt-0.5 font-normal text-slate-500">{rec.notes}</p>}
                      </td>
                      <td className="whitespace-nowrap px-5 py-3.5 text-xs text-slate-600">
                        {formatDateTimeDisplay(rec.entryDate)}
                      </td>
                      <td className="whitespace-nowrap px-5 py-3.5 text-xs text-slate-700">
                        {rec.assignedTo}
                      </td>
                      <td className="whitespace-nowrap px-5 py-3.5">
                        <TaskStatusBadge status={rec.status} />
                      </td>
                      <td className="whitespace-nowrap px-5 py-3.5 text-xs text-slate-500">
                        {rec.completedAt ? formatDateTimeDisplay(rec.completedAt) : '—'}
                      </td>
                      <td className="whitespace-nowrap px-5 py-3.5 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          {rec.status === TASK_STATUS.PENDING && (
                            <button
                              type="button"
                              onClick={() => handleUpdateStatus(rec.id, TASK_STATUS.IN_PROGRESS)}
                              className="inline-flex items-center gap-1 rounded-lg border border-sky-200 bg-sky-50 px-2.5 py-1 text-xs font-semibold text-sky-700 hover:bg-sky-100"
                            >
                              <Play className="h-3 w-3" /> Iniciar
                            </button>
                          )}
                          {rec.status !== TASK_STATUS.COMPLETED && (
                            <button
                              type="button"
                              onClick={() => setConfirmComplete(rec)}
                              className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-2.5 py-1 text-xs font-semibold text-white hover:bg-emerald-700"
                            >
                              <CheckCircle2 className="h-3.5 w-3.5" /> Terminar
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Registrar reparación"
        size="md"
      >
        <form onSubmit={handleCreate} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700">Unidad física *</label>
            <select
              required
              value={unitId}
              onChange={(e) => setUnitId(e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
            >
              {eligibleUnits.map((u) => {
                const m = models.find((mod) => mod.id === u.modelId);
                return (
                  <option key={u.id} value={u.id}>
                    {u.code} — {m?.name || ''} ({u.size})
                  </option>
                );
              })}
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700">Motivo *</label>
            <input
              type="text"
              required
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="Ej. Cambio de cierre, refuerzo de costura..."
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700">Responsable</label>
            <input
              type="text"
              value={assignedTo}
              onChange={(e) => setAssignedTo(e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700">Observaciones</label>
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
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
              Registrar ingreso
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(confirmComplete)}
        onClose={() => setConfirmComplete(null)}
        onConfirm={() => handleUpdateStatus(confirmComplete.id, TASK_STATUS.COMPLETED)}
        title="Finalizar reparación"
        message="¿Confirmas que la reparación fue completada? La unidad solo volverá a 'Disponible' si no tiene lavandería pendiente ni reservas activas."
        confirmLabel="Marcar terminada"
      />
    </div>
  );
}
