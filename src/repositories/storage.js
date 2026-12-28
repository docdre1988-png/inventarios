// Versioned localStorage persistence engine.
// Designed so a Supabase/API adapter can replace this layer without touching UI or domain logic.

export const SCHEMA_VERSION = 1;
const STORAGE_PREFIX = 'vestia_v1_';
const META_KEY = `${STORAGE_PREFIX}meta`;

export const ENTITY_KEYS = {
  CATEGORIES: 'categories',
  SUBCATEGORIES: 'subcategories',
  SIZES: 'sizes',
  MODELS: 'models',
  UNITS: 'units',
  RESERVATIONS: 'reservations',
  RENTALS: 'rentals',
  LAUNDRY: 'laundry',
  REPAIRS: 'repairs',
  MOVEMENTS: 'movements',
  SETTINGS: 'settings',
};

function getFullKey(entityKey) {
  return `${STORAGE_PREFIX}${entityKey}`;
}

export function getStorageMeta() {
  try {
    const raw = window.localStorage.getItem(META_KEY);
    if (!raw) return null;
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

export function setStorageMeta(meta) {
  try {
    window.localStorage.setItem(META_KEY, JSON.stringify(meta));
  } catch (err) {
    console.error('Error guardando metadatos de almacenamiento:', err);
  }
}

export function readEntity(entityKey, fallback = []) {
  try {
    const raw = window.localStorage.getItem(getFullKey(entityKey));
    if (raw === null) return fallback;
    const parsed = JSON.parse(raw);
    return parsed ?? fallback;
  } catch (err) {
    console.warn(`Error leyendo "${entityKey}" de localStorage, usando respaldo:`, err);
    return fallback;
  }
}

export function writeEntity(entityKey, data) {
  try {
    window.localStorage.setItem(getFullKey(entityKey), JSON.stringify(data));
    return true;
  } catch (err) {
    console.error(`Error escribiendo "${entityKey}" en localStorage:`, err);
    throw new Error('No se pudo guardar en el almacenamiento local del navegador.');
  }
}

export function clearAllStorage() {
  Object.values(ENTITY_KEYS).forEach((key) => {
    window.localStorage.removeItem(getFullKey(key));
  });
  window.localStorage.removeItem(META_KEY);
}

/**
 * Ensures storage is initialized with seed data only if uninitialized or schema changed.
 * Never overwrites user-entered runtime records on normal reload.
 */
export function ensureInitialized(seedFactory) {
  const meta = getStorageMeta();
  if (!meta) {
    const seed = seedFactory();
    Object.entries(seed).forEach(([key, value]) => {
      writeEntity(key, value);
    });
    setStorageMeta({
      schemaVersion: SCHEMA_VERSION,
      initializedAt: new Date().toISOString(),
      isDemoData: true,
    });
    return { migrated: false, seeded: true };
  }

  // Basic schema migration hook for future versions
  if ((meta.schemaVersion || 0) < SCHEMA_VERSION) {
    setStorageMeta({
      ...meta,
      schemaVersion: SCHEMA_VERSION,
      migratedAt: new Date().toISOString(),
    });
    return { migrated: true, seeded: false };
  }

  return { migrated: false, seeded: false };
}

export function resetToSeed(seedFactory) {
  clearAllStorage();
  return ensureInitialized(seedFactory);
}
