import React from 'react';
import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer, Legend } from 'recharts';
import { FiPieChart } from 'react-icons/fi';

const COLORS = [
  '#ef4444', '#FF8042', '#FFBB28', '#FF6347', '#DC143C', '#FF4500', '#FFA07A', '#CD5C5C',
  '#B22222', '#8B0000', '#A52A2A', '#D2691E', '#FF7F50', '#F08080', '#E9967A', '#FA8072'
];

export default function PorcentajeAtrasoPorNegocioPie({ data = [] }) {
  // Filtrar datos para incluir solo aquellos con porcentajeAtraso > 0
  const filteredData = data.filter(item => item.porcentajeAtraso > 0);

  // Si no hay datos válidos, mostrar un mensaje
  if (filteredData.length === 0) {
    return (
      <div className="card-rosen p-6 flex flex-col items-center justify-center h-96">
        <FiPieChart className="text-4xl text-rosen-gray-400 mb-2" />
        <p className="text-rosen-gray-500 text-sm">No hay datos de atraso por negocio para mostrar.</p>
      </div>
    );
  }

  return (
    <>
      <p className="text-sm text-rosen-gray-500 mb-2 text-center">
        Comparativa del porcentaje de atraso por negocio.
      </p>
      <div className="h-96 mt-4">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              data={filteredData}
              cx="50%"
              cy="50%"
              labelLine={false}
              outerRadius={90}
              innerRadius={40}
              paddingAngle={3}
              fill="#8884d8"
              dataKey="porcentajeAtraso"
              nameKey="negocio"
              isAnimationActive={false}
            >
              {filteredData.map((entry, index) => (
                <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
              ))}
            </Pie>
            <Tooltip
              formatter={(value) => [`${value.toFixed(1)}%`, 'Atraso']}
              contentStyle={{
                backgroundColor: '#f8fafc',
                border: '1px solid #e2e8f0',
                borderRadius: '8px',
                boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1)',
              }}
            />
            <Legend
              layout="vertical"
              align="right"
              verticalAlign="middle"
              wrapperStyle={{ paddingLeft: '20px' }}
              formatter={(value, entry) => {
                const dataItem = filteredData.find(item => item.negocio === value);
                return `${value} (${dataItem ? dataItem.porcentajeAtraso.toFixed(1) : '0.0'}%)`;
              }}
            />
          </PieChart>
        </ResponsiveContainer>
      </div>
    </>
  );
}
