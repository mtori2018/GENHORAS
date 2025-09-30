import React, { useMemo } from 'react';
import { FiHelpCircle } from 'react-icons/fi';
import { formatNumber } from '../../utils/numberFormatter';

const ProgressBar = ({ name, value, percentage, index }) => {
  const gradients = [
    'bg-gradient-to-r from-emerald-700 to-green-500',
    'bg-gradient-to-r from-emerald-600 to-green-400',
    'bg-gradient-to-r from-emerald-500 to-green-300',
    'bg-gradient-to-r from-emerald-400 to-green-200',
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

const GraficoNegocios = React.memo(({ data = [] }) => {
  const chartData = useMemo(() => {
    if (!data || !Array.isArray(data) || data.length === 0) {
      return [];
    }

    return data
      .map((item) => {
        const percentage = item.total_horarios_validos > 0 
          ? ((item.total_puntuales / item.total_horarios_validos) * 100)
          : 0;
        return {
          name: item.negocio,
          value: percentage,
        };
      })
      .sort((a, b) => b.value - a.value); // Ordenar de mayor a menor

  }, [data]);

  return (
    <div className="p-4 h-full">
      <div className="flex items-center mb-4">
        <h4 className="text-md font-semibold text-gray-700">Puntualidad por Negocio</h4>
        <div className="relative ml-2 group">
          <FiHelpCircle className="text-gray-500 cursor-pointer" />
          <div className="absolute bottom-full mb-2 w-72 bg-gray-800 text-white text-xs rounded-lg py-2 px-3 opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none z-10">
            Este gráfico desglosa la puntualidad por cada área de negocio. Se calcula como el porcentaje de registros de entrada que son puntuales o tempranos, dividido por el total de registros con un horario programado válido (excluyendo días 'Libres' y 'Festivos'). Permite identificar áreas de alto y bajo rendimiento en cuanto a disciplina horaria.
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
});

export default GraficoNegocios;
