import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { createSeedData } from '../data/seedData';
import { DEMO_PROFILES } from '../domain/constants';
import {
  categoryRepository,
  laundryRepository,
  modelRepository,
  movementRepository,
  rentalRepository,
  repairRepository,
  reservationRepository,
  settingsRepository,
  sizeRepository,
  subcategoryRepository,
  unitRepository,
} from '../repositories/entityRepositories';
import { ensureInitialized, resetToSeed } from '../repositories/storage';

const VestiaContext = createContext(null);

export function VestiaProvider({ children }) {
  const [ready, setReady] = useState(false);
  const [categories, setCategories] = useState([]);
  const [subcategories, setSubcategories] = useState([]);
  const [sizes, setSizes] = useState([]);
  const [models, setModels] = useState([]);
  const [units, setUnits] = useState([]);
  const [reservations, setReservations] = useState([]);
  const [rentals, setRentals] = useState([]);
  const [laundry, setLaundry] = useState([]);
  const [repairs, setRepairs] = useState([]);
  const [movements, setMovements] = useState([]);
  const [settings, setSettings] = useState({
    prepBufferDays: 1,
    pendingBlocksAvailability: false,
    activeProfileId: 'admin',
  });
  const [toasts, setToasts] = useState([]);

  const loadAllFromStorage = useCallback(() => {
    setCategories(categoryRepository.getAll());
    setSubcategories(subcategoryRepository.getAll());
    setSizes(sizeRepository.getAll().sort((a, b) => (a.sortOrder || 0) - (b.sortOrder || 0)));
    setModels(modelRepository.getAll());
    setUnits(unitRepository.getAll());
    setReservations(reservationRepository.getAll());
    setRentals(rentalRepository.getAll());
    setLaundry(laundryRepository.getAll());
    setRepairs(repairRepository.getAll());
    setMovements(movementRepository.getAll());
    setSettings(settingsRepository.get());
  }, []);

  useEffect(() => {
    ensureInitialized(createSeedData);
    loadAllFromStorage();
    setReady(true);
  }, [loadAllFromStorage]);

  const dismissToast = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const notify = useCallback(
    (message, type = 'success') => {
      const id = `${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
      setToasts((prev) => [...prev, { id, message, type }]);
      setTimeout(() => {
        dismissToast(id);
      }, 4200);
    },
    [dismissToast]
  );

  const activeProfile = useMemo(() => {
    return (
      DEMO_PROFILES.find((p) => p.id === settings.activeProfileId) || DEMO_PROFILES[0]
    );
  }, [settings.activeProfileId]);

  const setActiveProfileId = useCallback(
    (profileId) => {
      const updated = settingsRepository.save({ activeProfileId: profileId });
      setSettings(updated);
      const profile = DEMO_PROFILES.find((p) => p.id === profileId);
      if (profile) {
        notify(`Perfil simulado cambiado a: ${profile.name}`, 'info');
      }
    },
    [notify]
  );

  const updateSettings = useCallback(
    (patch) => {
      const updated = settingsRepository.save(patch);
      setSettings(updated);
      notify('Configuración actualizada.');
    },
    [notify]
  );

  const resetDemo = useCallback(() => {
    resetToSeed(createSeedData);
    loadAllFromStorage();
    notify('Datos de demostración restaurados correctamente.', 'info');
  }, [loadAllFromStorage, notify]);

  const value = useMemo(
    () => ({
      ready,
      categories,
      subcategories,
      sizes,
      models,
      units,
      reservations,
      rentals,
      laundry,
      repairs,
      movements,
      settings,
      activeProfile,
      setActiveProfileId,
      updateSettings,
      refresh: loadAllFromStorage,
      resetDemo,
      toasts,
      notify,
      dismissToast,
    }),
    [
      ready,
      categories,
      subcategories,
      sizes,
      models,
      units,
      reservations,
      rentals,
      laundry,
      repairs,
      movements,
      settings,
      activeProfile,
      setActiveProfileId,
      updateSettings,
      loadAllFromStorage,
      resetDemo,
      toasts,
      notify,
      dismissToast,
    ]
  );

  return <VestiaContext.Provider value={value}>{children}</VestiaContext.Provider>;
}

export function useVestia() {
  const ctx = useContext(VestiaContext);
  if (!ctx) {
    throw new Error('useVestia debe usarse dentro de VestiaProvider.');
  }
  return ctx;
}
