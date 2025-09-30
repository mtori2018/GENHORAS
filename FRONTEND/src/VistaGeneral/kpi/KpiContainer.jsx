import React from 'react';
import IidKpi from './IidKpi';
import NuevoKpi from './NuevoKpi';
import AdherenciaKpiNuevo from './AdherenciaKpiNuevo';

const KpiContainer = ({ filters, onKpiUpdate, loading, error, iidDataPorNegocio, onBreakdownUpdate, onAdherenciaDataLoaded }) => {
  const formatMinutesToHours = (minutes) => {
    if (loading || error) return '...';
    const hours = (minutes / 60).toFixed(2);
    return `${hours} hrs`;
  };

  const formatDate = (dateString) => {
    if (!dateString) return 'N/A';
    // Parsear la cadena YYYY-MM-DD para evitar problemas de zona horaria
    const [year, month, day] = dateString.split('-').map(Number);
    // month - 1 porque los meses en JavaScript son de 0 a 11
    const date = new Date(year, month - 1, day); 
    return date.toLocaleDateString('es-CL', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    });
  };

  const dateRangeInfo = filters.fechaInicio && filters.fechaFin 
    ? `Rango: ${formatDate(filters.fechaInicio)} - ${formatDate(filters.fechaFin)}`
    : 'Rango de fechas no disponible';

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 mb-6"> {/* Reducir el gap */}
      <NuevoKpi filters={filters} onBreakdownUpdate={onBreakdownUpdate} onKpiUpdate={onKpiUpdate} />
      <AdherenciaKpiNuevo filters={filters} onDataLoaded={onAdherenciaDataLoaded} onKpiUpdate={onKpiUpdate} />
      {/* Nuevo KPI: Índice de Integridad de Datos (IID) - Reemplaza a Tasa de Ausentismo */}
      <IidKpi 
        filters={filters} 
        onKpiUpdate={onKpiUpdate}
        iidDataPorNegocio={iidDataPorNegocio}
      />

      {/* El modal de registros de puntualidad ya no se renderiza aquí */}
    </div>
  );
};

export default KpiContainer;
