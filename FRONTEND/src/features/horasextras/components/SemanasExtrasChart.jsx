import React, { useState, useEffect, useMemo } from 'react';
import { FiLoader, FiAlertTriangle } from 'react-icons/fi';
import { fetchHorasExtrasAgrupadas } from '../../../api/horasExtrasApi';
import { formatNumber } from '../../../utils/numberFormatter';

const SemanasExtrasChart = ({ filters }) => {
  const [data, setData] = useState([]);
  const [totalRecords, setTotalRecords] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Extraemos las fechas de los filtros para usarlas como dependencias del useEffect
  const { fechaInicio, fechaFin } = filters || {};

  useEffect(() => {
    const fetchData = async () => {
      // Si no hay fechas, no hacemos nada.
      if (!fechaInicio || !fechaFin) {
        setData([]);
        setTotalRecords(0);
        setLoading(false);
        return;
      }

      setLoading(true);
      setError(null);
      try {
        // Pasamos las fechas directamente a la API
        const result = await fetchHorasExtrasAgrupadas({ fechaInicio, fechaFin });
        if (result && Array.isArray(result.groupedData)) {
          const sortedData = result.groupedData.sort((a, b) => b.total_horas - a.total_horas);
          setData(sortedData);
          setTotalRecords(result.totalRecords || 0);
        } else {
          setData([]);
          setTotalRecords(0);
        }
      } catch (err) {
        setError(err.message);
        console.error("Error fetching horas extras agrupadas:", err);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [fechaInicio, fechaFin]); // El efecto se ejecuta solo cuando las fechas cambian

  const maxValue = useMemo(() => {
    if (data.length === 0) return 100;
    return Math.max(...data.map(item => item.total_horas));
  }, [data]);

  const renderContent = () => {
    if (loading) {
      return (
        <div className="flex items-center justify-center h-48">
          <FiLoader className="animate-spin text-4xl text-gray-400" />
        </div>
      );
    }

    if (error) {
      return (
        <div className="flex flex-col items-center justify-center h-48 text-red-500">
          <FiAlertTriangle className="text-4xl mb-2" />
          <p>Error al cargar los datos.</p>
          <p className="text-xs">{error}</p>
        </div>
      );
    }

    if (data.length === 0) {
      return (
        <div className="flex items-center justify-center h-48 text-gray-500">
          No hay datos de horas extras autorizadas para mostrar.
        </div>
      );
    }

    return (
      <div className="space-y-4">
        {data.map((item) => {
          const barWidth = maxValue > 0 ? (item.total_horas / maxValue) * 100 : 0;
          const label = `${formatNumber(item.total_horas, { maximumFractionDigits: 1 })} hrs`;
          const showTextOutside = barWidth < 20;

          return (
            <div key={item.tipo_dia} className="flex items-center">
              <div className="w-1/4 text-sm text-gray-600 pr-4 text-right font-semibold">{item.tipo_dia}</div>
              <div className="w-3/4 flex items-center">
                <div
                  className="bg-gradient-to-r from-orange-400 to-red-500 h-6 rounded-r-md flex items-center"
                  style={{ width: `${barWidth}%` }}
                >
                  {!showTextOutside && (
                    <span className="text-white text-xs font-bold pl-2 pr-1 whitespace-nowrap">
                      {label}
                    </span>
                  )}
                </div>
                {showTextOutside && (
                  <span className="text-gray-700 text-xs font-bold ml-2 whitespace-nowrap">
                    {label}
                  </span>
                )}
              </div>
            </div>
          );
        })}
      </div>
    );
  };

  return (
    <div className="bg-white p-6 rounded-lg shadow-md w-full">
      <div className="flex justify-between items-center mb-4">
        <h3 className="text-lg font-semibold text-gray-700">Horas Extra Autorizadas por Tipo de Día</h3>
        {!loading && !error && (
          <span className="text-xs text-gray-500">
            Basado en {formatNumber(totalRecords)} registros
          </span>
        )}
      </div>
      {renderContent()}
    </div>
  );
};

export default SemanasExtrasChart;
