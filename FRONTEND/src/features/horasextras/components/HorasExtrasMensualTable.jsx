import React, { useEffect, useState, useMemo } from 'react';
import { fetchHorasExtrasPorTipoDia } from '../../../api/horasExtrasApi.js';

const HorasExtrasMensualTable = () => {
  const months = [
    'Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio',
    'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'
  ];

  const [horasPorTipoDiaPorMes, setHorasPorTipoDiaPorMes] = useState({});
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const getHorasPorTipoDiaPorMes = async () => {
      setIsLoading(true);
      setError(null);
      try {
        const currentYear = new Date().getFullYear();
        const fechaInicioAnual = `${currentYear}-1-1`;
        const fechaFinAnual = `${currentYear}-12-31`;
        const data = await fetchHorasExtrasPorTipoDia(fechaInicioAnual, fechaFinAnual);
        setHorasPorTipoDiaPorMes(data.horasExtrasPorTipoDiaPorMes);
      } catch (err) {
        console.error("Error fetching horas extras por tipo de día y mes:", err);
        setError("Error al cargar el desglose de horas extras por tipo de día y mes.");
      } finally {
        setIsLoading(false);
      }
    };

    getHorasPorTipoDiaPorMes();
  }, []);

  // Preparar datos para la tabla de desglose por tipo de día y mes
  const tableData = {};
  const allMonths = new Set();
  const allTiposDia = new Set();

  for (const tipoDia in horasPorTipoDiaPorMes) {
    allTiposDia.add(tipoDia);
    for (const monthNum in horasPorTipoDiaPorMes[tipoDia]) {
      allMonths.add(parseInt(monthNum, 10));
    }
  }

  const sortedMonths = Array.from(allMonths).sort((a, b) => a - b);
  const sortedTiposDia = Array.from(allTiposDia).sort();

  // Inicializar tableData
  sortedTiposDia.forEach(tipoDia => {
    tableData[tipoDia] = {
      Totales: 0, // Añadir columna de totales por tipo de día
      ...Object.fromEntries(sortedMonths.map(m => [months[m - 1].toLowerCase(), 0]))
    };
  });

  // Llenar tableData y calcular totales por tipo de día
  for (const tipoDia in horasPorTipoDiaPorMes) {
    for (const monthNum in horasPorTipoDiaPorMes[tipoDia]) {
      const monthName = months[parseInt(monthNum, 10) - 1].toLowerCase();
      const horas = parseFloat(horasPorTipoDiaPorMes[tipoDia][monthNum]);
      tableData[tipoDia][monthName] = horas.toFixed(1);
      tableData[tipoDia].Totales += horas; // Sumar al total de la fila
    }
    tableData[tipoDia].Totales = tableData[tipoDia].Totales.toFixed(1); // Formatear el total de la fila
  }

  // Calcular totales por mes y total general
  const totalesPorMes = Object.fromEntries(sortedMonths.map(m => [months[m - 1].toLowerCase(), 0]));
  let totalGeneral = 0;

  for (const tipoDia in tableData) {
    totalGeneral += parseFloat(tableData[tipoDia].Totales); // Sumar al total general
    for (const monthName in totalesPorMes) {
      totalesPorMes[monthName] += parseFloat(tableData[tipoDia][monthName] || 0);
    }
  }
  // Formatear totales por mes y total general
  for (const monthName in totalesPorMes) {
    totalesPorMes[monthName] = totalesPorMes[monthName].toFixed(1);
  }
  totalGeneral = totalGeneral.toFixed(1);


  // Calcular todos los valores para el rango de colores (excluyendo totales)
  const allValuesForColor = useMemo(() => {
    const values = [];
    for (const tipoDia in tableData) {
      for (const monthNum in horasPorTipoDiaPorMes[tipoDia]) { // Usar horasPorTipoDiaPorMes para evitar los totales
        const horas = parseFloat(horasPorTipoDiaPorMes[tipoDia][monthNum]);
        if (!isNaN(horas)) {
          values.push(horas);
        }
      }
    }
    return values;
  }, [horasPorTipoDiaPorMes]); // Depende directamente de los datos brutos, no de tableData con totales

  const minValue = allValuesForColor.length > 0 ? Math.min(...allValuesForColor) : 0;
  const maxValue = allValuesForColor.length > 0 ? Math.max(...allValuesForColor) : 0;

  // Función de utilidad para formatear números
  const formatNumber = (num) => {
    if (typeof num !== 'number' || isNaN(num)) {
      return 'N/A';
    }
    // Usar Intl.NumberFormat para formatear con separador de miles y coma decimal
    return new Intl.NumberFormat('es-CL', {
      minimumFractionDigits: 1,
      maximumFractionDigits: 1,
    }).format(num);
  };

  const getColorClass = (value) => {
    if (isNaN(value) || value === 0) return 'bg-gray-100 text-gray-500'; // Gris claro para 0 o NaN
    if (maxValue === minValue) return 'bg-green-300'; // Todos los valores son iguales

    const normalizedValue = (value - minValue) / (maxValue - minValue);

    if (normalizedValue < 0.2) return 'bg-green-100';
    if (normalizedValue < 0.4) return 'bg-green-200';
    if (normalizedValue < 0.6) return 'bg-green-300';
    if (normalizedValue < 0.8) return 'bg-green-400';
    return 'bg-green-500';
  };

  if (isLoading) {
    return <div className="text-center py-4">Cargando mapa de calor mensual...</div>;
  }

  if (error) {
    return <div className="text-center py-4 text-red-500">{error}</div>;
  }

  if (sortedTiposDia.length === 0 || sortedMonths.length === 0) {
    return <div className="text-center py-4">No hay datos disponibles para el mapa de calor mensual.</div>;
  }

  return (
    <div className="overflow-x-auto">
      <table className="min-w-full divide-y divide-gray-200 border border-gray-300">
        <thead className="bg-gray-50">
          <tr>
            <th className="px-2 py-1 text-left text-xs font-medium text-gray-500 uppercase tracking-wider border-r border-gray-300">Tipo de Día</th>
            {sortedMonths.map(monthNum => (
              <th key={monthNum} className="px-2 py-1 text-left text-xs font-medium text-gray-500 uppercase tracking-wider border-r border-gray-300">
                {months[monthNum - 1]}
              </th>
            ))}
            <th className="px-2 py-1 text-left text-xs font-medium text-gray-500 uppercase tracking-wider border-r border-gray-300">Totales</th>
          </tr>
        </thead>
        <tbody className="bg-white divide-y divide-gray-200">
          <tr className="font-bold">
            <td className="px-2 py-1 whitespace-nowrap text-sm text-gray-900 border-r border-gray-300">Totales</td>
            {sortedMonths.map(monthNum => (
              <td key={monthNum} className="px-2 py-1 whitespace-nowrap text-sm text-gray-900 border-r border-gray-300">
                {formatNumber(parseFloat(totalesPorMes[months[monthNum - 1].toLowerCase()]))}
              </td>
            ))}
            <td className="px-2 py-1 whitespace-nowrap text-sm text-gray-900 border-r border-gray-300">{formatNumber(parseFloat(totalGeneral))}</td>
          </tr>
          {sortedTiposDia.map(tipoDia => (
            <tr key={tipoDia}>
              <td className="px-2 py-1 whitespace-nowrap text-sm text-gray-700 border-r border-gray-300">{tipoDia}</td>
              {sortedMonths.map(monthNum => {
                const monthName = months[monthNum - 1].toLowerCase();
                const value = parseFloat(tableData[tipoDia][monthName] || '0');
                const cellClassName = `px-2 py-1 whitespace-nowrap text-sm text-gray-900 border-r border-gray-300 ${getColorClass(value)}`;
                return (
                  <td key={`${tipoDia}-${monthNum}`} className={cellClassName}>
                    {formatNumber(value)}
                  </td>
                );
              })}
              <td className="px-2 py-1 whitespace-nowrap text-sm text-gray-700 border-r border-gray-300">{formatNumber(parseFloat(tableData[tipoDia].Totales))}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
};

export default HorasExtrasMensualTable;
