import React from 'react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';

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

const mockData = [
  { nombre: 'María García', horasExtra: 45.5 },
  { nombre: 'Carlos Ruiz', horasExtra: 42.8 },
  { nombre: 'Ana López', horasExtra: 39.2 },
  { nombre: 'Pedro Martín', horasExtra: 36.7 },
  { nombre: 'Laura Sánchez', horasExtra: 34.1 },
  { nombre: 'José Fernández', horasExtra: 32.9 },
  { nombre: 'Isabel Torres', horasExtra: 31.3 },
  { nombre: 'Miguel Rodríguez', horasExtra: 29.8 },
  { nombre: 'Carmen Jiménez', horasExtra: 28.4 },
  { nombre: 'Antonio Moreno', horasExtra: 27.1 }
];

const CustomTooltip = ({ active, payload, label }) => {
  if (active && payload && payload.length) {
    return (
      <div className="bg-white p-3 border border-gray-200 rounded-md shadow-sm">
        <p className="text-gray-700 text-sm">{label}</p>
        <p className="text-orange-600 font-medium">{payload[0].value} hrs extra</p>
      </div>
    );
  }
  return null;
};

export function TopWorkersExtraHoursChart() {
  return (
    <Card className="bg-white border border-gray-200">
      <CardHeader>
        <CardTitle>Top 10 Trabajadores con Más Horas Extra</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="h-80">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart 
              data={mockData} 
              layout="horizontal"
              margin={{ top: 20, right: 30, left: 80, bottom: 5 }}
            >
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
              <XAxis 
                type="number"
                tick={{ fill: '#64748b', fontSize: 12 }}
                axisLine={{ stroke: '#cbd5e1' }}
              />
              <YAxis 
                type="category"
                dataKey="nombre"
                tick={{ fill: '#64748b', fontSize: 11 }}
                axisLine={{ stroke: '#cbd5e1' }}
                width={70}
              />
              <Tooltip content={<CustomTooltip />} />
              <Bar 
                dataKey="horasExtra" 
                fill="#f97316"
                radius={[0, 4, 4, 0]}
              />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </CardContent>
    </Card>
  );
}