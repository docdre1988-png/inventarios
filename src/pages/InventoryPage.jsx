import React, { useMemo, useState } from 'react';
import {
  ChevronDown,
  ChevronRight,
  Edit3,
  History,
  ImagePlus,
  MapPin,
  Plus,
  Power,
  RotateCcw,
  Search,
  Shirt,
  Trash2,
} from 'lucide-react';
import { ConfirmDialog } from '../components/ui/ConfirmDialog';
import { EmptyState } from '../components/ui/EmptyState';
import { Modal } from '../components/ui/Modal';
import { UnitStateBadge } from '../components/ui/StatusBadge';
import { useVestia } from '../context/VestiaContext';
import { MOVEMENT_TYPE_LABELS, UNIT_STATE_META, UNIT_STATES } from '../domain/constants';
import {
  addPhysicalUnitsToModel,
  createModelWithUnits,
  toggleModelActive,
  updateModel,
  updatePhysicalUnit,
} from '../services/inventoryService';
import { formatDateTimeDisplay } from '../utils/dateUtils';
import { deriveCodePrefix } from '../utils/idUtils';

export function InventoryPage() {
  const {
    models,
    units,
    categories,
    subcategories,
    sizes,
    movements,
    activeProfile,
    refresh,
    notify,
  } = useVestia();

  const [query, setQuery] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [subcategoryId, setSubcategoryId] = useState('');
  const [sizeFilter, setSizeFilter] = useState('');
  const [stateFilter, setStateFilter] = useState('');
  const [showInactive, setShowInactive] = useState(false);
  const [expandedModels, setExpandedModels] = useState(() => new Set());

  // Modals
  const [modelModalOpen, setModelModalOpen] = useState(false);
  const [editingModel, setEditingModel] = useState(null);
  const [addUnitModalModel, setAddUnitModalModel] = useState(null);
  const [editingUnit, setEditingUnit] = useState(null);
  const [historyUnit, setHistoryUnit] = useState(null);
  const [confirmToggleModel, setConfirmToggleModel] = useState(null);

  // Model Form State
  const [mName, setMName] = useState('');
  const [mPrefix, setMPrefix] = useState('');
  const [mCategoryId, setMCategoryId] = useState('');
  const [mSubcategoryId, setMSubcategoryId] = useState('');
  const [mDescription, setMDescription] = useState('');
  const [mNotes, setMNotes] = useState('');
  const [mPhoto, setMPhoto] = useState('');
  const [sizeBatches, setSizeBatches] = useState([{ size: 'S', quantity: 1, location: 'Colgador A-01' }]);

  // Add Unit Form State
  const [uSize, setUSize] = useState('M');
  const [uQty, setUQty] = useState(1);
  const [uLocation, setULocation] = useState('Almacén principal');
  const [uCustomCode, setUCustomCode] = useState('');
  const [uNotes, setUNotes] = useState('');

  // Edit Unit Form State
  const [euCode, setEuCode] = useState('');
  const [euSize, setEuSize] = useState('');
  const [euLocation, setEuLocation] = useState('');
  const [euNotes, setEuNotes] = useState('');

  const toggleExpand = (modelId) => {
    setExpandedModels((prev) => {
      const next = new Set(prev);
      if (next.has(modelId)) next.delete(modelId);
      else next.add(modelId);
      return next;
    });
  };

  const openCreateModel = () => {
    setEditingModel(null);
    setMName('');
    setMPrefix('');
    setMCategoryId(categories[0]?.id || '');
    setMSubcategoryId('');
    setMDescription('');
    setMNotes('');
    setMPhoto('');
    setSizeBatches([
      { size: sizes[3]?.name || 'S', quantity: 1, location: 'Almacén principal' },
      { size: sizes[4]?.name || 'M', quantity: 1, location: 'Almacén principal' },
    ]);
    setModelModalOpen(true);
  };

  const openEditModel = (model) => {
    setEditingModel(model);
    setMName(model.name);
    setMPrefix(model.codePrefix || '');
    setMCategoryId(model.categoryId);
    setMSubcategoryId(model.subcategoryId || '');
    setMDescription(model.description || '');
    setMNotes(model.notes || '');
    setMPhoto(model.photos?.[0] || '');
    setModelModalOpen(true);
  };

  const handlePhotoUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setMPhoto(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSaveModel = (e) => {
    e.preventDefault();
    try {
      if (editingModel) {
        updateModel(editingModel.id, {
          name: mName,
          categoryId: mCategoryId,
          subcategoryId: mSubcategoryId,
          description: mDescription,
          notes: mNotes,
          photos: mPhoto ? [mPhoto] : undefined,
        });
        notify(`Modelo "${mName}" actualizado.`);
      } else {
        const { model, createdUnits } = createModelWithUnits(
          {
            name: mName,
            codePrefix: mPrefix || deriveCodePrefix(mName),
            categoryId: mCategoryId,
            subcategoryId: mSubcategoryId,
            description: mDescription,
            notes: mNotes,
            photos: mPhoto ? [mPhoto] : [],
            sizeBatches,
          },
          activeProfile
        );
        notify(`Modelo "${model.name}" creado con ${createdUnits.length} unidad(es) física(s).`);
        setExpandedModels((prev) => new Set(prev).add(model.id));
      }
      refresh();
      setModelModalOpen(false);
    } catch (err) {
      notify(err.message, 'error');
    }
  };

  const openAddUnit = (model) => {
    setAddUnitModalModel(model);
    setUSize(sizes[0]?.name || 'M');
    setUQty(1);
    setULocation('Almacén principal');
    setUCustomCode('');
    setUNotes('');
  };

  const handleAddUnits = (e) => {
    e.preventDefault();
    if (!addUnitModalModel) return;
    try {
      const created = addPhysicalUnitsToModel(
        addUnitModalModel.id,
        {
          size: uSize,
          quantity: uQty,
          location: uLocation,
          customCode: uCustomCode,
          notes: uNotes,
        },
        activeProfile
      );
      refresh();
      notify(`${created.length} unidad(es) agregada(s) a ${addUnitModalModel.name}.`);
      setExpandedModels((prev) => new Set(prev).add(addUnitModalModel.id));
      setAddUnitModalModel(null);
    } catch (err) {
      notify(err.message, 'error');
    }
  };

  const openEditUnit = (unit) => {
    setEditingUnit(unit);
    setEuCode(unit.code);
    setEuSize(unit.size);
    setEuLocation(unit.location);
    setEuNotes(unit.notes || '');
  };

  const handleSaveUnit = (e) => {
    e.preventDefault();
    if (!editingUnit) return;
    try {
      updatePhysicalUnit(
        editingUnit.id,
        { code: euCode, size: euSize, location: euLocation, notes: euNotes },
        activeProfile
      );
      refresh();
      notify(`Unidad ${euCode} actualizada sin perder su historial.`);
      setEditingUnit(null);
    } catch (err) {
      notify(err.message, 'error');
    }
  };

  const handleConfirmToggleModel = () => {
    if (!confirmToggleModel) return;
    try {
      toggleModelActive(confirmToggleModel.id, !confirmToggleModel.active);
      refresh();
      notify(
        confirmToggleModel.active
          ? `Modelo "${confirmToggleModel.name}" desactivado.`
          : `Modelo "${confirmToggleModel.name}" reactivado.`
      );
    } catch (err) {
      notify(err.message, 'error');
    }
  };

  const filteredModels = useMemo(() => {
    const q = query.trim().toLowerCase();
    return models
      .filter((m) => (showInactive ? true : m.active))
      .filter((m) => {
        if (categoryId && m.categoryId !== categoryId) return false;
        if (subcategoryId && m.subcategoryId !== subcategoryId) return false;

        const modelUnits = units.filter((u) => u.modelId === m.id && u.active);
        if (sizeFilter && !modelUnits.some((u) => u.size === sizeFilter)) return false;
        if (stateFilter && !modelUnits.some((u) => u.operationalState === stateFilter)) return false;

        if (!q) return true;
        return (
          m.name.toLowerCase().includes(q) ||
          (m.codePrefix || '').toLowerCase().includes(q) ||
          modelUnits.some((u) => u.code.toLowerCase().includes(q))
        );
      });
  }, [models, units, showInactive, categoryId, subcategoryId, sizeFilter, stateFilter, query]);

  const modelSubcategories = useMemo(
    () => subcategories.filter((s) => s.categoryId === mCategoryId),
    [subcategories, mCategoryId]
  );

  const unitHistoryList = useMemo(() => {
    if (!historyUnit) return [];
    return movements.filter((m) => m.unitId === historyUnit.id);
  }, [historyUnit, movements]);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div data-tour="inventory-header" className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Inventario: Vestuarios y unidades físicas
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Cada modelo agrupa múltiples unidades físicas individuales con su propia talla, ubicación e historial.
          </p>
        </div>
        <button
          type="button"
          onClick={openCreateModel}
          className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-indigo-700"
        >
          <Plus className="h-4 w-4" />
          Registrar modelo y unidades
        </button>
      </div>

      {/* Filters */}
      <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-6">
          <div className="relative lg:col-span-2">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Buscar modelo o código de unidad..."
              className="w-full rounded-lg border border-slate-300 py-2 pl-9 pr-3 text-sm focus:border-indigo-500 focus:outline-none"
            />
          </div>

          <select
            value={categoryId}
            onChange={(e) => {
              setCategoryId(e.target.value);
              setSubcategoryId('');
            }}
            className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
          >
            <option value="">Categoría (todas)</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>

          <select
            value={sizeFilter}
            onChange={(e) => setSizeFilter(e.target.value)}
            className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
          >
            <option value="">Talla (todas)</option>
            {sizes.map((s) => (
              <option key={s.id} value={s.name}>
                {s.name}
              </option>
            ))}
          </select>

          <select
            value={stateFilter}
            onChange={(e) => setStateFilter(e.target.value)}
            className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
          >
            <option value="">Estado (todos)</option>
            {Object.entries(UNIT_STATE_META).map(([key, meta]) => (
              <option key={key} value={key}>
                {meta.label}
              </option>
            ))}
          </select>

          <div className="flex items-center justify-between gap-2">
            <label className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 cursor-pointer">
              <input
                type="checkbox"
                checked={showInactive}
                onChange={(e) => setShowInactive(e.target.checked)}
                className="rounded border-slate-300 text-indigo-600"
              />
              Inactivos
            </label>
            <button
              type="button"
              onClick={() => {
                setQuery('');
                setCategoryId('');
                setSubcategoryId('');
                setSizeFilter('');
                setStateFilter('');
                setShowInactive(false);
              }}
              className="rounded-lg border border-slate-300 p-2 text-slate-600 hover:bg-slate-50"
              title="Limpiar filtros"
            >
              <RotateCcw className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Models List */}
      {filteredModels.length === 0 ? (
        <EmptyState
          icon={Shirt}
          title="No hay modelos que coincidan"
          description="Ajusta los filtros o registra un nuevo modelo de vestuario."
        />
      ) : (
        <div className="space-y-3">
          {filteredModels.map((model) => {
            const isExpanded = expandedModels.has(model.id);
            const cat = categories.find((c) => c.id === model.categoryId)?.name || 'Sin categoría';
            const sub = subcategories.find((s) => s.id === model.subcategoryId)?.name;
            const modelUnits = units
              .filter((u) => u.modelId === model.id && u.active)
              .filter((u) => (sizeFilter ? u.size === sizeFilter : true))
              .filter((u) => (stateFilter ? u.operationalState === stateFilter : true));

            const availableCount = modelUnits.filter(
              (u) => u.operationalState === UNIT_STATES.AVAILABLE
            ).length;

            return (
              <div
                key={model.id}
                className={`overflow-hidden rounded-xl border bg-white shadow-sm transition ${
                  model.active ? 'border-slate-200' : 'border-slate-200 opacity-70'
                }`}
              >
                {/* Model Header Row */}
                <div className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
                  <div className="flex items-start gap-3 min-w-0 flex-1 sm:items-center sm:gap-3.5">
                    <button
                      type="button"
                      onClick={() => toggleExpand(model.id)}
                      className="rounded-lg border border-slate-200 p-1.5 text-slate-500 hover:bg-slate-100"
                      aria-label="Expandir unidades"
                    >
                      {isExpanded ? (
                        <ChevronDown className="h-4 w-4" />
                      ) : (
                        <ChevronRight className="h-4 w-4" />
                      )}
                    </button>

                    <img
                      src={model.photos?.[0]}
                      alt={model.name}
                      className="h-14 w-14 rounded-lg border border-slate-200 object-cover shrink-0 bg-slate-100"
                    />

                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="text-base font-bold text-slate-900">{model.name}</h3>
                        <span className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[11px] font-semibold text-slate-600">
                          {model.codePrefix}
                        </span>
                        {!model.active && (
                          <span className="rounded-full bg-slate-200 px-2 py-0.5 text-[11px] font-semibold text-slate-700">
                            Inactivo
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-slate-500">
                        {cat}
                        {sub ? ` · ${sub}` : ''} — {model.description || 'Sin descripción'}
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-3">
                    <div className="text-right">
                      <p className="text-sm font-bold text-slate-900">
                        {availableCount} / {modelUnits.length}{' '}
                        <span className="text-xs font-normal text-slate-500">disponibles</span>
                      </p>
                      <button
                        type="button"
                        onClick={() => toggleExpand(model.id)}
                        className="text-xs font-medium text-indigo-600 hover:underline"
                      >
                        {isExpanded ? 'Ocultar unidades' : 'Ver unidades físicas'}
                      </button>
                    </div>

                    <div className="flex items-center gap-1.5 border-l border-slate-200 pl-3">
                      <button
                        type="button"
                        onClick={() => openAddUnit(model)}
                        className="inline-flex items-center gap-1 rounded-lg border border-indigo-200 bg-indigo-50 px-2.5 py-1.5 text-xs font-semibold text-indigo-700 hover:bg-indigo-100"
                        title="Agregar unidad física"
                      >
                        <Plus className="h-3.5 w-3.5" /> Unidad
                      </button>
                      <button
                        type="button"
                        onClick={() => openEditModel(model)}
                        className="rounded-lg border border-slate-200 p-1.5 text-slate-600 hover:bg-slate-100"
                        title="Editar modelo"
                      >
                        <Edit3 className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmToggleModel(model)}
                        className="rounded-lg border border-slate-200 p-1.5 text-slate-600 hover:bg-slate-100"
                        title={model.active ? 'Desactivar modelo' : 'Reactivar modelo'}
                      >
                        <Power className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                </div>

                {/* Expanded Physical Units Table */}
                {isExpanded && (
                  <div className="border-t border-slate-200 bg-slate-50/70">
                    {modelUnits.length === 0 ? (
                      <p className="px-6 py-4 text-xs text-slate-500">
                        Este modelo no tiene unidades físicas que coincidan con el filtro.
                      </p>
                    ) : (
                      <div className="overflow-x-auto">
                        <table className="min-w-full divide-y divide-slate-200 text-sm">
                          <thead className="bg-slate-100/80 text-left text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                            <tr>
                              <th className="px-5 py-2.5">Código único</th>
                              <th className="px-5 py-2.5">Talla</th>
                              <th className="px-5 py-2.5">Ubicación física</th>
                              <th className="px-5 py-2.5">Estado operativo</th>
                              <th className="px-5 py-2.5">Observaciones</th>
                              <th className="px-5 py-2.5 text-right">Acciones</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-200/70 bg-white">
                            {modelUnits.map((unit) => (
                              <tr key={unit.id} className="hover:bg-slate-50">
                                <td className="whitespace-nowrap px-5 py-2.5 font-mono text-xs font-bold text-slate-900">
                                  {unit.code}
                                </td>
                                <td className="whitespace-nowrap px-5 py-2.5 text-xs font-semibold text-slate-700">
                                  {unit.size}
                                </td>
                                <td className="whitespace-nowrap px-5 py-2.5 text-xs text-slate-600">
                                  <span className="inline-flex items-center gap-1">
                                    <MapPin className="h-3.5 w-3.5 text-slate-400" />
                                    {unit.location}
                                  </span>
                                </td>
                                <td className="whitespace-nowrap px-5 py-2.5">
                                  <UnitStateBadge state={unit.operationalState} />
                                </td>
                                <td className="max-w-xs truncate px-5 py-2.5 text-xs text-slate-500">
                                  {unit.notes || '—'}
                                </td>
                                <td className="whitespace-nowrap px-5 py-2.5 text-right">
                                  <div className="inline-flex items-center gap-1.5">
                                    <button
                                      type="button"
                                      onClick={() => openEditUnit(unit)}
                                      className="rounded border border-slate-200 px-2 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100"
                                    >
                                      Editar
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => setHistoryUnit(unit)}
                                      className="inline-flex items-center gap-1 rounded border border-slate-200 px-2 py-1 text-xs font-medium text-indigo-700 hover:bg-indigo-50"
                                    >
                                      <History className="h-3 w-3" /> Historial
                                    </button>
                                  </div>
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Create/Edit Model Modal */}
      <Modal
        open={modelModalOpen}
        onClose={() => setModelModalOpen(false)}
        title={editingModel ? `Editar modelo: ${editingModel.name}` : 'Registrar nuevo modelo de vestuario'}
        subtitle={
          editingModel
            ? 'Actualiza los datos generales del modelo (las unidades físicas conservan su historial).'
            : 'Define el modelo y configura cuántas unidades físicas se generarán por talla.'
        }
        size="lg"
      >
        <form id="model-form" onSubmit={handleSaveModel} className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-slate-700">
                Nombre del modelo / personaje *
              </label>
              <input
                type="text"
                required
                value={mName}
                onChange={(e) => {
                  setMName(e.target.value);
                  if (!editingModel) setMPrefix(deriveCodePrefix(e.target.value));
                }}
                placeholder="Ej. Blancanieves"
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700">
                Prefijo de código
              </label>
              <input
                type="text"
                maxLength={4}
                disabled={Boolean(editingModel)}
                value={mPrefix}
                onChange={(e) => setMPrefix(e.target.value.toUpperCase())}
                placeholder="BLN"
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm uppercase disabled:bg-slate-100"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold text-slate-700">Categoría *</label>
              <select
                required
                value={mCategoryId}
                onChange={(e) => {
                  setMCategoryId(e.target.value);
                  setMSubcategoryId('');
                }}
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
              >
                <option value="">Seleccionar...</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700">Subcategoría</label>
              <select
                value={mSubcategoryId}
                onChange={(e) => setMSubcategoryId(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
              >
                <option value="">Ninguna</option>
                {modelSubcategories.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700">Descripción</label>
            <textarea
              rows={2}
              value={mDescription}
              onChange={(e) => setMDescription(e.target.value)}
              placeholder="Piezas que incluye, telas, accesorios..."
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold text-slate-700">Observaciones</label>
              <input
                type="text"
                value={mNotes}
                onChange={(e) => setMNotes(e.target.value)}
                placeholder="Cuidados especiales, recomendaciones..."
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700">
                Fotografía (opcional)
              </label>
              <label className="mt-1 flex cursor-pointer items-center gap-2 rounded-lg border border-dashed border-slate-300 px-3 py-2 text-xs text-slate-600 hover:bg-slate-50">
                <ImagePlus className="h-4 w-4 text-slate-400" />
                <span>{mPhoto ? 'Imagen cargada (cambiar)' : 'Subir imagen desde archivo'}</span>
                <input type="file" accept="image/*" onChange={handlePhotoUpload} className="hidden" />
              </label>
            </div>
          </div>

          {/* Initial Physical Units Generator (only on create) */}
          {!editingModel && (
            <div className="rounded-xl border border-indigo-100 bg-indigo-50/50 p-4 space-y-3">
              <div className="flex items-center justify-between">
                <div>
                  <h4 className="text-xs font-bold uppercase tracking-wider text-indigo-900">
                    Generación automática de unidades físicas
                  </h4>
                  <p className="text-xs text-indigo-700">
                    Se creará cada unidad con su código único ({mPrefix || 'VST'}-001, {mPrefix || 'VST'}-002...).
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    setSizeBatches((prev) => [
                      ...prev,
                      { size: sizes[0]?.name || 'M', quantity: 1, location: 'Almacén principal' },
                    ])
                  }
                  className="inline-flex items-center gap-1 rounded-lg bg-white px-2.5 py-1.5 text-xs font-semibold text-indigo-700 border border-indigo-200 hover:bg-indigo-50"
                >
                  <Plus className="h-3.5 w-3.5" /> Añadir talla
                </button>
              </div>

              <div className="space-y-2">
                {sizeBatches.map((batch, idx) => (
                  <div key={idx} className="grid grid-cols-12 gap-2 items-center">
                    <div className="col-span-4">
                      <select
                        value={batch.size}
                        onChange={(e) => {
                          const val = e.target.value;
                          setSizeBatches((prev) =>
                            prev.map((b, i) => (i === idx ? { ...b, size: val } : b))
                          );
                        }}
                        className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs"
                      >
                        {sizes.map((s) => (
                          <option key={s.id} value={s.name}>
                            {s.name}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="col-span-2">
                      <input
                        type="number"
                        min={1}
                        max={50}
                        value={batch.quantity}
                        onChange={(e) => {
                          const val = Number(e.target.value);
                          setSizeBatches((prev) =>
                            prev.map((b, i) => (i === idx ? { ...b, quantity: val } : b))
                          );
                        }}
                        className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs"
                      />
                    </div>
                    <div className="col-span-5">
                      <input
                        type="text"
                        value={batch.location}
                        onChange={(e) => {
                          const val = e.target.value;
                          setSizeBatches((prev) =>
                            prev.map((b, i) => (i === idx ? { ...b, location: val } : b))
                          );
                        }}
                        placeholder="Ubicación (ej. Colgador A-01)"
                        className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs"
                      />
                    </div>
                    <div className="col-span-1 text-right">
                      {sizeBatches.length > 1 && (
                        <button
                          type="button"
                          onClick={() =>
                            setSizeBatches((prev) => prev.filter((_, i) => i !== idx))
                          }
                          className="rounded p-1 text-rose-500 hover:bg-rose-50"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="flex justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={() => setModelModalOpen(false)}
              className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700"
            >
              {editingModel ? 'Guardar cambios' : 'Crear modelo y unidades'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Add Physical Units Modal */}
      <Modal
        open={Boolean(addUnitModalModel)}
        onClose={() => setAddUnitModalModel(null)}
        title={`Agregar unidades a: ${addUnitModalModel?.name || ''}`}
        size="md"
      >
        <form onSubmit={handleAddUnits} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700">Talla *</label>
              <select
                value={uSize}
                onChange={(e) => setUSize(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
              >
                {sizes.map((s) => (
                  <option key={s.id} value={s.name}>
                    {s.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700">Cantidad *</label>
              <input
                type="number"
                min={1}
                max={30}
                value={uQty}
                onChange={(e) => setUQty(Number(e.target.value))}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700">Ubicación física *</label>
            <input
              type="text"
              required
              value={uLocation}
              onChange={(e) => setULocation(e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          {uQty === 1 && (
            <div>
              <label className="block text-xs font-semibold text-slate-700">
                Código personalizado (opcional, se autogenera si se deja vacío)
              </label>
              <input
                type="text"
                value={uCustomCode}
                onChange={(e) => setUCustomCode(e.target.value.toUpperCase())}
                placeholder="Ej. BLN-010"
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm uppercase"
              />
            </div>
          )}
          <div>
            <label className="block text-xs font-semibold text-slate-700">Observaciones</label>
            <input
              type="text"
              value={uNotes}
              onChange={(e) => setUNotes(e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <div className="flex justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={() => setAddUnitModalModel(null)}
              className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700"
            >
              Agregar unidades
            </button>
          </div>
        </form>
      </Modal>

      {/* Edit Physical Unit Modal */}
      <Modal
        open={Boolean(editingUnit)}
        onClose={() => setEditingUnit(null)}
        title={`Editar unidad física: ${editingUnit?.code || ''}`}
        subtitle="Puedes cambiar talla, ubicación o código sin perder el historial de movimientos."
        size="md"
      >
        <form onSubmit={handleSaveUnit} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700">Código único *</label>
              <input
                type="text"
                required
                value={euCode}
                onChange={(e) => setEuCode(e.target.value.toUpperCase())}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm uppercase"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700">Talla *</label>
              <select
                value={euSize}
                onChange={(e) => setEuSize(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
              >
                {sizes.map((s) => (
                  <option key={s.id} value={s.name}>
                    {s.name}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700">Ubicación física *</label>
            <input
              type="text"
              required
              value={euLocation}
              onChange={(e) => setEuLocation(e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700">Observaciones</label>
            <textarea
              rows={2}
              value={euNotes}
              onChange={(e) => setEuNotes(e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <div className="flex justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={() => setEditingUnit(null)}
              className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700"
            >
              Guardar cambios
            </button>
          </div>
        </form>
      </Modal>

      {/* Unit Movement History Modal */}
      <Modal
        open={Boolean(historyUnit)}
        onClose={() => setHistoryUnit(null)}
        title={`Historial de unidad: ${historyUnit?.code || ''}`}
        subtitle={`Talla ${historyUnit?.size || ''} · Ubicación: ${historyUnit?.location || ''}`}
        size="lg"
      >
        {unitHistoryList.length === 0 ? (
          <p className="py-6 text-center text-sm text-slate-500">
            No hay movimientos registrados para esta unidad todavía.
          </p>
        ) : (
          <div className="space-y-3">
            {unitHistoryList.map((mov) => (
              <div
                key={mov.id}
                className="rounded-lg border border-slate-200 bg-slate-50/70 p-3 text-xs"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-semibold text-slate-900">
                    {MOVEMENT_TYPE_LABELS[mov.movementType] || mov.movementType}
                  </span>
                  <span className="text-slate-500">{formatDateTimeDisplay(mov.timestamp)}</span>
                </div>
                <div className="mt-2 flex flex-wrap items-center gap-2">
                  {mov.previousState && (
                    <>
                      <UnitStateBadge state={mov.previousState} />
                      <span className="text-slate-400">→</span>
                    </>
                  )}
                  <UnitStateBadge state={mov.newState} />
                  <span className="ml-auto text-slate-600">Por: {mov.actor}</span>
                </div>
                {mov.notes && <p className="mt-2 text-slate-600">{mov.notes}</p>}
              </div>
            ))}
          </div>
        )}
      </Modal>

      <ConfirmDialog
        open={Boolean(confirmToggleModel)}
        onClose={() => setConfirmToggleModel(null)}
        onConfirm={handleConfirmToggleModel}
        title={confirmToggleModel?.active ? 'Desactivar modelo' : 'Reactivar modelo'}
        message={
          confirmToggleModel?.active
            ? `¿Seguro que deseas desactivar "${confirmToggleModel?.name}"? No aparecerá en búsquedas activas pero conservará su historial.`
            : `¿Reactivar el modelo "${confirmToggleModel?.name}"?`
        }
        confirmLabel={confirmToggleModel?.active ? 'Desactivar' : 'Reactivar'}
        variant={confirmToggleModel?.active ? 'danger' : 'primary'}
      />
    </div>
  );
}
