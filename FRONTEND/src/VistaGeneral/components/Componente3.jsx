import React, { useMemo } from 'react';
import { FiHelpCircle } from 'react-icons/fi';
import { formatNumber } from '../../utils/numberFormatter';

const ProgressBar = ({ name, value, percentage, index }) => {
  const gradients = [
    'bg-gradient-to-r from-orange-600 to-amber-400',
    'bg-gradient-to-r from-orange-500 to-amber-300',
    'bg-gradient-to-r from-orange-400 to-amber-200',
    'bg-gradient-to-r from-orange-300 to-amber-100',
  ];
  const gradient = gradients[index] || gradients[gradients.length - 1];
  const textColor = index < 2 ? 'text-white' : 'text-teal-800';

  return (
    <div className="flex items-center mb-2" title={`${percentage}%`}>
      <div className="w-1/3 text-xs text-gray-600 pr-2 text-right">{name}</div>
      <div className="w-2/3">
        <div className="bg-gray-200 rounded-full h-4 overflow-hidden">
          <div
            className={`${gradient} h-full rounded-full flex items-center justify-center ${textColor} text-xs font-bold`}
            style={{ width: `${value}%` }}
          >
            {percentage}%
          </div>
        </div>
      </div>
    </div>
  );
};

const GraficoIID = ({ data = {} }) => {
  const chartData = useMemo(() => {
    if (!data || Object.keys(data).length === 0) {
      return [];
    }

    return Object.entries(data)
      .map(([negocio, iidData]) => {
        const { programados, modificadas, noProgramados } = iidData;
        const percentage = programados > 0 
          ? (1 - (modificadas + noProgramados) / programados) * 100
          : 0;
        return {
          name: negocio,
          value: Math.max(0, percentage), // Asegurarse de que no sea negativo
        };
      })
      .sort((a, b) => b.value - a.value); // Ordenar de mayor a menor

  }, [data]);

  return (
    <div className="p-4 h-full">
      <div className="flex items-center mb-4">
        <h4 className="text-md font-semibold text-gray-700">IID por Negocio</h4>
        <div className="relative ml-2 group">
          <FiHelpCircle className="text-gray-500 cursor-pointer" />
          <div className="absolute bottom-full mb-2 w-72 bg-gray-800 text-white text-xs rounded-lg py-2 px-3 opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none z-10">
            El Índice de Integridad de Datos (IID) evalúa la calidad y fiabilidad de los registros horarios. Un IID del 100% significa que todos los registros se basan en horarios programados y no contienen modificaciones manuales. La fórmula es: (1 - (Marcas Modificadas + Registros No Programados) / Total de Horarios Programados) * 100.
            <div className="absolute top-full left-1/2 -translate-x-1/2 w-0 h-0 border-x-4 border-x-transparent border-t-4 border-t-gray-800"></div>
          </div>
        </div>
      </div>
      <div>
        {chartData.length > 0 ? (
          chartData.map((item, index) => (
            <ProgressBar 
              key={item.name} 
              name={item.name} 
              value={item.value} 
              percentage={formatNumber(item.value, { minimumFractionDigits: 1, maximumFractionDigits: 1 })} 
              index={index}
            />
          ))
        ) : (
          <p className="text-gray-500 text-center mt-4">No hay datos para mostrar.</p>
        )}
      </div>
    </div>
  );
};

export default GraficoIID;
