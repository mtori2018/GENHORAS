import React from 'react';
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip } from 'recharts';
import { FiBarChart2 } from 'react-icons/fi';

export default function JustificacionesChartView({ data = [], onBarClick }) {
  return (
    <div className="card-rosen p-6">
      <h3 className="rosen-title-5 rosen-medium flex items-center gap-2 text-rosen-gray">
        <FiBarChart2 /> Tipos de Justificación
      </h3>
      <p className="text-sm text-rosen-gray-500 mb-2">
        Conteo de justificaciones por tipo.
      </p>
      <p className="text-xs text-blue-600 mb-4 font-medium">
        💡 Haz click en cualquier barra para ver el detalle de la justificación.
      </p>
      <div className="h-96 mt-4">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart
            data={data}
            layout="vertical"
            margin={{ top: 20, right: 30, left: -40, bottom: 20 }}
          >
            <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
            <XAxis
              type="number"
              label={{ value: 'Cantidad', position: 'insideBottom', offset: -5 }}
              stroke="#64748b"
            />
            <YAxis
              dataKey="nombre"
              type="category"
              width={180}
              fontSize={11}
              stroke="#64748b"
              interval={0}
            />
            <Tooltip
              formatter={(value) => [`${value} justificaciones`, 'Cantidad']}
              contentStyle={{
                backgroundColor: '#f8fafc',
                border: '1px solid #e2e8f0',
                borderRadius: '8px',
                boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1)',
              }}
            />
            <Bar
              dataKey="cantidad"
              fill="#3b82f6"
              radius={[4, 4, 0, 0]}
              style={{ cursor: 'pointer' }}
              isAnimationActive={false}
              onClick={(payload) => onBarClick && onBarClick(payload)}
            />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}