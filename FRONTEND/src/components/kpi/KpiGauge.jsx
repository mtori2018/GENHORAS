import React from 'react';

const KpiGauge = ({ value, thresholds, unit = '%' }) => {
  // thresholds: [{ min: 0, max: 90, color: 'red' }, { min: 90, max: 97, color: 'yellow' }, { min: 97, max: 100, color: 'green' }]
  // value: el valor actual del KPI

  const normalizedValue = Math.max(0, Math.min(100, parseFloat(value)));

  // Determinar el color de la barra de progreso
  let progressBarColorClass = 'bg-gray-400';
  if (thresholds && thresholds.length > 0) {
    for (const threshold of thresholds) {
      if (normalizedValue >= threshold.min && normalizedValue <= threshold.max) {
        progressBarColorClass = `bg-${threshold.color}-600`; // Color de la barra de progreso
        break;
      }
    }
  }

  return (
    <div className="w-full max-w-[150px] mx-auto">
      <div className="relative h-2 rounded-full overflow-hidden flex"> {/* Contenedor de la barra de base */}
        {/* Secciones de color de la barra de base */}
        {thresholds.map((threshold, index) => (
          <div
            key={index}
            className={`h-full flex-1 bg-${threshold.color}-200`} // Tonos claros para las secciones de color
            style={{ width: `${100 / thresholds.length}%` }}
          ></div>
        ))}
        {/* Barra de progreso que se llena */}
        <div
          className={`absolute top-0 left-0 h-full rounded-full ${progressBarColorClass}`}
          style={{ width: `${normalizedValue}%` }}
        ></div>
        {/* Marcador vertical */}
        <div
          className={`absolute top-0 h-full w-0.5 rounded-full transform -translate-x-1/2 ${progressBarColorClass}`}
          style={{ left: `${normalizedValue}%` }}
        ></div>
      </div>
      <div className="flex justify-between text-[0.5rem] text-gray-500 mt-1">
        {thresholds.map((threshold, index) => (
          <span key={index} className="flex-1 text-center">
            {threshold.min}{unit}
          </span>
        ))}
        <span className="flex-1 text-center">
            {thresholds[thresholds.length - 1].max}{unit}
        </span>
      </div>
      <div className="text-center mt-1 text-sm font-bold text-gray-800">
        {normalizedValue.toFixed(1)}{unit}
      </div>
    </div>
  );
};

export default KpiGauge;
