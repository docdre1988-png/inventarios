import { MOVEMENT_TYPES, UNIT_STATES } from '../domain/constants';
import {
  categoryRepository,
  modelRepository,
  movementRepository,
  sizeRepository,
  subcategoryRepository,
  unitRepository,
} from '../repositories/entityRepositories';
import { deriveCodePrefix, generateId, generateNextUnitCode } from '../utils/idUtils';
import { buildCostumePlaceholder } from '../utils/placeholderImages';

function logMovement({
  unit,
  movementType,
  previousState,
  newState,
  actor,
  notes = '',
  referenceId = null,
}) {
  return movementRepository.append({
    id: generateId('mov'),
    unitId: unit.id,
    unitCode: unit.code,
    modelId: unit.modelId,
    movementType,
    previousState,
    newState,
    actor: actor?.staffName || 'Sistema',
    actorRole: actor?.name || 'Sistema',
    timestamp: new Date().toISOString(),
    notes,
    referenceId,
  });
}

// --- Categories ---
export function createCategory({ name, description = '' }) {
  const trimmed = (name || '').trim();
  if (!trimmed) throw new Error('El nombre de la categoría es obligatorio.');
  const existing = categoryRepository.getAll();
  if (existing.some((c) => c.name.toLowerCase() === trimmed.toLowerCase())) {
    throw new Error('Ya existe una categoría con ese nombre.');
  }
  return categoryRepository.create({
    id: generateId('cat'),
    name: trimmed,
    description: description.trim(),
    active: true,
    createdAt: new Date().toISOString(),
  });
}

export function updateCategory(id, { name, description, active }) {
  const trimmed = (name || '').trim();
  if (!trimmed) throw new Error('El nombre de la categoría es obligatorio.');
  const existing = categoryRepository.getAll();
  if (existing.some((c) => c.id !== id && c.name.toLowerCase() === trimmed.toLowerCase())) {
    throw new Error('Ya existe otra categoría con ese nombre.');
  }
  return categoryRepository.update(id, {
    name: trimmed,
    description: (description || '').trim(),
    active: active !== undefined ? active : true,
  });
}

export function deleteCategory(id) {
  const modelsUsing = modelRepository.getAll().filter((m) => m.categoryId === id);
  if (modelsUsing.length > 0) {
    throw new Error(
      `No se puede eliminar: hay ${modelsUsing.length} modelo(s) usando esta categoría.`
    );
  }
  const subsUsing = subcategoryRepository.getAll().filter((s) => s.categoryId === id);
  if (subsUsing.length > 0) {
    throw new Error(
      `No se puede eliminar: hay ${subsUsing.length} subcategoría(s) asociadas.`
    );
  }
  return categoryRepository.remove(id);
}

// --- Subcategories ---
export function createSubcategory({ categoryId, name }) {
  const trimmed = (name || '').trim();
  if (!categoryId) throw new Error('Selecciona una categoría padre.');
  if (!trimmed) throw new Error('El nombre de la subcategoría es obligatorio.');
  const existing = subcategoryRepository.getAll();
  if (
    existing.some(
      (s) => s.categoryId === categoryId && s.name.toLowerCase() === trimmed.toLowerCase()
    )
  ) {
    throw new Error('Ya existe una subcategoría con ese nombre en esta categoría.');
  }
  return subcategoryRepository.create({
    id: generateId('sub'),
    categoryId,
    name: trimmed,
    active: true,
    createdAt: new Date().toISOString(),
  });
}

export function updateSubcategory(id, { categoryId, name, active }) {
  const trimmed = (name || '').trim();
  if (!categoryId) throw new Error('Selecciona una categoría padre.');
  if (!trimmed) throw new Error('El nombre de la subcategoría es obligatorio.');
  return subcategoryRepository.update(id, {
    categoryId,
    name: trimmed,
    active: active !== undefined ? active : true,
  });
}

export function deleteSubcategory(id) {
  const modelsUsing = modelRepository.getAll().filter((m) => m.subcategoryId === id);
  if (modelsUsing.length > 0) {
    throw new Error(
      `No se puede eliminar: hay ${modelsUsing.length} modelo(s) usando esta subcategoría.`
    );
  }
  return subcategoryRepository.remove(id);
}

