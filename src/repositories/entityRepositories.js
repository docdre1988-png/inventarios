import { ENTITY_KEYS, readEntity, writeEntity } from './storage';

/**
 * Creates a standard repository for a collection entity.
 * Future Supabase migration: replace these methods with async Supabase table queries.
 */
function createCollectionRepository(entityKey) {
  return {
    getAll() {
      const data = readEntity(entityKey, []);
      return Array.isArray(data) ? data : [];
    },
    getById(id) {
      return this.getAll().find((item) => item.id === id) || null;
    },
    saveAll(items) {
      writeEntity(entityKey, items);
      return items;
    },
    create(item) {
      const items = this.getAll();
      const next = [...items, item];
      this.saveAll(next);
      return item;
    },
    update(id, patchOrUpdater) {
      const items = this.getAll();
      let updatedItem = null;
      const next = items.map((item) => {
        if (item.id !== id) return item;
        const patch =
          typeof patchOrUpdater === 'function' ? patchOrUpdater(item) : patchOrUpdater;
        updatedItem = { ...item, ...patch };
        return updatedItem;
      });
      if (!updatedItem) {
        throw new Error(`Registro no encontrado (${entityKey}: ${id})`);
      }
      this.saveAll(next);
      return updatedItem;
    },
    remove(id) {
      const items = this.getAll();
      const next = items.filter((item) => item.id !== id);
      this.saveAll(next);
      return next;
    },
  };
}

export const categoryRepository = createCollectionRepository(ENTITY_KEYS.CATEGORIES);
export const subcategoryRepository = createCollectionRepository(ENTITY_KEYS.SUBCATEGORIES);
export const sizeRepository = createCollectionRepository(ENTITY_KEYS.SIZES);
export const modelRepository = createCollectionRepository(ENTITY_KEYS.MODELS);
export const unitRepository = createCollectionRepository(ENTITY_KEYS.UNITS);
export const reservationRepository = createCollectionRepository(ENTITY_KEYS.RESERVATIONS);
export const rentalRepository = createCollectionRepository(ENTITY_KEYS.RENTALS);
export const laundryRepository = createCollectionRepository(ENTITY_KEYS.LAUNDRY);
export const repairRepository = createCollectionRepository(ENTITY_KEYS.REPAIRS);

export const movementRepository = {
  ...createCollectionRepository(ENTITY_KEYS.MOVEMENTS),
  append(movement) {
    const items = this.getAll();
    const next = [movement, ...items];
    this.saveAll(next);
    return movement;
  },
  getByUnitId(unitId) {
    return this.getAll().filter((m) => m.unitId === unitId);
  },
};

export const settingsRepository = {
  get() {
    return readEntity(ENTITY_KEYS.SETTINGS, {
      prepBufferDays: 1,
      pendingBlocksAvailability: false,
      activeProfileId: 'admin',
    });
  },
  save(settings) {
    const current = this.get();
    const merged = { ...current, ...settings };
    writeEntity(ENTITY_KEYS.SETTINGS, merged);
    return merged;
  },
};
