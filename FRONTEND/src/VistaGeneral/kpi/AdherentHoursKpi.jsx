import React, { useState, useEffect } from 'react';
import { FiClock } from 'react-icons/fi';
import { formatNumber } from '../../utils/numberFormatter';

const AdherentHoursKpi = ({ totalProgMinutes = 0, totalRealMinutes = 0, onKpiUpdate, loading, error }) => {
  const [adherencePercentage, setAdherencePercentage] = useState('0.00%');

  useEffect(() => {
    const percentageValue = totalProgMinutes > 0 ? (totalRealMinutes / totalProgMinutes) * 100 : 0;
    const percentage = percentageValue.toFixed(2) + '%';
    setAdherencePercentage(percentage);

    if (onKpiUpdate) {
      onKpiUpdate('adherencia', parseFloat(percentageValue.toFixed(2)));
    }
  }, [totalProgMinutes, totalRealMinutes, onKpiUpdate]);

  return (
    <div className="bg-white p-6 rounded-lg shadow-md hover:shadow-lg transition-shadow duration-200 flex flex-col justify-between">
      <div>
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm font-medium text-gray-600">Adherencia de Horas</p>
            {loading ? (
              <p className="text-2xl font-bold text-gray-900 animate-pulse">Cargando...</p>
            ) : error ? (
              <p className="text-sm font-bold text-red-500">{error}</p>
            ) : (
              <>
                <p className="text-2xl font-bold text-green-600">{adherencePercentage}</p>
                <p className="text-sm text-gray-500 mt-1">
                  Real: {formatNumber(totalRealMinutes / 60, { minimumFractionDigits: 1, maximumFractionDigits: 1 })} hrs / Prog: {formatNumber(totalProgMinutes / 60, { minimumFractionDigits: 1, maximumFractionDigits: 1 })} hrs
                </p>
              </>
            )}
          </div>
          <div className="text-3xl text-green-600">
            <FiClock />
          </div>
        </div>
      </div>
    </div>
  );
};

export default AdherentHoursKpi;
