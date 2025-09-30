import React, { useState, useEffect } from 'react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from 'recharts';
import { fetchHorasExtraResumenDiario } from '../../../api/analysisApi';
import { formatNumber } from '../../../utils/numberFormatter';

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
    return (
      <div className="bg-white p-3 border border-gray-200 rounded-md shadow-sm text-sm">
        <p className="text-gray-700 font-medium">{label}</p>
        {payload.map((entry, index) => (
          <p key={`item-${index}`} style={{ color: entry.color }}>
            {entry.name}: {formatNumber(entry.value, 1)} hrs
          </p>
        ))}
      </div>
    );
  }
  return null;
};

export function HorasNormalesExtraPermisosChart({ filters }) {
  const [chartData, setChartData] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const loadData = async () => {
      setIsLoading(true);
      setError(null);
      try {
        const response = await fetchHorasExtraResumenDiario(filters);
        // El nuevo endpoint devuelve un objeto con chartData
        if (response && response.chartData) {
          console.log("Datos recibidos para el gráfico:", response.chartData);
          setChartData(response.chartData || []);
        } else {
          console.log("No se recibieron datos para el gráfico o la estructura es incorrecta.");
          setChartData([]);
        }
      } catch (err) {
        console.error("Error al cargar datos para el gráfico de horas extra y permisos:", err);
        setError("Error al cargar datos para el gráfico.");
      } finally {
        setIsLoading(false);
      }
    };

    loadData();
  }, [filters]);

  if (isLoading) {
    return (
      <Card className="border border-gray-200">
        <CardHeader><CardTitle>Cargando...</CardTitle></CardHeader>
        <CardContent><div className="h-80 flex items-center justify-center text-gray-500">Cargando datos del gráfico...</div></CardContent>
      </Card>
    );
  }

  if (error) {
    return (
      <Card className="border border-gray-200">
        <CardHeader><CardTitle>Error</CardTitle></CardHeader>
        <CardContent><div className="h-80 flex items-center justify-center text-red-500">{error}</div></CardContent>
      </Card>
    );
  }

  return (
    <Card className="border border-gray-200">
      <CardHeader>
        <CardTitle>Horas Extra y Permisos por Día de Semana</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="h-80">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={chartData} margin={{ top: 20, right: 30, left: 20, bottom: 5 }}>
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
              <Tooltip content={<CustomTooltip />} />
              <Legend />
              <Bar
                dataKey="horasExtraAut_h"
                name="Horas Extra Autorizadas"
                stackId="a"
                fill="#82ca9d" // Verde
              />
              <Bar
                dataKey="horasExtraNoAut_h"
                name="Horas Extra No Autorizadas"
                stackId="a"
                fill="#ffc658" // Amarillo
              />
              <Bar
                dataKey="horasPermiso_h"
                name="Horas Permiso"
                stackId="a"
                fill="#ff7300" // Naranja
              />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </CardContent>
    </Card>
  );
}