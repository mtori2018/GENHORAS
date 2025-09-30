import React, { useState, useEffect, useRef, memo } from 'react';

/**
 * Componente para carga lazy con Intersection Observer
 * Carga contenido solo cuando es visible en viewport
 */
const LazyLoader = memo(({ 
  children, 
  fallback = null,
  threshold = 0.1,
  rootMargin = '100px',
  triggerOnce = true,
  minHeight = 'min-h-64',
  className = '',
  disabled = false // Para deshabilitar lazy loading en casos específicos
}) => {
  const [isVisible, setIsVisible] = useState(disabled);
  const [hasTriggered, setHasTriggered] = useState(disabled);
  const containerRef = useRef(null);
  const observerRef = useRef(null);

  useEffect(() => {
    // Si está deshabilitado, mostrar contenido inmediatamente
    if (disabled) {
      setIsVisible(true);
      setHasTriggered(true);
      return;
    }

    // Si ya se activó y triggerOnce está habilitado, no hacer nada
    if (hasTriggered && triggerOnce) {
      return;
    }

    const currentContainer = containerRef.current;
    if (!currentContainer) return;

    // Crear Intersection Observer
    observerRef.current = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setIsVisible(true);
          
          if (triggerOnce) {
            setHasTriggered(true);
            // Desconectar observer si solo queremos activar una vez
            observerRef.current?.disconnect();
          }
        } else if (!triggerOnce) {
          // Si triggerOnce es false, ocultar cuando sale del viewport
          setIsVisible(false);
        }
      },
      {
        threshold: Array.isArray(threshold) ? threshold : [threshold],
        rootMargin
      }
    );

    // Observar el contenedor
    observerRef.current.observe(currentContainer);

    // Cleanup
    return () => {
      if (observerRef.current) {
        observerRef.current.disconnect();
      }
    };
  }, [threshold, rootMargin, triggerOnce, hasTriggered, disabled]);

  // Cleanup al desmontar
  useEffect(() => {
    return () => {
      if (observerRef.current) {
        observerRef.current.disconnect();
      }
    };
  }, []);

  return (
    <div 
      ref={containerRef} 
      className={`w-full ${minHeight} ${className}`}
      data-lazy-loader="true"
    >
      {isVisible ? children : fallback}
    </div>
  );
});

LazyLoader.displayName = 'LazyLoader';

/**
 * Hook para lazy loading programático
 */
export const useLazyLoading = (options = {}) => {
  const {
    threshold = 0.1,
    rootMargin = '100px',
    triggerOnce = true
  } = options;

  const [isVisible, setIsVisible] = useState(false);
  const [hasTriggered, setHasTriggered] = useState(false);
  const ref = useRef(null);

  useEffect(() => {
    const currentElement = ref.current;
    if (!currentElement) return;

    if (hasTriggered && triggerOnce) return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setIsVisible(true);
          
          if (triggerOnce) {
            setHasTriggered(true);
            observer.disconnect();
          }
        } else if (!triggerOnce) {
          setIsVisible(false);
        }
      },
      { threshold, rootMargin }
    );

    observer.observe(currentElement);

    return () => observer.disconnect();
  }, [threshold, rootMargin, triggerOnce, hasTriggered]);

  return { ref, isVisible, hasTriggered };
};

/**
 * Componente especializado para gráficos
 */
export const LazyChart = memo(({ 
  children, 
  data = [], 
  minDataLength = 1,
  fallback = null,
  loadingTitle = "Cargando gráfico...",
  emptyTitle = "Sin datos para mostrar",
  height = "h-64",
  ...lazyProps 
}) => {
  // Determinar qué mostrar basado en datos
  const hasData = Array.isArray(data) ? data.length >= minDataLength : !!data;
  
  // Fallback por defecto si no se proporciona
  const defaultFallback = (
    <div className={`${height} flex flex-col items-center justify-center bg-gray-50 rounded-lg border-2 border-dashed border-gray-300`}>
      <div className="animate-pulse">
        <div className="w-16 h-16 bg-gray-300 rounded mb-4"></div>
        <div className="h-4 bg-gray-300 rounded w-32 mb-2"></div>
        <div className="h-3 bg-gray-200 rounded w-24"></div>
      </div>
      <p className="text-gray-500 text-sm mt-4">
        {hasData ? loadingTitle : emptyTitle}
      </p>
    </div>
  );

  // Si no hay datos suficientes, mostrar mensaje
  if (!hasData) {
    return (
      <div className={`${height} flex items-center justify-center bg-gray-50 rounded-lg border border-gray-200`}>
        <p className="text-gray-500 text-sm">{emptyTitle}</p>
      </div>
    );
  }

  return (
    <LazyLoader 
      fallback={fallback || defaultFallback}
      minHeight={height}
      {...lazyProps}
    >
      {children}
    </LazyLoader>
  );
});

LazyChart.displayName = 'LazyChart';

export default LazyLoader;
