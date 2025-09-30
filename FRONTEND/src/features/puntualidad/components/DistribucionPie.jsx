import React, { useMemo, useState } from 'react';
import { formatNumber } from '../../../utils/numberFormatter';

const COLORS = {
  Tempranos: '#10b981', // Verde
  Puntuales: '#3b82f6', // Azul
  Tardíos: '#ef4444',   // Rojo
};

export default function DistribucionPie({ data = [], onSegmentClick }) {
  const [hoveredSegment, setHoveredSegment] = useState(null);

  const chartData = useMemo(() => {
    if (!data || data.length === 0) {
      return { segments: [], totalValue: 0, conicGradient: 'bg-gray-100' };
    }

    const totalValue = data.reduce((sum, item) => sum + item.value, 0);
    if (totalValue === 0) {
      return { segments: data, totalValue: 0, conicGradient: 'bg-gray-100' };
    }

    let accumulatedPercentage = 0;
    const gapPercentage = 0.5; // Espacio entre segmentos

    const segments = data.map(item => {
      const percentage = (item.value / totalValue) * 100;
      return {
        ...item,
        percentage,
        color: item.color || COLORS[item.name] || '#ccc',
      };
    });

    const gradientParts = [];
    segments.forEach(s => {
      const startAngle = accumulatedPercentage;
      const endAngle = accumulatedPercentage + s.percentage - gapPercentage;
      if (startAngle < endAngle) {
        gradientParts.push(`${s.color} ${startAngle}% ${endAngle}%`);
      }
      accumulatedPercentage += s.percentage;
    });

    const conicGradient = `conic-gradient(${gradientParts.join(', ')})`;

    return { segments, totalValue, conicGradient };
  }, [data]);

  const handleSegmentClick = (segment) => {
    if (onSegmentClick) {
      // Recharts pasaba el payload completo, aquí simulamos una estructura similar
      onSegmentClick({ name: segment.name, value: segment.value, percentage: segment.percentage });
    }
  };

  const centerText = hoveredSegment 
    ? `${formatNumber(hoveredSegment.percentage, { maximumFractionDigits: 1 })}%`
    : null;

  return (
    <div className="flex flex-col md:flex-row items-center justify-center gap-8 p-4 h-80">
      <div 
        className="relative w-48 h-48 rounded-full transition-all duration-300"
        style={{ background: chartData.conicGradient }}
        onMouseLeave={() => setHoveredSegment(null)}
      >
        <div className="absolute inset-0 flex items-center justify-center">
          <div className="w-24 h-24 bg-white rounded-full flex items-center justify-center shadow-inner">
            <span className="text-2xl font-bold text-gray-700">{centerText}</span>
          </div>
        </div>
      </div>
      
      <div className="flex flex-col gap-3">
        {chartData.segments.map(segment => (
          <div 
            key={segment.name}
            className="flex items-center gap-3 cursor-pointer group"
            onClick={() => handleSegmentClick(segment)}
            onMouseEnter={() => setHoveredSegment(segment)}
            onMouseLeave={() => setHoveredSegment(null)}
          >
            <div 
              className="w-4 h-4 rounded-sm transition-transform duration-200 group-hover:scale-110" 
              style={{ backgroundColor: segment.color }}
            ></div>
            <div className="flex flex-col">
              <span className="text-sm font-medium text-gray-700 transition-colors duration-200 group-hover:text-blue-600">{segment.name}</span>
              <span className="text-xs text-gray-500">
                {formatNumber(segment.value)} registros ({formatNumber(segment.percentage, { maximumFractionDigits: 1 })}%)
              </span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
