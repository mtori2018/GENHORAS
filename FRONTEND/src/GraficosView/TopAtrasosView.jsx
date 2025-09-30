// src/GraficosView/TopAtrasosView.jsx
import React from 'react';
import { FiBarChart2 } from 'react-icons/fi';
import TopTardiosChart from '../features/puntualidad/components/TopTardiosChart.jsx';

export default function TopAtrasosView({ data = [], onWorkerClick }) {
  return (
    <>
        <p className="text-sm text-rosen-gray-500 mb-2">
            Conteo de atrasos (veces). Solo días laborables; excluye días libres
        </p>
        <p className="text-xs text-blue-600 mb-4 font-medium">
            💡 Haz click en cualquier barra para ver el historial completo del trabajador
        </p>
        <div className="w-full mt-4">
            <TopTardiosChart data={data} onBarClick={onWorkerClick} />
        </div>
    </>
  );
}
