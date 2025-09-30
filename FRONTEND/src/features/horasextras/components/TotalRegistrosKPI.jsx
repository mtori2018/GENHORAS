import React, { useState, useEffect } from 'react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';

const ResumenHorasAutorizadas = ({ filters }) => {
  const [chartData, setChartData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [currentYear, setCurrentYear] = useState(new Date().getFullYear());

  useEffect(() => {
    const fetchMonthlyData = async () => {
      try {
        setLoading(true);
        const qs = new URLSearchParams();
        if (filters.negocio) qs.append('negocio', filters.negocio);
        if (filters.unidadProd) qs.append('unidadProd', filters.unidadProd);
        if (filters.codCentroCosto) qs.append('codCentroCosto', filters.codCentroCosto);

        const response = await fetch(`http://localhost:3001/api/horas-autorizadas-por-mes?${qs.toString()}`);
        if (!response.ok) {
          throw new Error('Error al cargar el resumen mensual');
        }
        const { currentYear: currentYearData, previousYear: previousYearData } = await response.json();

        setCurrentYear(new Date().getFullYear());
        const previousYear = new Date().getFullYear() - 1;

        // Crear un mapa del año anterior para búsqueda fácil
        const previousYearMap = new Map(previousYearData.map(item => [item.mes, item.total_horas]));

        // Nombres de los meses para el eje X
        const monthNames = ["Ene", "Feb", "Mar", "Abr", "May", "Jun", "Jul", "Ago", "Sep", "Oct", "Nov", "Dic"];

        // Combinar los datos para la comparación
        const combinedData = currentYearData.map(currentItem => {
          const monthIndex = parseInt(currentItem.mes, 10) - 1;
          const previousHours = previousYearMap.get(currentItem.mes) || 0;
          return {
            name: monthNames[monthIndex],
            [currentYear]: currentItem.total_horas,
            [previousYear]: previousHours,
          };
        });

        setChartData(combinedData);
      } catch (err) {
        setError(err.message);
        console.error("Error fetching monthly summary:", err);
      } finally {
        setLoading(false);
      }
    };

    fetchMonthlyData();
  }, [filters.negocio, filters.unidadProd, filters.codCentroCosto]);

  if (loading) {
    return (
        <div className="bg-white p-4 rounded-lg shadow-md">
            <h3 className="text-lg font-semibold text-gray-700 mb-2">Comparativo Anual de Horas Autorizadas</h3>
            <p className="text-sm text-gray-500">Cargando datos del gráfico...</p>
        </div>
    );
  }

  if (error) {
    return <p className="text-sm text-red-500">Error al cargar datos del gráfico.</p>;
  }

  return (
    <div className="bg-white p-4 rounded-lg shadow-md">
      <h3 className="text-lg font-semibold text-gray-700 mb-4">Comparativo Anual de Horas Autorizadas</h3>
      <ResponsiveContainer width="100%" height={300}>
        <LineChart
          data={chartData}
          margin={{
            top: 5, right: 30, left: 20, bottom: 5,
          }}
        >
          <CartesianGrid strokeDasharray="3 3" stroke="#e0e0e0" />
          <XAxis dataKey="name" tick={{ fontSize: 12 }} />
          <YAxis tick={{ fontSize: 12 }} />
          <Tooltip 
            contentStyle={{ 
              backgroundColor: 'rgba(255, 255, 255, 0.8)', 
              backdropFilter: 'blur(5px)',
              border: '1px solid #e0e0e0',
              borderRadius: '0.5rem',
            }}
            formatter={(value, name) => [`${value.toFixed(1)} hrs`, name]}
          />
          <Legend wrapperStyle={{ fontSize: '14px' }} />
          <Line type="monotone" dataKey={currentYear} stroke="#3b82f6" strokeWidth={2} activeDot={{ r: 8 }} name={`Año ${currentYear}`} />
          <Line type="monotone" dataKey={currentYear - 1} stroke="#a855f7" strokeWidth={2} name={`Año ${currentYear - 1}`} />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
};

export default ResumenHorasAutorizadas;
