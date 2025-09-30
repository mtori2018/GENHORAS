import React, { useEffect, useState } from 'react';
import { fetchTotalAtrasosPorMes } from '../api/analysisApi';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import { formatNumber } from '../utils/numberFormatter';

const GraficoTestView = ({ filters }) => {
  const [chartData, setChartData] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);
  const [years, setYears] = useState({ current: null, previous: null });

  const monthNames = {
    "01": "Ene", "02": "Feb", "03": "Mar", "04": "Abr",
    "05": "May", "06": "Jun", "07": "Jul", "08": "Ago",
    "09": "Sep", "10": "Oct", "11": "Nov", "12": "Dic"
  };

  useEffect(() => {
    const loadAtrasos = async () => {
      setIsLoading(true);
      setError(null);

      const today = new Date();
      const currentYear = today.getFullYear();
      const previousYear = currentYear - 1;
      setYears({ current: currentYear, previous: previousYear });

      const currentMonth = today.getMonth();
      const currentDay = today.getDate();
      
      const filtersActual = {
        ...filters,
        fechaInicio: `${currentYear}-01-01`,
        fechaFin: today.toISOString().split('T')[0],
      };

      const fechaFinAnterior = new Date(previousYear, currentMonth, currentDay);
      const filtersAnterior = {
        ...filters,
        fechaInicio: `${previousYear}-01-01`,
        fechaFin: fechaFinAnterior.toISOString().split('T')[0],
      };

      try {
        const [dataActual, dataAnterior] = await Promise.all([
          fetchTotalAtrasosPorMes(filtersActual),
          fetchTotalAtrasosPorMes(filtersAnterior)
        ]);

        const combinedData = {};

        Object.keys(dataActual).forEach(mesAnio => {
          const [_, mes] = mesAnio.split('-');
          if (!combinedData[mes]) combinedData[mes] = { month: monthNames[mes] };
          combinedData[mes][currentYear] = dataActual[mesAnio];
        });

        Object.keys(dataAnterior).forEach(mesAnio => {
          const [_, mes] = mesAnio.split('-');
          if (!combinedData[mes]) combinedData[mes] = { month: monthNames[mes] };
          combinedData[mes][previousYear] = dataAnterior[mesAnio];
        });

        const formattedData = Object.keys(combinedData)
          .sort()
          .map(mes => combinedData[mes]);

        setChartData(formattedData);

      } catch (err) {
        console.error("Error al cargar atrasos por mes:", err);
        setError("Error al cargar los datos para el gráfico.");
      } finally {
        setIsLoading(false);
      }
    };

    loadAtrasos();
  }, [filters]);

  return (
    <div className="card-rosen p-6 h-full">
      <h3 className="rosen-title-5 rosen-medium text-rosen-gray mb-4">Comparativa de Atrasos por Mes (Año Actual vs. Anterior)</h3>
      <div className="h-80">
        {isLoading ? (
          <div className="flex items-center justify-center h-full"><p className="text-rosen-gray-500">Cargando gráfico...</p></div>
        ) : error ? (
          <div className="flex items-center justify-center h-full"><p className="text-red-500">{error}</p></div>
        ) : chartData.length === 0 ? (
          <div className="flex items-center justify-center h-full"><p className="text-rosen-gray-500">No hay datos para mostrar en el gráfico.</p></div>
        ) : (
          <ResponsiveContainer width="100%" height="100%">
            <LineChart
              data={chartData}
              margin={{ top: 5, right: 30, left: 20, bottom: 5 }}
            >
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="month" />
              <YAxis tickFormatter={(value) => formatNumber(value)} />
              <Tooltip formatter={(value) => formatNumber(value)} />
              <Legend />
              <Line type="monotone" dataKey={years.previous} stroke="#ef4444" name={`Atrasos ${years.previous}`} />
              <Line type="monotone" dataKey={years.current} stroke="#3b82f6" name={`Atrasos ${years.current}`} />
            </LineChart>
          </ResponsiveContainer>
        )}
      </div>
    </div>
  );
};

export default GraficoTestView;