// --- Sizes ---
export function createSize({ name }) {
  const trimmed = (name || '').trim();
  if (!trimmed) throw new Error('El nombre de la talla es obligatorio.');
  const existing = sizeRepository.getAll();
  if (existing.some((s) => s.name.toLowerCase() === trimmed.toLowerCase())) {
    throw new Error('Esa talla ya existe.');
  }
  return sizeRepository.create({
    id: generateId('sz'),
    name: trimmed,
    sortOrder: existing.length + 1,
    active: true,
  });
}

export function deleteSize(id) {
  const size = sizeRepository.getById(id);
  if (!size) return;
  const unitsUsing = unitRepository.getAll().filter((u) => u.size === size.name);
  if (unitsUsing.length > 0) {
    throw new Error(
      `No se puede eliminar la talla "${size.name}": hay ${unitsUsing.length} unidad(es) registradas con ella.`
    );
  }
  return sizeRepository.remove(id);
}

// --- Costume Models & Auto-generated Physical Units ---
export function createModelWithUnits(
  {
    name,
    codePrefix,
    description = '',
    categoryId,
    subcategoryId = '',
    photos = [],
    notes = '',
    sizeBatches = [], // [{ size, quantity, location }]
  },
  actor
) {
  const trimmedName = (name || '').trim();
  if (!trimmedName) throw new Error('El nombre del modelo es obligatorio.');
  if (!categoryId) throw new Error('La categoría es obligatoria.');

  const prefix = (codePrefix || deriveCodePrefix(trimmedName))
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '')
    .slice(0, 4) || 'VST';

  const finalPhotos =
    photos && photos.length > 0
      ? photos
      : [buildCostumePlaceholder(trimmedName, prefix, modelRepository.getAll().length)];

  const model = modelRepository.create({
    id: generateId('mod'),
    name: trimmedName,
    codePrefix: prefix,
    description: description.trim(),
    categoryId,
    subcategoryId: subcategoryId || '',
    photos: finalPhotos,
    notes: notes.trim(),
    active: true,
    createdAt: new Date().toISOString(),
  });

  const createdUnits = [];
  let allUnits = unitRepository.getAll();

  for (const batch of sizeBatches) {
    const qty = Number(batch.quantity) || 0;
    if (qty <= 0 || !batch.size) continue;
    const loc = (batch.location || 'Almacén principal').trim();

    for (let i = 0; i < qty; i += 1) {
      const code = generateNextUnitCode(prefix, allUnits);
      const unit = unitRepository.create({
        id: generateId('u'),
        code,
        modelId: model.id,
        size: batch.size,
        location: loc,
        operationalState: UNIT_STATES.AVAILABLE,
        notes: '',
        active: true,
        createdAt: new Date().toISOString(),
      });
      allUnits = [...allUnits, unit];
      createdUnits.push(unit);
      logMovement({
        unit,
        movementType: MOVEMENT_TYPES.CREATED,
        previousState: null,
        newState: UNIT_STATES.AVAILABLE,
        actor,
        notes: `Unidad creada al registrar modelo "${model.name}" (${unit.size}, ${loc}).`,
      });
    }
  }

  return { model, createdUnits };
}

export function updateModel(id, patch) {
  const trimmedName = (patch.name || '').trim();
  if (!trimmedName) throw new Error('El nombre del modelo es obligatorio.');
  if (!patch.categoryId) throw new Error('La categoría es obligatoria.');

  return modelRepository.update(id, {
    name: trimmedName,
    description: (patch.description || '').trim(),
    categoryId: patch.categoryId,
    subcategoryId: patch.subcategoryId || '',
    photos: patch.photos && patch.photos.length > 0 ? patch.photos : undefined,
    notes: (patch.notes || '').trim(),
    active: patch.active !== undefined ? patch.active : true,
  });
}

export function toggleModelActive(id, active) {
  const units = unitRepository.getAll().filter((u) => u.modelId === id && u.active);
  if (!active && units.some((u) => u.operationalState === UNIT_STATES.RENTED)) {
    throw new Error('No puedes desactivar un modelo mientras tenga unidades alquiladas.');
  }
  return modelRepository.update(id, { active });
}

