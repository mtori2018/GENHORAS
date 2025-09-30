import React from 'react';

/**
 * Skeleton para gráficos - Muestra estructura mientras carga
 */
const ChartSkeleton = ({ 
  height = "h-64", 
  title = "Cargando gráfico...",
  showBars = true,
  showLegend = false 
}) => {
  return (
    <div className={`${height} bg-white rounded-lg border border-gray-200 p-4 animate-pulse`}>
      {/* Header del gráfico */}
      <div className="flex items-center justify-between mb-4">
        <div className="h-6 bg-gray-300 rounded w-48"></div>
        <div className="h-4 bg-gray-200 rounded w-20"></div>
      </div>

      {/* Área del gráfico */}
      <div className="flex items-end justify-between h-full space-x-2 pb-8">
        {showBars && (
          <>
            {/* Barras simuladas */}
            <div className="bg-gray-300 rounded-t w-8 h-3/4"></div>
            <div className="bg-gray-300 rounded-t w-8 h-1/2"></div>
            <div className="bg-gray-300 rounded-t w-8 h-full"></div>
            <div className="bg-gray-300 rounded-t w-8 h-2/3"></div>
            <div className="bg-gray-300 rounded-t w-8 h-1/3"></div>
            <div className="bg-gray-300 rounded-t w-8 h-4/5"></div>
            <div className="bg-gray-300 rounded-t w-8 h-1/4"></div>
            <div className="bg-gray-300 rounded-t w-8 h-3/5"></div>
          </>
        )}
      </div>

      {/* Leyenda opcional */}
      {showLegend && (
        <div className="flex justify-center space-x-4 mt-4">
          <div className="flex items-center space-x-2">
            <div className="w-3 h-3 bg-gray-300 rounded"></div>
            <div className="h-3 bg-gray-300 rounded w-16"></div>
          </div>
          <div className="flex items-center space-x-2">
            <div className="w-3 h-3 bg-gray-300 rounded"></div>
            <div className="h-3 bg-gray-300 rounded w-16"></div>
          </div>
        </div>
      )}

      {/* Texto de carga */}
      <div className="absolute inset-0 flex items-center justify-center">
        <div className="text-gray-500 text-sm font-medium">{title}</div>
      </div>
    </div>
  );
};

/**
 * Skeleton específico para gráfico de pie
 */
export const PieChartSkeleton = ({ height = "h-64", title = "Cargando distribución..." }) => {
  return (
    <div className={`${height} bg-white rounded-lg border border-gray-200 p-4 animate-pulse`}>
      {/* Header */}
      <div className="flex items-center justify-between mb-4">
        <div className="h-6 bg-gray-300 rounded w-40"></div>
        <div className="h-4 bg-gray-200 rounded w-16"></div>
      </div>

      {/* Círculo del pie chart */}
      <div className="flex items-center justify-center h-full">
        <div className="w-32 h-32 bg-gray-300 rounded-full relative">
          {/* Simulación de segmentos */}
          <div className="absolute inset-0 rounded-full border-8 border-gray-400 border-t-gray-500 border-r-gray-500"></div>
        </div>
      </div>

      {/* Texto de carga */}
      <div className="absolute inset-0 flex items-center justify-center">
        <div className="text-gray-500 text-sm font-medium">{title}</div>
      </div>
    </div>
  );
};

/**
 * Skeleton para gráfico de líneas/área
 */
export const LineChartSkeleton = ({ height = "h-64", title = "Cargando tendencias..." }) => {
  return (
    <div className={`${height} bg-white rounded-lg border border-gray-200 p-4 animate-pulse`}>
      {/* Header */}
      <div className="flex items-center justify-between mb-4">
        <div className="h-6 bg-gray-300 rounded w-44"></div>
        <div className="h-4 bg-gray-200 rounded w-24"></div>
      </div>

      {/* Área del gráfico con línea simulada */}
      <div className="relative h-full">
        {/* Líneas de grid horizontales */}
        <div className="absolute inset-0 flex flex-col justify-between">
          <div className="h-px bg-gray-200 w-full"></div>
          <div className="h-px bg-gray-200 w-full"></div>
          <div className="h-px bg-gray-200 w-full"></div>
          <div className="h-px bg-gray-200 w-full"></div>
        </div>
        
        {/* Línea de tendencia simulada */}
        <div className="absolute inset-0 flex items-center">
          <svg className="w-full h-20" viewBox="0 0 300 80">
            <path
              d="M10,60 Q50,20 100,40 T200,30 T290,50"
              stroke="#d1d5db"
              strokeWidth="3"
              fill="none"
              className="animate-pulse"
            />
          </svg>
        </div>
      </div>

      {/* Texto de carga */}
      <div className="absolute inset-0 flex items-center justify-center">
        <div className="text-gray-500 text-sm font-medium">{title}</div>
      </div>
    </div>
  );
};

export default ChartSkeleton;
