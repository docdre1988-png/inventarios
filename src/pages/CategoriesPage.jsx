import React, { useState } from 'react';
import { Edit3, Plus, RotateCcw, Settings, Tag, Trash2 } from 'lucide-react';
import { ConfirmDialog } from '../components/ui/ConfirmDialog';
import { useVestia } from '../context/VestiaContext';
import {
  createCategory,
  createSize,
  createSubcategory,
  deleteCategory,
  deleteSize,
  deleteSubcategory,
  updateCategory,
} from '../services/inventoryService';

export function CategoriesPage() {
  const {
    categories,
    subcategories,
    sizes,
    settings,
    updateSettings,
    refresh,
    resetDemo,
    notify,
  } = useVestia();

  const [catName, setCatName] = useState('');
  const [catDesc, setCatDesc] = useState('');
  const [editingCat, setEditingCat] = useState(null);

  const [subName, setSubName] = useState('');
  const [subCatId, setSubCatId] = useState(categories[0]?.id || '');

  const [sizeName, setSizeName] = useState('');
  const [confirmReset, setConfirmReset] = useState(false);

  const handleSaveCategory = (e) => {
    e.preventDefault();
    try {
      if (editingCat) {
        updateCategory(editingCat.id, { name: catName, description: catDesc });
        notify('Categoría actualizada.');
        setEditingCat(null);
      } else {
        createCategory({ name: catName, description: catDesc });
        notify('Categoría creada.');
      }
      setCatName('');
      setCatDesc('');
      refresh();
    } catch (err) {
      notify(err.message, 'error');
    }
  };

  const handleDeleteCategory = (id) => {
    try {
      deleteCategory(id);
      refresh();
      notify('Categoría eliminada.');
    } catch (err) {
      notify(err.message, 'error');
    }
  };

  const handleCreateSubcategory = (e) => {
    e.preventDefault();
    try {
      createSubcategory({ categoryId: subCatId || categories[0]?.id, name: subName });
      setSubName('');
      refresh();
      notify('Subcategoría creada.');
    } catch (err) {
      notify(err.message, 'error');
    }
  };

  const handleDeleteSubcategory = (id) => {
    try {
      deleteSubcategory(id);
      refresh();
      notify('Subcategoría eliminada.');
    } catch (err) {
      notify(err.message, 'error');
    }
  };

  const handleCreateSize = (e) => {
    e.preventDefault();
    try {
      createSize({ name: sizeName });
      setSizeName('');
      refresh();
      notify('Talla agregada.');
    } catch (err) {
      notify(err.message, 'error');
    }
  };

  const handleDeleteSize = (id) => {
    try {
      deleteSize(id);
      refresh();
      notify('Talla eliminada.');
    } catch (err) {
      notify(err.message, 'error');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Categorías, tallas y ajustes del sistema
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Configura clasificaciones, tallas disponibles, margen de preparación entre alquileres y datos demo.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setConfirmReset(true)}
          className="inline-flex items-center gap-2 rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2 text-sm font-semibold text-rose-700 hover:bg-rose-100"
        >
          <RotateCcw className="h-4 w-4" />
          Restaurar datos de demostración
        </button>
      </div>

      {/* Availability & Buffer Settings */}
      <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="flex items-center gap-2 mb-4">
          <Settings className="h-4 w-4 text-indigo-600" />
          <h2 className="text-base font-semibold text-slate-900">
            Reglas de disponibilidad y preparación
          </h2>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <div>
            <label className="block text-xs font-semibold text-slate-700">
              Días de preparación entre alquileres (buffer)
            </label>
            <p className="text-xs text-slate-500 mb-1.5">
              Tiempo mínimo reservado después de la fecha de devolución para revisión o lavandería.
            </p>
            <select
              value={settings.prepBufferDays}
              onChange={(e) => updateSettings({ prepBufferDays: Number(e.target.value) })}
              className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
            >
              <option value={0}>0 días (disponible el mismo día de devolución)</option>
              <option value={1}>1 día de preparación (recomendado)</option>
              <option value={2}>2 días de preparación</option>
              <option value={3}>3 días de preparación</option>
            </select>
          </div>

          <div className="flex items-start gap-3 pt-1">
            <input
              id="pending-blocks"
              type="checkbox"
              checked={Boolean(settings.pendingBlocksAvailability)}
              onChange={(e) =>
                updateSettings({ pendingBlocksAvailability: e.target.checked })
              }
              className="mt-1 h-4 w-4 rounded border-slate-300 text-indigo-600"
            />
            <label htmlFor="pending-blocks" className="cursor-pointer">
              <span className="block text-xs font-semibold text-slate-700">
                Reservas pendientes bloquean disponibilidad
              </span>
              <span className="block text-xs text-slate-500">
                Por defecto solo las reservas confirmadas bloquean fechas.
              </span>
            </label>
          </div>
        </div>
      </section>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Categories */}
        <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm space-y-4">
          <h2 className="text-base font-semibold text-slate-900">Categorías</h2>

          <form onSubmit={handleSaveCategory} className="flex flex-col gap-2 sm:flex-row">
            <input
              type="text"
              required
              value={catName}
              onChange={(e) => setCatName(e.target.value)}
              placeholder="Nueva categoría..."
              className="flex-1 rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
            <input
              type="text"
              value={catDesc}
              onChange={(e) => setCatDesc(e.target.value)}
              placeholder="Descripción breve"
              className="flex-1 rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
            <button
              type="submit"
              className="inline-flex items-center justify-center gap-1 rounded-lg bg-indigo-600 px-3.5 py-2 text-sm font-semibold text-white hover:bg-indigo-700"
            >
              <Plus className="h-4 w-4" />
              {editingCat ? 'Guardar' : 'Crear'}
            </button>
          </form>

          <div className="divide-y divide-slate-100 max-h-80 overflow-y-auto">
            {categories.map((cat) => (
              <div key={cat.id} className="flex items-center justify-between gap-2 py-2.5">
                <div>
                  <p className="text-sm font-semibold text-slate-800">{cat.name}</p>
                  {cat.description && <p className="text-xs text-slate-500">{cat.description}</p>}
                </div>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => {
                      setEditingCat(cat);
                      setCatName(cat.name);
                      setCatDesc(cat.description || '');
                    }}
                    className="rounded p-1.5 text-slate-500 hover:bg-slate-100"
                    title="Editar"
                  >
                    <Edit3 className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDeleteCategory(cat.id)}
                    className="rounded p-1.5 text-rose-500 hover:bg-rose-50"
                    title="Eliminar"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Subcategories */}
        <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm space-y-4">
          <h2 className="text-base font-semibold text-slate-900">Subcategorías</h2>

          <form onSubmit={handleCreateSubcategory} className="flex flex-col gap-2 sm:flex-row">
            <select
              value={subCatId || categories[0]?.id || ''}
              onChange={(e) => setSubCatId(e.target.value)}
              className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
            >
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
            <input
              type="text"
              required
              value={subName}
              onChange={(e) => setSubName(e.target.value)}
              placeholder="Nueva subcategoría..."
              className="flex-1 rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
            <button
              type="submit"
              className="inline-flex items-center justify-center gap-1 rounded-lg bg-indigo-600 px-3.5 py-2 text-sm font-semibold text-white hover:bg-indigo-700"
            >
              <Plus className="h-4 w-4" />
              Crear
            </button>
          </form>

          <div className="divide-y divide-slate-100 max-h-80 overflow-y-auto">
            {subcategories.map((sub) => {
              const parent = categories.find((c) => c.id === sub.categoryId)?.name || '—';
              return (
                <div key={sub.id} className="flex items-center justify-between gap-2 py-2.5">
                  <div>
                    <p className="text-sm font-semibold text-slate-800">{sub.name}</p>
                    <p className="text-xs text-slate-500">Categoría: {parent}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleDeleteSubcategory(sub.id)}
                    className="rounded p-1.5 text-rose-500 hover:bg-rose-50"
                    title="Eliminar"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              );
            })}
          </div>
        </section>
      </div>

      {/* Sizes */}
      <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm space-y-4">
        <div className="flex items-center gap-2">
          <Tag className="h-4 w-4 text-indigo-600" />
          <h2 className="text-base font-semibold text-slate-900">Tallas configurables</h2>
        </div>

        <form onSubmit={handleCreateSize} className="flex max-w-md gap-2">
          <input
            type="text"
            required
            value={sizeName}
            onChange={(e) => setSizeName(e.target.value)}
            placeholder="Ej. XXL, Infantil 2-4..."
            className="flex-1 rounded-lg border border-slate-300 px-3 py-2 text-sm"
          />
          <button
            type="submit"
            className="inline-flex items-center gap-1 rounded-lg bg-indigo-600 px-3.5 py-2 text-sm font-semibold text-white hover:bg-indigo-700"
          >
            <Plus className="h-4 w-4" /> Agregar talla
          </button>
        </form>

        <div className="flex flex-wrap gap-2">
          {sizes.map((sz) => (
            <span
              key={sz.id}
              className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-sm font-medium text-slate-800"
            >
              {sz.name}
              <button
                type="button"
                onClick={() => handleDeleteSize(sz.id)}
                className="text-slate-400 hover:text-rose-600"
                title="Eliminar talla"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </span>
          ))}
        </div>
      </section>

      <ConfirmDialog
        open={confirmReset}
        onClose={() => setConfirmReset(false)}
        onConfirm={resetDemo}
        title="Restaurar datos de demostración"
        message="Esta acción eliminará los cambios guardados en este navegador y restaurará los 15 modelos, 40 unidades, reservas y alquileres ficticios iniciales."
        confirmLabel="Restaurar demo"
        variant="danger"
      />
    </div>
  );
}
