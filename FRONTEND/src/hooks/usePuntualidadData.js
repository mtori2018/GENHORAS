import { useState, useEffect, useCallback } from 'react';
import { fetchFilterOptions, fetchAllEmployees } from '../api/analysisApi';


const usePuntualidadData = () => {
  const [isInitialLoading, setIsInitialLoading] = useState(true);
  const [isBackgroundLoading, setIsBackgroundLoading] = useState(false);
  const [cachedData, setCachedData] = useState(null);
  const [loadingProgress, setLoadingProgress] = useState(0);
  const [error, setError] = useState(null);

  const getDefaultDateRange = () => {
    const endDate = new Date();
    const startDate = new Date();
    startDate.setMonth(startDate.getMonth() - 3);
    return {
      fechaInicio: startDate.toISOString().split('T')[0],
      fechaFin: endDate.toISOString().split('T')[0]
    };
  };

  const isCacheValid = useCallback(() => {
    try {
      const cached = localStorage.getItem('puntualidad_cache');
      if (!cached) return false;
      const { timestamp, version } = JSON.parse(cached);
      const maxAge = 7 * 24 * 60 * 60 * 1000;
      const isRecent = (Date.now() - timestamp) < maxAge;
      const isCorrectVersion = version === '2.4';
      return isRecent && isCorrectVersion;
    } catch {
      return false;
    }
  }, []);

  const getCachedData = useCallback(() => {
    try {
      const cached = localStorage.getItem('puntualidad_cache');
      if (!cached) return null;
      const { data } = JSON.parse(cached);
      return data;
    } catch {
      return null;
    }
  }, []);

  const preloadData = useCallback(async (isBackground = false) => {
    if (!isBackground) {
      setIsInitialLoading(true);
      setLoadingProgress(0);
    }
    setIsBackgroundLoading(true);
    setError(null);

    try {
      setLoadingProgress(10);
      const dateRange = getDefaultDateRange();
      
      setLoadingProgress(25);
      const filterOptions = await fetchFilterOptions();
      
      setLoadingProgress(50);
      const allEmployees = await fetchAllEmployees();
      
      setLoadingProgress(95);

      const summaryDataForCache = {
        filterOptions,
        allEmployees,
      };

      const cacheData = {
        data: summaryDataForCache,
        timestamp: Date.now(),
        version: '2.4',
        dateRange: dateRange
      };

      try {
        localStorage.setItem('puntualidad_cache', JSON.stringify(cacheData));
      } catch (e) {
        console.warn('No se pudo guardar el caché de resumen.', e);
        localStorage.removeItem('puntualidad_cache');
      }
      
      setCachedData(summaryDataForCache);
      
      if (!isBackground) {
        setLoadingProgress(100);
      }
    } catch (err) {
      console.error('❌ Error en precarga (directa):', err);
      setError(err.message || 'Error desconocido durante la precarga de datos.');
      setLoadingProgress(0);
    } finally {
      if (!isBackground) {
        setTimeout(() => {
          setIsInitialLoading(false);
        }, 1000);
      }
      setIsBackgroundLoading(false);
    }
  }, []);

  const initializeData = useCallback(async () => {
    setError(null);
    let loadedFromCache = false;

    if (isCacheValid()) {
      const cached = getCachedData();
      if (cached) {
        setCachedData(cached);
        loadedFromCache = true;
      }
    }

    if (loadedFromCache) {
      setIsInitialLoading(false);
      await preloadData(true);
    } else {
      setIsInitialLoading(true);
      await preloadData(false);
    }
  }, [isCacheValid, getCachedData, preloadData]);

  useEffect(() => {
    initializeData();
  }, [initializeData]);
  // Función para forzar recarga de datos
  const refreshData = useCallback(async () => {
    localStorage.removeItem('puntualidad_cache');
    await preloadData(false); // Forzar recarga completa
  }, [preloadData]);

  // Función para limpiar cache
  const clearCache = useCallback(() => {
    localStorage.removeItem('puntualidad_cache');
    setCachedData(null);
  }, []);

  return {
    // Estados
    isInitialLoading,
    isBackgroundLoading,
    cachedData,
    loadingProgress,
    error,
    
    // Funciones
    initializeData,
    refreshData,
    clearCache,
    
    // Utilidades
    isCacheValid: isCacheValid(),
    cacheTimestamp: cachedData?.timestamp || null,
    filterOptions: cachedData?.filterOptions || { fullMap: {} },
    allEmployees: cachedData?.allEmployees || []
  };
};

export default usePuntualidadData;
