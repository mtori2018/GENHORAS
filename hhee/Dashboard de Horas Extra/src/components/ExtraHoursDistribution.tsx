import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip, Legend } from 'recharts';
import { Card, CardContent, CardHeader, CardTitle } from "./ui/card";

const mockData = [
  { name: 'Manufactura', value: 680, color: '#ef4444' },
  { name: 'Logística', value: 420, color: '#f97316' },
  { name: 'Ventas', value: 380, color: '#f59e0b' },
  { name: 'Retail', value: 340, color: '#eab308' },
  { name: 'IT', value: 280, color: '#84cc16' },
  { name: 'RRHH', value: 120, color: '#22c55e' }
];

const CustomTooltip = ({ active, payload }: any) => {
  if (active && payload && payload.length) {
    const data = payload[0];
    const percentage = ((data.value / mockData.reduce((sum, item) => sum + item.value, 0)) * 100).toFixed(1);
    return (
      <div className="bg-white p-3 border border-slate-200 rounded-md shadow-sm">
        <p className="text-slate-700 text-sm">{data.name}</p>
        <p className="text-slate-900 font-medium">{data.value} hrs ({percentage}%)</p>
      </div>
    );
  }
  return null;
};

export function ExtraHoursDistribution() {
  return (
    <Card className="bg-white border border-slate-200">
      <CardHeader>
        <CardTitle className="text-slate-700">Distribución de Horas Extra por Negocio</CardTitle>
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
                formatter={(value, entry: any) => (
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