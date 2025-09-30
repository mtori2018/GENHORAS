import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from 'recharts';
import { Card, CardContent, CardHeader, CardTitle } from "./ui/card";

const mockData = [
  {
    negocio: 'Retail',
    horasNormales: 2340,
    horasExtra: 340
  },
  {
    negocio: 'Logística',
    horasNormales: 1890,
    horasExtra: 420
  },
  {
    negocio: 'Manufactura',
    horasNormales: 3200,
    horasExtra: 680
  },
  {
    negocio: 'IT',
    horasNormales: 1560,
    horasExtra: 280
  },
  {
    negocio: 'Ventas',
    horasNormales: 2100,
    horasExtra: 380
  },
  {
    negocio: 'RRHH',
    horasNormales: 980,
    horasExtra: 120
  }
];

export function BusinessHoursChart() {
  return (
    <Card className="bg-white border border-slate-200">
      <CardHeader>
        <CardTitle className="text-slate-700">Horas Normales vs Extra por Negocio</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="h-80">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={mockData} margin={{ top: 20, right: 30, left: 20, bottom: 5 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
              <XAxis 
                dataKey="negocio" 
                tick={{ fill: '#64748b', fontSize: 12 }}
                axisLine={{ stroke: '#cbd5e1' }}
              />
              <YAxis 
                tick={{ fill: '#64748b', fontSize: 12 }}
                axisLine={{ stroke: '#cbd5e1' }}
              />
              <Tooltip 
                contentStyle={{
                  backgroundColor: 'white',
                  border: '1px solid #e2e8f0',
                  borderRadius: '6px',
                  fontSize: '12px'
                }}
              />
              <Legend />
              <Bar 
                dataKey="horasNormales" 
                name="Horas Normales"
                fill="#3b82f6" 
                radius={[0, 0, 4, 4]}
              />
              <Bar 
                dataKey="horasExtra" 
                name="Horas Extra"
                fill="#f97316" 
                radius={[4, 4, 0, 0]}
              />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </CardContent>
    </Card>
  );
}