// --- Physical Units ---
export function addPhysicalUnitsToModel(
  modelId,
  { size, quantity = 1, location = 'Almacén principal', customCode = '', notes = '' },
  actor
) {
  const model = modelRepository.getById(modelId);
  if (!model) throw new Error('Modelo no encontrado.');
  if (!size) throw new Error('La talla es obligatoria.');
  const qty = Math.max(1, Number(quantity) || 1);

  let allUnits = unitRepository.getAll();
  const created = [];

  if (customCode && qty === 1) {
    const normalized = customCode.trim().toUpperCase();
    if (allUnits.some((u) => u.code.toUpperCase() === normalized)) {
      throw new Error(`El código "${normalized}" ya está en uso por otra unidad.`);
    }
  }

  for (let i = 0; i < qty; i += 1) {
    const code =
      customCode && qty === 1
        ? customCode.trim().toUpperCase()
        : generateNextUnitCode(model.codePrefix || deriveCodePrefix(model.name), allUnits);

    const unit = unitRepository.create({
      id: generateId('u'),
      code,
      modelId: model.id,
      size,
      location: (location || 'Almacén principal').trim(),
      operationalState: UNIT_STATES.AVAILABLE,
      notes: (notes || '').trim(),
      active: true,
      createdAt: new Date().toISOString(),
    });
    allUnits = [...allUnits, unit];
    created.push(unit);
    logMovement({
      unit,
      movementType: MOVEMENT_TYPES.CREATED,
      previousState: null,
      newState: UNIT_STATES.AVAILABLE,
      actor,
      notes: `Unidad agregada manualmente (${unit.size}, ${unit.location}).`,
    });
  }

  return created;
}

export function updatePhysicalUnit(unitId, { code, size, location, notes }, actor) {
  const existing = unitRepository.getById(unitId);
  if (!existing) throw new Error('Unidad física no encontrada.');

  const nextCode = (code || existing.code).trim().toUpperCase();
  if (!nextCode) throw new Error('El código de la unidad no puede estar vacío.');

  const duplicate = unitRepository
    .getAll()
    .some((u) => u.id !== unitId && u.code.toUpperCase() === nextCode);
  if (duplicate) {
    throw new Error(`Ya existe otra unidad con el código "${nextCode}".`);
  }

  const nextLocation = (location || existing.location).trim();
  const locationChanged = nextLocation !== existing.location;
  const sizeChanged = size && size !== existing.size;

  const updated = unitRepository.update(unitId, {
    code: nextCode,
    size: size || existing.size,
    location: nextLocation,
    notes: notes !== undefined ? notes.trim() : existing.notes,
  });

  if (locationChanged || sizeChanged || nextCode !== existing.code) {
    const details = [];
    if (nextCode !== existing.code) details.push(`Código: ${existing.code} → ${nextCode}`);
    if (sizeChanged) details.push(`Talla: ${existing.size} → ${size}`);
    if (locationChanged) details.push(`Ubicación: ${existing.location} → ${nextLocation}`);

    logMovement({
      unit: updated,
      movementType: locationChanged && !sizeChanged ? MOVEMENT_TYPES.LOCATION_CHANGED : MOVEMENT_TYPES.UPDATED,
      previousState: existing.operationalState,
      newState: updated.operationalState,
      actor,
      notes: details.join(' | '),
    });
  }

  return updated;
}

export function deactivatePhysicalUnit(unitId, reason, actor) {
  const unit = unitRepository.getById(unitId);
  if (!unit) throw new Error('Unidad no encontrada.');
  if (unit.operationalState === UNIT_STATES.RENTED) {
    throw new Error('No se puede dar de baja una unidad que está alquilada.');
  }
  const updated = unitRepository.update(unitId, {
    active: false,
    operationalState: UNIT_STATES.OUT_OF_SERVICE,
  });
  logMovement({
    unit: updated,
    movementType: MOVEMENT_TYPES.DEACTIVATED,
    previousState: unit.operationalState,
    newState: UNIT_STATES.OUT_OF_SERVICE,
    actor,
    notes: reason || 'Unidad dada de baja / fuera de servicio.',
  });
  return updated;
}
