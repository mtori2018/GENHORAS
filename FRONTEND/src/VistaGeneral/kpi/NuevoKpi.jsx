import React, { useState, useEffect, useMemo } from 'react';
import { FiClock, FiTrendingUp, FiTrendingDown, FiMinus } from 'react-icons/fi';
import { fetchNuevoKpiData } from '../../api/kpiNuevoApi';
import { KpiCard } from './KpiCard';
import useWebWorker from '../../hooks/useWebWorker'; // Importar el hook

const NuevoKpi = ({ filters, onBreakdownUpdate, onKpiUpdate }) => {
  const [kpiData, setKpiData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const puntualidadWorker = useWebWorker('/src/workers/puntualidadWorker.js'); // Inicializar el worker

  useEffect(() => {
    const fetchData = async () => {
      if (!filters || !filters.fechaInicio || !filters.fechaFin) {
        return;
      }
      setLoading(true);
      setError(null); // Resetear error en cada carga

      try {
        // Ejecutar la tarea en el worker
        const data = await puntualidadWorker.executeTask('CALCULATE_PUNTUALIDAD', filters);
        setKpiData(data);

        // Para el breakdown, asegurar que no se filtre por negocio
        const breakdownFilters = { ...filters, negocio: "" };
        const breakdownData = await puntualidadWorker.executeTask('CALCULATE_PUNTUALIDAD', breakdownFilters);

        if (breakdownData && breakdownData.breakdown) {
          onBreakdownUpdate(breakdownData.breakdown);
        }

        // Calcular y actualizar el KPI en el padre
        if (data && data.totals) {
          const { total_puntuales, total_horarios_validos } = data.totals;
          if (total_horarios_validos > 0) {
            const porcentaje = (total_puntuales / total_horarios_validos) * 100;
            onKpiUpdate('puntualidad', porcentaje.toFixed(1));
          } else {
            onKpiUpdate('puntualidad', "0.0");
          }
        } else {
          onKpiUpdate('puntualidad', "0.0");
        }

      } catch (err) {
        setError("Error al cargar");
        console.error("Error en NuevoKpi:", err);
        onKpiUpdate('puntualidad', "Error"); // Notificar al padre del error
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filters]); // Depender solo de filters para evitar bucles

  const calcularPorcentaje = useMemo(() => {
    if (kpiData && kpiData.totals && kpiData.totals.total_horarios_validos > 0) {
      const porcentaje = (kpiData.totals.total_puntuales / kpiData.totals.total_horarios_validos) * 100;
      return porcentaje.toFixed(1);
    }
    return "0.0";
  }, [kpiData]);

  const kpiColor = useMemo(() => {
    const value = parseFloat(calcularPorcentaje);
    if (value < 95) return 'text-red-600';
    if (value >= 95 && value <= 98) return 'text-yellow-500';
    if (value > 98) return 'text-green-600';
    return 'text-gray-600';
  }, [calcularPorcentaje]);

  const statusIcon = useMemo(() => {
    const value = parseFloat(calcularPorcentaje);
    if (value < 95) return <FiTrendingDown />;
    if (value > 98) return <FiTrendingUp />;
    return <FiMinus />;
  }, [calcularPorcentaje]);

  const metaText = "Meta: >98%"; // Texto para mostrar dentro de la tarjeta
  const tooltipContent = "Mide el porcentaje de empleados que inician su jornada a la hora programada o antes. Refleja la disciplina y el compromiso del equipo."; // Contenido para el tooltip

  const puntualidadThresholds = useMemo(() => [
    { min: 0, max: 94.9, color: 'red' },
    { min: 95, max: 98, color: 'yellow' },
    { min: 98.1, max: 100, color: 'green' },
  ], []);

  return (
    <KpiCard
      title="Puntualidad"
      value={calcularPorcentaje}
      unit="%"
      icon={<FiClock />}
      color={kpiColor}
      statusIcon={statusIcon}
      loading={loading}
      error={error}
      description="Puntualidad general"
      tooltipText={tooltipContent}
      metaText={metaText}
      thresholds={puntualidadThresholds}
    />
  );
};

export default NuevoKpi;
