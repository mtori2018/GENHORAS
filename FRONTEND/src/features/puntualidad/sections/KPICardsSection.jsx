import React from 'react';
import { FiCalendar, FiBarChart2, FiClock } from 'react-icons/fi';

export default function KPICardsSection({ kpis = {}, configTardios, onKpiClick }) {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
      <div
        className="card-rosen p-6 cursor-pointer hover:shadow-lg transition-shadow duration-200"
        onClick={() => onKpiClick && onKpiClick('totalTrabajadores', 'Total Trabajadores', kpis?.totalTrabajadores)}
      >
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm font-medium text-rosen-gray-600">Total Trabajadores</p>
            <p className="text-2xl font-bold text-rosen-gray">{kpis?.totalTrabajadores || 0}</p>
            <p className="text-sm text-rosen-gray-500">personas</p>
          </div>
          <div className="text-3xl text-rosen-gray">
            <FiCalendar />
          </div>
        </div>
      </div>

      <div
        className="card-rosen p-6 cursor-pointer hover:shadow-lg transition-shadow duration-200"
        onClick={() => onKpiClick && onKpiClick('porcentajePuntualidad', 'Porcentaje de Puntualidad', kpis?.porcentajePuntualidadGeneral)}
      >
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm font-medium text-rosen-gray-600">Porcentaje de Puntualidad</p>
            <p className="text-2xl font-bold text-rosen-blue">{kpis?.porcentajePuntualidadGeneral?.toFixed?.(1) || '0.0'}%</p>
            <p className="text-sm text-rosen-gray-500">
              {configTardios?.tipo === 'umbral_mensual'
                ? `trabajadores con < ${configTardios?.umbral_tardios_mes} tardíos`
                : 'temprano + puntual'}
            </p>
          </div>
          <div className="text-3xl text-rosen-blue">
            <FiBarChart2 />
          </div>
        </div>
      </div>

      <div
        className="card-rosen p-6 cursor-pointer hover:shadow-lg transition-shadow duration-200"
        onClick={() => onKpiClick && onKpiClick('llegadasTardias', 'Llegadas Tardías', kpis?.totalLlegadasTardias)}
      >
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm font-medium text-rosen-gray-600">Llegadas Tardías</p>
            <p className="text-2xl font-bold text-rosen-red">{kpis?.totalLlegadasTardias || 0}</p>
            <p className="text-sm text-rosen-gray-500">registros</p>
          </div>
          <div className="text-3xl text-rosen-red">
            <FiBarChart2 />
          </div>
        </div>
      </div>

      <div
        className="card-rosen p-6 cursor-pointer hover:shadow-lg transition-shadow duration-200"
        onClick={() => onKpiClick && onKpiClick('promedioAtraso', 'Promedio de Atraso', kpis?.promedioMinutosAtraso)}
      >
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm font-medium text-rosen-gray-600">Promedio de Atraso</p>
            <p className="text-2xl font-bold text-rosen-red">{kpis?.promedioMinutosAtraso?.toFixed?.(1) || '0.0'}</p>
            <p className="text-sm text-rosen-gray-500">minutos</p>
          </div>
          <div className="text-3xl text-rosen-red">
            <FiClock />
          </div>
        </div>
      </div>
    </div>
  );
}

