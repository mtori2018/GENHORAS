import React from 'react';
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip, Legend } from 'recharts';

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
  { name: 'Manufactura', value: 680, color: '#ef4444' },
  { name: 'Logística', value: 420, color: '#f97316' },
  { name: 'Ventas', value: 380, color: '#f59e0b' },
  { name: 'Retail', value: 340, color: '#eab308' },
  { name: 'IT', value: 280, color: '#84cc16' },
  { name: 'Materias Primas', value: 120, color: '#22c55e' }
];

const CustomTooltip = ({ active, payload }) => {
  if (active && payload && payload.length) {
    const data = payload[0];
    const percentage = ((data.value / mockData.reduce((sum, item) => sum + item.value, 0)) * 100).toFixed(1);
    return (
      <div className="bg-white p-3 border border-gray-200 rounded-md shadow-sm">
        <p className="text-gray-700 text-sm">{data.name}</p>
        <p className="text-gray-900 font-medium">{data.value} hrs ({percentage}%)</p>
      </div>
    );
  }
  return null;
};

export function HorasExtrasDistributionChart() {
  return (
    <Card className="border border-gray-200">
      <CardHeader>
        <CardTitle>Distribución de Horas Extra por Negocio</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="h-80">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={mockData}
                cx="50%"
                cy="50%"
                innerRadius={60}
                outerRadius={120}
                paddingAngle={2}
                dataKey="value"
              >
                {mockData.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={entry.color} />
                ))}
              </Pie>
              <Tooltip content={<CustomTooltip />} />
              <Legend 
                verticalAlign="bottom" 
                height={36}
                formatter={(value, entry) => (
                  <span style={{ color: entry.color, fontSize: '12px' }}>{value}</span>
                )}
              />
            </PieChart>
          </ResponsiveContainer>
        </div>
      </CardContent>
    </Card>
  );
}