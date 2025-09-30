import React from 'react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';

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
  { mes: 'Ene', horasExtra: 2100 },
  { mes: 'Feb', horasExtra: 1980 },
  { mes: 'Mar', horasExtra: 2340 },
  { mes: 'Abr', horasExtra: 2580 },
  { mes: 'May', horasExtra: 2720 },
  { mes: 'Jun', horasExtra: 3100 },
  { mes: 'Jul', horasExtra: 2950 },
  { mes: 'Ago', horasExtra: 2847 },
  { mes: 'Sep', horasExtra: 2650 },
  { mes: 'Oct', horasExtra: 2890 },
  { mes: 'Nov', horasExtra: 3200 },
  { mes: 'Dec', horasExtra: 2980 }
];

const CustomTooltip = ({ active, payload, label }) => {
  if (active && payload && payload.length) {
    return (
      <div className="bg-white p-3 border border-gray-200 rounded-md shadow-sm">
        <p className="text-gray-700 text-sm">{label}</p>
        <p className="text-orange-600 font-medium">{payload[0].value.toLocaleString()} hrs extra</p>
      </div>
    );
  }
  return null;
};

export function HorasExtrasTrendChart() {
  return (
    <Card className="border border-gray-200">
      <CardHeader>
        <CardTitle>Evolución de Horas Extra en el Tiempo</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="h-80">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={mockData} margin={{ top: 20, right: 30, left: 20, bottom: 5 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
              <XAxis 
                dataKey="mes" 
                tick={{ fill: '#64748b', fontSize: 12 }}
                axisLine={{ stroke: '#cbd5e1' }}
              />
              <YAxis 
                tick={{ fill: '#64748b', fontSize: 12 }}
                axisLine={{ stroke: '#cbd5e1' }}
              />
              <Tooltip content={<CustomTooltip />} />
              <Line 
                type="monotone" 
                dataKey="horasExtra" 
                stroke="#f97316" 
                strokeWidth={3}
                dot={{ fill: '#f97316', strokeWidth: 2, r: 4 }}
                activeDot={{ r: 6, stroke: '#f97316', strokeWidth: 2 }}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </CardContent>
    </Card>
  );
}