import React, { useState, useEffect, useMemo } from 'react';
import { FiCheckSquare, FiTrendingUp, FiTrendingDown, FiMinus } from 'react-icons/fi';
import { KpiCard } from './KpiCard';

const IidKpi = ({ filters, onKpiUpdate, iidDataPorNegocio }) => {
  const [iidValue, setIidValue] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const calculateAverageIid = () => {
      if (!iidDataPorNegocio || Object.keys(iidDataPorNegocio).length === 0) {
        setIidValue('0.0');
        if (onKpiUpdate) {
          onKpiUpdate('integridad', 0);
        }
        setLoading(false);
        return;
      }

      let totalIid = 0;
      let countValidIid = 0;

      for (const negocio in iidDataPorNegocio) {
        const { programados, modificadas, noProgramados } = iidDataPorNegocio[negocio];

        if (programados > 0) {
          const iidNegocio = (1 - (modificadas + noProgramados) / programados) * 100;
          totalIid += iidNegocio;
          countValidIid++;
        }
      }

      let averageIid = 0;
      if (countValidIid > 0) {
        averageIid = totalIid / countValidIid;
      }

      const iidFormatted = averageIid.toFixed(1);
      setIidValue(iidFormatted);
      if (onKpiUpdate) {
        onKpiUpdate('integridad', parseFloat(iidFormatted));
      }
      setLoading(false);
    };

    setLoading(true);
    setError(null);
    calculateAverageIid();
  }, [iidDataPorNegocio, onKpiUpdate]);

  const formatDate = (dateString) => {
    if (!dateString) return 'N/A';
    const [year, month, day] = dateString.split('-').map(Number);
    const date = new Date(year, month - 1, day);
    return date.toLocaleDateString('es-CL', { year: 'numeric', month: '2-digit', day: '2-digit' });
  };

  const { kpiColor, statusIcon } = useMemo(() => {
    const value = parseFloat(iidValue);
    if (value < 98) return { kpiColor: 'text-red-600', statusIcon: <FiTrendingDown /> };
    if (value >= 98 && value <= 99.5) return { kpiColor: 'text-yellow-500', statusIcon: <FiMinus /> };
    if (value > 99.5) return { kpiColor: 'text-green-600', statusIcon: <FiTrendingUp /> };
    return { kpiColor: 'text-gray-600', statusIcon: <FiMinus /> };
  }, [iidValue]);

  const metaText = "Meta: >99.5%"; // Texto para mostrar dentro de la tarjeta
  const tooltipContent = "Mide la fiabilidad de los registros de marcación. Un valor cercano al 100% indica que la mayoría de las marcas son originales y no han sido modificadas o no tienen un horario programado."; // Contenido para el tooltip

  const iidThresholds = useMemo(() => [
    { min: 0, max: 97.9, color: 'red' },
    { min: 98, max: 99.5, color: 'yellow' },
    { min: 99.6, max: 100, color: 'green' },
  ], []);

  return (
    <KpiCard
      title="Índice de Integridad de Datos"
      value={iidValue}
      unit="%"
      icon={<FiCheckSquare />}
      color={kpiColor}
      statusIcon={statusIcon}
      loading={loading}
      error={error}
      description="Integridad de datos"
      tooltipText={tooltipContent}
      metaText={metaText}
      thresholds={iidThresholds}
    />
  );
};

export default IidKpi;
