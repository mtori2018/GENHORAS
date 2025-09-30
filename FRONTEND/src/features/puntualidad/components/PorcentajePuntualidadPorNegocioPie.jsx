import React from 'react';
import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer, Legend } from 'recharts';
import { FiPieChart } from 'react-icons/fi';

const COLORS = [
  '#009845', '#3b82f6', '#ef4444', '#FFD700', '#8A2BE2', '#00CED1', '#FF69B4', '#ADFF2F',
  '#FF4500', '#1E90FF', '#DA70D6', '#3CB371', '#B0C4DE', '#FF6347', '#7B68EE', '#F08080'
];

export default function PorcentajePuntualidadPorNegocioPie({ data = [] }) {
  // Filtrar datos para incluir solo aquellos con porcentajePuntualidad > 0
  const filteredData = data.filter(item => item.porcentajePuntualidad > 0);

  // Si no hay datos válidos, mostrar un mensaje
  if (filteredData.length === 0) {
    return (
      <div className="card-rosen p-6 flex flex-col items-center justify-center h-96">
        <FiPieChart className="text-4xl text-rosen-gray-400 mb-2" />
        <p className="text-rosen-gray-500 text-sm">No hay datos de puntualidad por negocio para mostrar.</p>
      </div>
    );
  }

  return (
    <>
      <p className="text-sm text-rosen-gray-500 mb-2 text-center">
        Comparativa del porcentaje de puntualidad (temprano + puntual) entre negocios.
      </p>
      <div className="h-96 mt-4">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              data={filteredData}
              cx="50%"
              cy="50%"
              labelLine={false}
              outerRadius={90} /* Reducido para hacerlo más pequeño */
              innerRadius={40} /* Añadido para un efecto de donut */
              paddingAngle={3}
              fill="#8884d8"
              dataKey="porcentajePuntualidad"
              nameKey="negocio"
              isAnimationActive={false}
            >
              {filteredData.map((entry, index) => (
                <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
              ))}
            </Pie>
            <Tooltip
              formatter={(value) => [`${value.toFixed(1)}%`, 'Puntualidad']}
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
                return `${value} (${dataItem ? dataItem.porcentajePuntualidad.toFixed(1) : '0.0'}%)`;
              }}
            />
          </PieChart>
        </ResponsiveContainer>
      </div>
    </>
  );
}
