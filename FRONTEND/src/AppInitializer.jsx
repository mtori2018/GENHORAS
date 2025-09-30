import React from 'react';
import usePuntualidadData from './hooks/usePuntualidadData';
import AppContent from './AppContent'; // Asumiendo que AppContent se mueve a su propio archivo
import GlobalLoadingScreen from './GlobalLoadingScreen'; // Asumiendo que GlobalLoadingScreen se mueve

const AppInitializer = () => {
  const { isInitialLoading, loadingProgress, error } = usePuntualidadData();

  if (isInitialLoading) {
    return <GlobalLoadingScreen loadingProgress={loadingProgress} />;
  }

  if (error) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-red-100 text-red-800 p-4">
        Error al cargar la aplicación: {error}
      </div>
    );
  }

  return <AppContent />;
};

export default AppInitializer;