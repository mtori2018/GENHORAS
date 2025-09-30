import React, { useState, useEffect, useMemo } from 'react';
import { FiTarget, FiTrendingUp, FiTrendingDown, FiMinus } from 'react-icons/fi';
import { fetchAdherenciaKpiData } from '../../api/adherenciaKpiApi';
import { KpiCard } from './KpiCard';
import { formatNumber } from '../../utils/numberFormatter';

const AdherenciaKpiNuevo = ({ filters, onDataLoaded, onKpiUpdate }) => {
  const [mainData, setMainData] = useState([]);
  const [desgloseData, setDesgloseData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const fetchData = async () => {
      if (!filters || !filters.fechaInicio || !filters.fechaFin) {
        return;
      }
      setLoading(true);
      try {
        // Fetch data for the main KPI card (respecting the business filter)
        const mainKpiData = await fetchAdherenciaKpiData(filters);
        const safeMainData = Array.isArray(mainKpiData) ? mainKpiData : [];
        setMainData(safeMainData);

        // Fetch data for the breakdown chart (ignoring the business filter)
        const breakdownFilters = { ...filters, negocio: "" };
        const breakdownData = await fetchAdherenciaKpiData(breakdownFilters);
        const safeBreakdownData = Array.isArray(breakdownData) ? breakdownData : [];
        
        setDesgloseData(safeBreakdownData);
        if (onDataLoaded) {
          onDataLoaded(safeBreakdownData); // Pasar el desglose al componente padre
        }
      } catch (error) {
        setError("Error al cargar");
        console.error("Error en AdherenciaKpiNuevo:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [filters, onDataLoaded]);

  const totales = useMemo(() => {
    const dataToProcess = filters.negocio ? mainData : desgloseData;
    
    return dataToProcess.reduce(
      (acc, item) => {
        acc.total_horas_programadas += item.total_horas_programadas;
        acc.total_horas_reales += item.total_horas_reales;
        return acc;
      },
      { total_horas_programadas: 0, total_horas_reales: 0 }
    );
  }, [filters.negocio, mainData, desgloseData]);

  const calcularAdherenciaTotal = useMemo(() => {
    if (!totales.total_horas_programadas || totales.total_horas_programadas === 0) {
      return "0.0";
    }
    const porcentaje = (totales.total_horas_reales / totales.total_horas_programadas) * 100;
    return porcentaje.toFixed(1);
  }, [totales]);

  useEffect(() => {
    if (!loading && onKpiUpdate) {
      onKpiUpdate('adherencia', calcularAdherenciaTotal);
    }
  }, [loading, calcularAdherenciaTotal, onKpiUpdate]);

  const descripcion = `Prog: ${formatNumber(totales.total_horas_programadas, { maximumFractionDigits: 1 })} hrs | Real: ${formatNumber(totales.total_horas_reales, { maximumFractionDigits: 1 })} hrs`;

  const { kpiColor, statusIcon } = useMemo(() => {
    const value = parseFloat(calcularAdherenciaTotal);
    if (value < 90) return { kpiColor: 'text-red-600', statusIcon: <FiTrendingDown /> };
    if (value >= 90 && value <= 97) return { kpiColor: 'text-yellow-500', statusIcon: <FiMinus /> };
    if (value > 97) return { kpiColor: 'text-green-600', statusIcon: <FiTrendingUp /> };
    return { kpiColor: 'text-gray-600', statusIcon: <FiMinus /> };
  }, [calcularAdherenciaTotal]);

  const metaText = "Meta: >97%"; // Texto para mostrar dentro de la tarjeta
  const tooltipContent = "Mide la relación entre las horas reales trabajadas y las horas programadas. Un valor alto indica un buen cumplimiento de la planificación horaria."; // Contenido para el tooltip

  const adherenciaThresholds = useMemo(() => [
    { min: 0, max: 89.9, color: 'red' },
    { min: 90, max: 97, color: 'yellow' },
    { min: 97.1, max: 100, color: 'green' },
  ], []);

  return (
    <KpiCard
      title="Adherencia de Horas"
      value={calcularAdherenciaTotal}
      unit="%"
      icon={<FiTarget />}
      color={kpiColor}
      statusIcon={statusIcon}
      loading={loading}
      error={error}
      description="Adherencia general"
      tooltipText={tooltipContent}
      metaText={metaText}
      thresholds={adherenciaThresholds}
    />
  );
};

export default AdherenciaKpiNuevo;
