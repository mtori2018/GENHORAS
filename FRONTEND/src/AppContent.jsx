import React, { useEffect, Suspense, lazy } from 'react';
import { Routes, Route, useLocation } from 'react-router-dom';
import Sidebar from './components/layout/Sidebar';
import { initializePreloading } from './utils/preloader';
import VistaGeneralView from "./VistaGeneral";

// Lazy loading de vistas principales
const AttendanceAnalysisView = lazy(() => import('./views/AttendanceAnalysisView'));
const HorasExtrasView = lazy(() => import('./views/HorasExtrasView'));
const PuntualidadView = lazy(() => import('./features/puntualidad/pages/PuntualidadPage'));
const PermisosView = lazy(() => import('./features/permisos/views/PermisosView'));
const ReportsView = lazy(() => import('./views/ReportsView'));
const SettingsView = lazy(() => import('./views/SettingsView'));

// Placeholder
const PlaceholderView = ({ title }) => (
  <div className="p-8 bg-rosen-bg-light">
    <h1 className="rosen-title-3 text-rosen-black">{title}</h1>
    <p className="mt-2 text-rosen-gray">Este módulo está en construcción.</p>
    <div className="mt-8 h-96 bg-rosen-gray-10 rounded-xl flex items-center justify-center">
      <p className="text-rosen-gray-60">Contenido futuro de {title}</p>
    </div>
  </div>
);

const AppContent = () => {
  const location = useLocation();

  useEffect(() => {
    initializePreloading(location.pathname);
  }, [location.pathname]);

  return (
    <div className="flex h-screen bg-rosen-bg-light">
      <Sidebar />
      <main className="flex-1 overflow-y-auto lg:ml-0">
        <Suspense fallback={<div>Cargando...</div>}>
          <Routes>
            <Route path="/vista-general" element={<VistaGeneralView />} />
            <Route path="/" element={<VistaGeneralView />} />
            <Route path="/analisis/dotacion" element={<AttendanceAnalysisView />} />
            <Route path="/analisis/horas-extras" element={<HorasExtrasView />} />
            <Route path="/analisis/puntualidad" element={<PuntualidadView />} />
            <Route path="/analisis/permisos" element={<PermisosView />} />
            <Route path="/reportes" element={<ReportsView title="Generador de Reportes" />} />
            <Route path="/configuracion" element={<SettingsView />} />
            <Route path="*" element={<PlaceholderView title="404 - Página No Encontrada" />} />
          </Routes>
        </Suspense>
      </main>
    </div>
  );
};

export default AppContent;