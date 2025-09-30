import React, { useMemo, useCallback } from "react";
import { formatNumber } from "../utils/numberFormatter.js"; // Importar formatNumber

const HorasExtrasPorNegocioBar = React.memo(({ data, alreadySorted = false, topN, centroCostoId }) => {
  const processedData = useMemo(() => {
    const filtered = Array.isArray(data)
      ? data.filter(item =>
          (item.permanenciaAutorizadaHoras || 0) > 0 &&
          item.negocio !== 'Desconocido' &&
          (centroCostoId ? item.centroCostoId === centroCostoId : true)
        )
      : [];

    let currentSortedData = alreadySorted ? filtered : [...filtered].sort((a, b) => (b.permanenciaAutorizadaHoras || 0) - (a.permanenciaAutorizadaHoras || 0));

    if (topN && topN > 0) {
      currentSortedData = currentSortedData.slice(0, topN);
    }
    return currentSortedData;
  }, [data, alreadySorted, topN]);

  const maxValue = useMemo(() => {
    return processedData.length > 0 ? Math.max(...processedData.map(item => item.permanenciaAutorizadaHoras || 0)) : 1;
  }, [processedData]);

  const renderBar = useCallback((item, index) => {
    const itemValue = item.permanenciaAutorizadaHoras || 0;
    const baseBarWidth = maxValue > 0 ? (itemValue / maxValue) * 100 : 0;
    const minVisibleWidth = 2; // Porcentaje mínimo para que la barra sea visible
    const barWidth = itemValue > 0 && baseBarWidth < minVisibleWidth ? minVisibleWidth : baseBarWidth;
    const hoursLabel = `${formatNumber(itemValue, { minimumFractionDigits: 1, maximumFractionDigits: 1 })}h`;

    // Umbral para decidir si el nombre del negocio cabe dentro de la barra
    const minBarWidthForBusinessNameInside = 30; // Porcentaje
    const showBusinessNameOutside = barWidth < minBarWidthForBusinessNameInside;

    return (
      <div key={index} className="flex items-center h-[30px] mb-2">
        {/* Valor de las horas, siempre a la izquierda */}
        <span className="text-sm text-gray-700 pr-2 text-right whitespace-nowrap min-w-[60px]">
          {hoursLabel}
        </span>

        {/* Contenedor de la barra con posicionamiento relativo */}
        <div className="flex-1 flex items-center">
          <div className="relative h-6" style={{ width: `${barWidth}%` }}>
            <div
              className={`h-full rounded-md flex items-center justify-start px-2 ${
                index === 0 ? 'bg-gradient-to-r from-blue-700 to-blue-500' :
                index === 1 ? 'bg-gradient-to-r from-blue-600 to-blue-400' :
                index === 2 ? 'bg-gradient-to-r from-blue-500 to-blue-300' :
                'bg-gradient-to-r from-blue-400 to-blue-200'
              }`}
            >
              {!showBusinessNameOutside && (
                <span className="text-white text-xs font-bold whitespace-nowrap truncate">
                  {(item.negocio || 'N/A').toUpperCase()}
                </span>
              )}
            </div>
            {showBusinessNameOutside && (
              <span className="absolute left-full ml-2 top-1/2 -translate-y-1/2 text-sm text-gray-700 whitespace-nowrap truncate">
                {(item.negocio || 'N/A').toUpperCase()}
              </span>
            )}
          </div>
        </div>
      </div>
    );
  }, [maxValue]);

  if (processedData.length === 0) {
    return (
      <div className="flex items-center justify-center h-full text-gray-500">
        No hay datos para mostrar.
      </div>
    );
  }

  return (
    <div className="w-full h-[500px] p-4 flex flex-col bg-gradient-to-br from-gray-50 to-gray-200 border border-gray-300 shadow-lg rounded-xl">
      <h3 className="text-lg font-semibold mb-4 text-gray-800">Horas Extras por Negocio</h3>
      <div className="flex-1 flex flex-col justify-start space-y-3">
        {processedData.map(renderBar)}
      </div>
      <div className="flex justify-between text-xs text-gray-500 mt-2 px-[100px]">
        <span>0</span>
        <span>{formatNumber(maxValue, { minimumFractionDigits: 1, maximumFractionDigits: 1 })}h</span>
      </div>
    </div>
  );
});

export default HorasExtrasPorNegocioBar;
