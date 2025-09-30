import React, { useMemo } from 'react';
import { formatNumber } from '../utils/numberFormatter';

// Componente ProgressBar personalizado para este gráfico
const ProgressBar = ({ name, value, percentage, index, onClick }) => {
  // Paleta de colores verdes para llegadas tempranas
  const gradients = [
    'bg-gradient-to-r from-green-700 to-green-500',
    'bg-gradient-to-r from-green-600 to-green-400',
    'bg-gradient-to-r from-green-500 to-green-300',
    'bg-gradient-to-r from-green-400 to-green-200',
  ];
  const gradient = gradients[index] || gradients[gradients.length - 1];
  const textColor = index < 2 ? 'text-white' : 'text-green-800';

  return (
    <div 
      className="flex items-center mb-0.9 cursor-pointer group" 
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
export default function TopTempranasVecesView({ data = [], onWorkerClick }) {
  const chartData = useMemo(() => {
    if (!data || data.length === 0) {
      return { items: [], maxVeces: 0 };
    }

    const maxVeces = Math.max(...data.map(item => item.vecesTemprano || 0), 0);

    const items = data.map(item => ({
      ...item,
      name: item.nombreCorto,
      value: item.vecesTemprano,
      percentage: maxVeces > 0 ? ((item.vecesTemprano || 0) / maxVeces) * 100 : 0,
    }));

    return { items, maxVeces };
  }, [data]);

  if (chartData.items.length === 0) {
    return <p className="text-gray-500 text-center mt-10">No hay datos de llegadas tempranas para mostrar.</p>;
  }

  return (
    <>
      <p className="text-sm text-rosen-gray-500 mb-2">
        Conteo de llegadas tempranas (veces). 
      </p>
      <p className="text-xs text-blue-600 mb-4 font-medium">
        💡 Haz click en cualquier barra para ver el historial completo del trabajador
      </p>
      <div className="w-full mt-4">
        {chartData.items.map((item, index) => (
          <ProgressBar
            key={item.rut || index}
            name={item.name}
            value={item.value}
            percentage={item.percentage}
            index={index}
            onClick={() => onWorkerClick && onWorkerClick(item, 'temprano')}
          />
        ))}
      </div>
    </>
  );
}
