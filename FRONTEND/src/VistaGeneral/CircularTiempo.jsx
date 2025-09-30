import React, { useState, useEffect } from 'react';
import { fetchPuntualidadData, fetchHorasExtrasAutorizadas } from '../api/analysisApi';
import { formatNumber } from '../utils/numberFormatter';

// Helper para convertir "HH:MM" a minutos
const timeToMinutes = (timeStr) => {
  if (!timeStr || typeof timeStr !== 'string' || !timeStr.includes(':')) {
    return 0;
  }
  const [hours, minutes] = timeStr.split(':').map(Number);
  return hours * 60 + minutes;
};

const CircularTiempo = ({ filters }) => {
  const [chartData, setChartData] = useState({
    programadas: 0,
    sobretiempo: 0,
    horasExtras: 0,
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const calculateData = async () => {
      if (!filters) return;

      try {
        setLoading(true);

        const apiFilters = {
          fechaInicio: filters.fechaInicio,
          fechaFin: filters.fechaFin,
          ...(filters.negocio && { negocio: filters.negocio }),
        };

        // Obtener ambos conjuntos de datos en paralelo
        const [puntualidad, horasExtrasData] = await Promise.all([
          fetchPuntualidadData(apiFilters),
          fetchHorasExtrasAutorizadas(apiFilters)
        ]);

        const datosPuntualidad = puntualidad.datos;
        const datosExtras = horasExtrasData.datos;

        if (!datosPuntualidad || datosPuntualidad.length === 0) {
          throw new Error("No se recibieron datos de puntualidad para el gráfico.");
        }

        let totalProgramadoMinutos = 0;
        let totalSobretiempoMinutos = 0;

        datosPuntualidad.forEach(registro => {
          const progEntrada = timeToMinutes(registro.horario_progr_entrada);
          const progSalida = timeToMinutes(registro.horario_progr_salida);
          const realEntrada = timeToMinutes(registro.horario_real_entrada);
          const realSalida = timeToMinutes(registro.horario_real_salida);

          if (progSalida > progEntrada) {
            totalProgramadoMinutos += (progSalida - progEntrada);
          }

          if (realEntrada > 0 && realSalida > 0) {
            const sobretiempoLlegada = Math.max(0, progEntrada - realEntrada);
            const sobretiempoSalida = Math.max(0, realSalida - progSalida);
            totalSobretiempoMinutos += sobretiempoLlegada + sobretiempoSalida;
          }
        });

        // Calcular el total de horas extras autorizadas en minutos
        let totalHorasExtrasMinutos = 0;
        if (datosExtras && datosExtras.length > 0) {
          datosExtras.forEach(registro => {
            // El valor viene en formato decimal, ej: "1.50" para 1 hora y media
            const horasDecimal = parseFloat(registro.horas_extra_autorizadas) || 0;
            totalHorasExtrasMinutos += horasDecimal * 60;
          });
        }

        setChartData({
          programadas: totalProgramadoMinutos,
          sobretiempo: totalSobretiempoMinutos,
          horasExtras: totalHorasExtrasMinutos,
        });

      } catch (err) {
        setError('No se pudo calcular el gráfico de horas.');
        console.error(err);
      } finally {
        setLoading(false);
      }
    };

    calculateData();
  }, [filters]);

  if (loading) {
    return <div className="text-center">Cargando datos...</div>;
  }

  if (error) {
    return <div className="text-center text-red-500">{error}</div>;
  }

  const { programadas, sobretiempo, horasExtras } = chartData;
  const totalUniverso = programadas + sobretiempo + horasExtras;

  const segments = [
    { percentage: totalUniverso > 0 ? (programadas / totalUniverso) * 100 : 100, color: '#4338ca', label: 'Horas Programadas' },
    { percentage: totalUniverso > 0 ? (sobretiempo / totalUniverso) * 100 : 0, color: '#ef4444', label: 'Sobretiempo' },
    { percentage: totalUniverso > 0 ? (horasExtras / totalUniverso) * 100 : 0, color: '#22c55e', label: 'Horas Extras' },
  ];

  const radius = 80;
  const circumference = 2 * Math.PI * radius;
  const strokeWidth = 30;
  let accumulatedPercentage = 0;

  return (
    <div className="flex flex-col sm:flex-row items-center justify-center h-full w-full p-4">
      <div className="relative w-40 h-40 sm:w-48 sm:h-48 flex-shrink-0">
        <svg className="w-full h-full" viewBox="0 0 200 200">
          <circle cx="100" cy="100" r={radius} fill="transparent" stroke="#e5e7eb" strokeWidth={strokeWidth} />
          {segments.map((segment, index) => {
            if (segment.percentage === 0) return null;
            const strokeDasharray = `${(segment.percentage / 100) * circumference} ${circumference}`;
            const strokeDashoffset = -(accumulatedPercentage / 100) * circumference;
            accumulatedPercentage += segment.percentage;
            return (
              <circle
                key={index}
                cx="100"
                cy="100"
                r={radius}
                fill="transparent"
                stroke={segment.color}
                strokeWidth={strokeWidth}
                strokeDasharray={strokeDasharray}
                strokeDashoffset={strokeDashoffset}
                transform="rotate(-90 100 100)"
              />
            );
          })}
        </svg>
      </div>
      <div className="mt-4 sm:mt-0 sm:ml-6">
        <ul>
          {segments.map((item, index) => (
            <li key={index} className="flex items-center mb-2 text-sm text-gray-700">
              <span className="w-4 h-4 inline-block mr-2 border border-gray-400 rounded-sm" style={{ backgroundColor: item.color }}></span>
              {item.label} ({formatNumber(item.percentage, { minimumFractionDigits: 1, maximumFractionDigits: 1 })}%)
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
};

export default CircularTiempo;
