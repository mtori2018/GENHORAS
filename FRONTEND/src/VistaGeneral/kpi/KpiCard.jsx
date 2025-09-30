import React, { useMemo } from 'react';
import { FiHelpCircle } from 'react-icons/fi';

// Helper function to get the color class based on the value and thresholds
const getColorFromValue = (value, thresholds) => {
  const numericValue = parseFloat(value);
  if (isNaN(numericValue) || !thresholds) return 'gray';

  for (const threshold of thresholds) {
    if (numericValue >= threshold.min && numericValue <= threshold.max) {
      return threshold.color;
    }
  }
  return 'gray';
};

export const KpiCard = ({ title, value, unit, icon, loading, error, tooltipText, metaText, statusIcon, thresholds }) => {
  const mainColor = getColorFromValue(value, thresholds);

  const colorClasses = {
    red: { text: 'text-red-600', bg: 'bg-red-500' },
    yellow: { text: 'text-yellow-500', bg: 'bg-yellow-500' },
    green: { text: 'text-green-600', bg: 'bg-green-500' },
    gray: { text: 'text-gray-600', bg: 'bg-gray-500' },
  };

  const textColorClass = colorClasses[mainColor]?.text || colorClasses.gray.text;
  const bgColorClass = colorClasses[mainColor]?.bg || colorClasses.gray.bg;

  const legendItems = useMemo(() => {
    // Ensure we have at least the three expected thresholds
    if (!thresholds || thresholds.length < 3) return [];

    const greenThreshold = thresholds.find(t => t.color === 'green');
    const yellowThreshold = thresholds.find(t => t.color === 'yellow');
    const redThreshold = thresholds.find(t => t.color === 'red');

    // If we don't have the standard thresholds, return a generic fallback
    if (!greenThreshold || !yellowThreshold || !redThreshold) {
      const sorted = [...thresholds].sort((a, b) => b.max - a.max);
      return sorted.map(t => ({
        color: t.color,
        label: `${t.min}-${t.max}%`,
        bg: colorClasses[t.color]?.bg,
      }));
    }

    // Generate labels based on the specific logic from user feedback
    return [
      {
        color: 'green',
        label: `>= ${greenThreshold.min}%`, // e.g., >= 98.1%
        bg: colorClasses.green.bg,
      },
      {
        color: 'yellow',
        label: `< ${greenThreshold.min}%`, // e.g., < 98.1%
        bg: colorClasses.yellow.bg,
      },
      {
        color: 'red',
        label: `<= ${yellowThreshold.min}%`, // e.g., <= 95%
        bg: colorClasses.red.bg,
      },
    ];
  }, [thresholds]);

  return (
    <div className="bg-white p-4 rounded-lg shadow-md hover:shadow-lg transition-shadow duration-200 flex flex-col justify-between h-full">
      {/* Header */}
      <div className="flex items-start justify-between">
        <div className="flex items-center">
          <p className="text-base font-medium text-gray-700">{title}</p>
          {tooltipText && (
            <div className="relative ml-2 group">
              <FiHelpCircle className="text-gray-400 cursor-pointer" />
              <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 w-64 bg-gray-800 text-white text-xs rounded-lg py-2 px-3 opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none z-10">
                {tooltipText}
                <div className="absolute top-full left-1/2 -translate-x-1/2 w-0 h-0 border-x-4 border-x-transparent border-t-4 border-t-gray-800"></div>
              </div>
            </div>
          )}
        </div>
        <div className={`text-2xl ${textColorClass}`}>
          {icon}
        </div>
      </div>

      {/* Body */}
      <div className="flex-grow flex items-center mt-2 space-x-4">
        {/* Legend */}
        {thresholds && (
          <div className="flex flex-col space-y-1">
            {legendItems.map((item, index) => (
              <div key={index} className="flex items-center space-x-2">
                <div className={`w-3 h-3 rounded-full ${item.bg}`}></div>
                <span className="text-xs text-gray-500 w-20">{item.label}</span>
              </div>
            ))}
          </div>
        )}

        {/* Main Content */}
        <div className="flex-grow">
          {loading ? (
            <p className="text-2xl font-bold text-gray-900 animate-pulse">Cargando...</p>
          ) : error ? (
            <p className="text-lg font-bold text-red-500">{error}</p>
          ) : (
            <>
              <div className="flex items-baseline space-x-2">
                <p className={`text-3xl font-bold ${textColorClass}`}>{value}{unit}</p>
                <div className={`text-xl ${textColorClass}`}>{statusIcon}</div>
              </div>
               <div className="flex items-baseline space-x-2">
                {metaText && <span className="text-sm text-gray-500">{metaText}</span>}
              </div>
              <div className="w-full bg-gray-200 rounded-full h-3 mt-2">
                <div 
                  className={`${bgColorClass} h-3 rounded-full`}
                  style={{ width: `${value}%` }}
                ></div>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
