/**
 * Sistema de preloading inteligente para componentes lazy
 * Precarga componentes basado en la navegación del usuario
 */

// Cache de componentes precargados
const preloadCache = new Map();

/**
 * Precargar un componente lazy de manera asíncrona
 */
export const preloadComponent = async (importFunction, componentName) => {
  if (preloadCache.has(componentName)) {
    return preloadCache.get(componentName);
  }

  try {
    const componentPromise = importFunction();
    preloadCache.set(componentName, componentPromise);
    await componentPromise;
    return componentPromise;
  } catch (error) {
    preloadCache.delete(componentName);
    throw error;
  }
};

/**
 * Precargar múltiples componentes
 */
export const preloadComponents = async (components) => {
  const promises = components.map(({ importFunction, name }) => 
    preloadComponent(importFunction, name)
  );
  
  try {
    await Promise.all(promises);
  } catch (error) {
    // Fallar silenciosamente - el lazy loading normal funcionará
  }
};

/**
 * Preloading basado en rutas
 */
export const preloadRouteComponents = {
  // Precargar componentes del dashboard cuando el usuario está en home
  // La ruta principal ahora es VistaGeneral, no necesita precarga específica aquí a menos que se añadan componentes lazy a VistaGeneral
  '/': () => preloadComponents([]),

  // Precargar modales de puntualidad cuando está en esa vista
  '/analisis/puntualidad': () => preloadComponents([
    {
      name: 'BehaviorAnalysisModal',
      importFunction: () => import('../features/puntualidad/modals/BehaviorAnalysisModal.jsx')
    },
    {
      name: 'WorkerHistoryModal', 
      importFunction: () => import('../features/puntualidad/modals/WorkerHistoryModal.jsx')
    },
    {
      name: 'LlegadasTardiasModal',
      importFunction: () => import('../features/puntualidad/modals/LlegadasTardiasModal.jsx')
    }
  ]),

  // Precargar componentes de horas extras
  '/analisis/horas-extras': () => preloadComponents([
    {
      name: 'HorasExtrasCharts',
      importFunction: () => import('recharts')
    }
  ])
};

/**
 * Hook para preloading automático basado en hover
 */
export const usePreloadOnHover = () => {
  const preloadOnHover = (componentImport, componentName) => {
    return {
      onMouseEnter: () => {
        preloadComponent(componentImport, componentName);
      }
    };
  };

  return { preloadOnHover };
};

/**
 * Preloading basado en Intersection Observer
 * Precarga cuando el elemento está cerca del viewport
 */
export const createPreloadObserver = (preloadDistance = '200px') => {
  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          const { componentImport, componentName } = entry.target.dataset;
          if (componentImport && componentName) {
            // Evaluar la función de import de manera segura
            try {
              const importFn = new Function('return ' + componentImport)();
              preloadComponent(importFn, componentName);
            } catch (error) {
              // Fallar silenciosamente
            }
          }
        }
      });
    },
    {
      rootMargin: preloadDistance,
      threshold: 0
    }
  );

  return observer;
};

/**
 * Preloading inteligente basado en patrones de navegación
 */
export const intelligentPreload = {
  // Precargar la siguiente ruta más probable
  predictNextRoute: (currentPath) => {
    const patterns = {
      '/': ['/analisis/puntualidad', '/analisis/horas-extras'], // Desde home, probablemente van a análisis
      '/analisis/puntualidad': ['/analisis/horas-extras', '/reportes'], // Desde puntualidad a otras vistas
      '/analisis/horas-extras': ['/analisis/puntualidad', '/reportes'],
      '/analisis/dotacion': ['/analisis/puntualidad', '/reportes']
    };

    const nextRoutes = patterns[currentPath] || [];
    nextRoutes.forEach(route => {
      if (preloadRouteComponents[route]) {
        // Precargar con delay para no interferir con la carga actual
        setTimeout(() => {
          preloadRouteComponents[route]();
        }, 1000);
      }
    });
  },

  // Precargar basado en tiempo en página
  preloadAfterTime: (timeMs = 3000) => {
    setTimeout(() => {
      // Precargar componentes comunes después de un tiempo
      preloadComponents([
        {
          name: 'SimpleKpiModal',
          importFunction: () => import('../components/modals/SimpleKpiModal.jsx')
        },
        {
          name: 'LoadingSkeleton',
          importFunction: () => import('../components/LoadingSkeleton.jsx')
        }
      ]);
    }, timeMs);
  }
};

/**
 * Inicializar preloading automático
 */
export const initializePreloading = (currentPath) => {
  // Preloading inmediato para la ruta actual
  if (preloadRouteComponents[currentPath]) {
    preloadRouteComponents[currentPath]();
  }

  // Preloading predictivo
  intelligentPreload.predictNextRoute(currentPath);

  // Preloading temporal
  intelligentPreload.preloadAfterTime();
};

export default {
  preloadComponent,
  preloadComponents,
  preloadRouteComponents,
  usePreloadOnHover,
  createPreloadObserver,
  intelligentPreload,
  initializePreloading
};
