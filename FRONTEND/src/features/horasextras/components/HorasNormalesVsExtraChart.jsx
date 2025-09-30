import React from 'react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from 'recharts';

// Componentes de UI básicos para simular Card de Figma
const Card = ({ children, className }) => (
  <div className={`bg-white p-4 rounded-lg shadow-md ${className}`}>
    {children}
  </div>
);

const CardHeader = ({ children, className }) => (
  <div className={`flex flex-row items-center justify-between space-y-0 pb-2 ${className}`}>
    {children}
  </div>
);

const CardTitle = ({ children, className }) => (
  <h4 className={`text-lg text-gray-700 ${className}`}>{children}</h4>
);

const CardContent = ({ children, className }) => (
  <div className={`pt-0 ${className}`}>
    {children}
  </div>
);

const CustomTooltip = ({ active, payload, label }) => {
  if (active && payload && payload.length) {
    const horasNormales = payload.find(p => p.dataKey === 'horasNormales');
    const horasExtra = payload.find(p => p.dataKey === 'horasExtra');
    const horasPermisos = payload.find(p => p.dataKey === 'horasPermisos');

    return (
      <div className="bg-white p-3 border border-gray-200 rounded-md shadow-sm text-sm">
        <p className="font-bold text-gray-800 mb-1">{label}</p>
        {horasNormales && <p className="text-blue-600">Horas Normales: {horasNormales.value.toFixed(2)} hrs</p>}
        {horasExtra && <p className="text-orange-600">Horas Extra: {horasExtra.value.toFixed(2)} hrs</p>}
        {horasPermisos && <p className="text-gray-600">Horas Permisos: {horasPermisos.value.toFixed(2)} hrs</p>}
      </div>
    );
  }
  return null;
};

export function HorasNormalesVsExtraChart({ data, filters }) {
  const chartData = data?.graficos?.horas_normales_extra_permisos_diario || [];
  console.log("HorasNormalesVsExtraChart - chartData:", chartData); // Añadir console.log para depuración

  const title = filters?.negocio && filters.negocio.toLowerCase() !== 'todos los negocios'
    ? `Horas Diarias (${filters.negocio})`
    : 'Horas Diarias (Todos los Negocios)';

  return (
    <Card className="border border-gray-200">
      <CardHeader>
        <CardTitle>{title}</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="h-80">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={chartData} margin={{ top: 20, right: 30, left: 20, bottom: 5 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
              <XAxis
                dataKey="diaSemana"
                tick={{ fill: '#64748b', fontSize: 12 }}
                axisLine={{ stroke: '#cbd5e1' }}
              />
              <YAxis
                tick={{ fill: '#64748b', fontSize: 12 }}
                axisLine={{ stroke: '#cbd5e1' }}
                label={{ value: 'Horas', angle: -90, position: 'insideLeft', fill: '#64748b' }}
              />
              <Tooltip content={<CustomTooltip />} />
              <Legend />
              <Bar
                dataKey="horasNormales"
                name="Horas Normales"
                stackId="a"
                fill="#3b82f6"
              />
              <Bar
                dataKey="horasExtra"
                name="Horas Extra"
                stackId="a"
                fill="#f97316"
              />
              <Bar
                dataKey="horasPermisos"
                name="Horas Permisos"
                stackId="a"
                fill="#94a3b8"
              />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </CardContent>
    </Card>
  );
}