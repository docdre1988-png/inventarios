import React from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { VestiaProvider } from './context/VestiaContext';
import { AppLayout } from './layouts/AppLayout';
import { AvailabilityPage } from './pages/AvailabilityPage';
import { CategoriesPage } from './pages/CategoriesPage';
import { DashboardPage } from './pages/DashboardPage';
import { HistoryPage } from './pages/HistoryPage';
import { InventoryPage } from './pages/InventoryPage';
import { LaundryPage } from './pages/LaundryPage';
import { RentalsPage } from './pages/RentalsPage';
import { RepairsPage } from './pages/RepairsPage';
import { ReservationsPage } from './pages/ReservationsPage';
import { ReturnsPage } from './pages/ReturnsPage';
import { SearchPage } from './pages/SearchPage';

export default function App() {
  return (
    <VestiaProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<AppLayout />}>
            <Route index element={<DashboardPage />} />
            <Route path="buscador" element={<SearchPage />} />
            <Route path="disponibilidad" element={<AvailabilityPage />} />
            <Route path="inventario" element={<InventoryPage />} />
            <Route path="categorias" element={<CategoriesPage />} />
            <Route path="reservas" element={<ReservationsPage />} />
            <Route path="alquileres" element={<RentalsPage />} />
            <Route path="devoluciones" element={<Navigate to="/alquileres" replace />} />
            <Route path="lavanderia" element={<LaundryPage />} />
            <Route path="reparaciones" element={<RepairsPage />} />
            <Route path="historial" element={<HistoryPage />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Route>
        </Routes>
      </BrowserRouter>
    </VestiaProvider>
  );
}
