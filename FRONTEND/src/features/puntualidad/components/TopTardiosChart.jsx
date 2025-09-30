import React, { useMemo } from 'react';
import { formatNumber } from '../../../utils/numberFormatter';

// Componente ProgressBar personalizado para este gráfico
const ProgressBar = ({ name, value, percentage, index, onClick }) => {
  // Paleta de colores rojos degradados usando clases de Tailwind
  const gradients = [
    'bg-gradient-to-r from-red-800 to-red-600',
    'bg-gradient-to-r from-red-700 to-red-500',
    'bg-gradient-to-r from-red-600 to-red-400',
    'bg-gradient-to-r from-red-500 to-red-400',
  ];
  const gradient = gradients[index] || gradients[gradients.length - 1];
  const textColor = index < 3 ? 'text-white' : 'text-red-900';

  return (
    <div 
      className="flex items-center mb-1.0 cursor-pointer group" 
      title={`Ver detalles de ${name}`}
      onClick={onClick}
    >
      <div className="w-1/3 text-xs text-gray-600 pr-2 text-right truncate group-hover:text-blue-600">
        {name}
      </div>
      <div className="w-2/3">
        <div className="bg-gray-200 rounded-full h-3 overflow-hidden">
          <div
            className={`${gradient} h-full rounded-full flex items-center justify-end pr-2 transition-all duration-300 ease-out`}
            style={{ width: `${percentage}%` }}
          >
            <span className={`${textColor} text-xs font-bold`}>
              {formatNumber(value)} {value === 1 ? 'vez' : 'veces'}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};

// Componente principal del gráfico refactorizado
export default function TopTardiosChart({ data = [], onBarClick }) {
  const chartData = useMemo(() => {
    if (!data || data.length === 0) {
      return { items: [], maxAtrasos: 0 };
    }

    // El valor de los atrasos está en la propiedad 'minutos', que en realidad es un conteo de "veces".
    const maxAtrasos = Math.max(...data.map(item => item.minutos || 0), 0);

    const items = data.map(item => ({
      ...item,
      name: item.nombreCorto,
      value: item.minutos,
      // Calculamos el porcentaje del ancho de la barra en relación al máximo
      percentage: maxAtrasos > 0 ? ((item.minutos || 0) / maxAtrasos) * 100 : 0,
    }));

    return { items, maxAtrasos };
  }, [data]);

  if (chartData.items.length === 0) {
    return <p className="text-gray-500 text-center mt-10">No hay datos de atrasos para mostrar.</p>;
  }

  return (
    <div className="w-full">
      {chartData.items.map((item, index) => (
        <ProgressBar
          key={item.rut || index}
          name={item.name}
          value={item.value}
          percentage={item.percentage}
          index={index}
          onClick={() => onBarClick && onBarClick(item, 'tarde')}
        />
      ))}
    </div>
  );
}
