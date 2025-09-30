import React from "react";
import {
  FiCalendar,
  FiPieChart,
  FiBarChart2,
  FiClock,
  FiAlertTriangle,
} from "react-icons/fi";

/**
 * KpiResumenView
 *
 * Extrae las 5 tarjetas KPI del dashboard para reutilizarlas
 * sin modificar su funcionamiento ni su apariencia.
 *
 * Props:
 * - kpis: objeto con métricas calculadas (totalTrabajadores, porcentajePuntualidadGeneral,
 *         totalLlegadasTardias, promedioMinutosAtraso, marcasAlteradas)
 * - configTardios: configuración global para leyenda del KPI de puntualidad
 * - onKpiClick: (kpiType, title, currentValue) => void  -> abre modales como en PuntualidadView
 */
const KpiResumenView = ({
  kpis = {},
  configTardios = {},
  onKpiClick = () => {},
}) => {
  const safeNumber = (val, digits = 1) =>
    typeof val === "number" && !Number.isNaN(val)
      ? val.toFixed(digits)
      : (0).toFixed(digits);
// <<<<<< NECESARIO para porcentajes de "Marcas Alteradas"
  // Trabajadores con marcas alteradas (raw)
 // === Datos base del KPI (trabajadores con marcas) ===
  const soloEntrada    = Number(kpis?.marcasAlteradas?.soloEntrada || 0);
  const soloSalida     = Number(kpis?.marcasAlteradas?.soloSalida  || 0);
  const totalAlteradas = Number(kpis?.marcasAlteradas?.total || (soloEntrada + soloSalida));

  // Denominador correcto: total de trabajadores
  const totalTrabajadores = Number(
    kpis?.backendKpis?.totalTrabajadores ??
    kpis?.totalTrabajadores ??
    0
  );

  const pct = (n, d) => {
    const num = Number(n || 0);
    const den = Number(d || 0);
    if (!den || !isFinite(den)) return "0.0";
    return (num * 100 / den).toFixed(1);
  };

  // Porcentajes sobre total de trabajadores; si no existe, cae a totalAlteradas para no mostrar 0%
  const pctTotal       = pct(totalAlteradas, totalTrabajadores || totalAlteradas);
  const pctSoloEntrada = pct(soloEntrada,    totalTrabajadores || totalAlteradas);
  const pctSoloSalida  = pct(soloSalida,     totalTrabajadores || totalAlteradas);
  ({
  totalRegistros: kpis?.backendKpis?.totalRegistros,
  soloEntrada, soloSalida, totalAlteradas, pctFromView
});
     return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-6">
      {/* Total Trabajadores */}
      <div
        className="card-rosen p-6 cursor-pointer hover:shadow-lg transition-shadow duration-200"
        onClick={() =>
          onKpiClick(
            "totalTrabajadores",
            "Total Trabajadores",
            kpis?.totalTrabajadores
          )
        }
      >
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm font-medium text-rosen-gray-600">
              Total Trabajadores
            </p>
            <p className="text-2xl font-bold text-rosen-gray">
              {kpis?.totalTrabajadores || 0}
            </p>
            <p className="text-sm text-rosen-gray-500">personas</p>
          </div>
          <div className="text-3xl text-rosen-gray">
            <FiCalendar />
          </div>
        </div>
      </div>

      {/* Porcentaje de Puntualidad */}
      <div
        className="card-rosen p-6 cursor-pointer hover:shadow-lg transition-shadow duration-200"
        onClick={() =>
          onKpiClick(
            "porcentajePuntualidad",
            "Porcentaje de Puntualidad",
            kpis?.porcentajePuntualidadGeneral
          )
        }
      >
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm font-medium text-rosen-gray-600">
              Porcentaje de Puntualidad
            </p>
            <p className="text-2xl font-bold text-rosen-blue">
              {safeNumber(kpis?.porcentajePuntualidadGeneral)}%
            </p>
            <p className="text-sm text-rosen-gray-500">
              {configTardios?.tipo === "umbral_mensual"
                ? `trabajadores con < ${configTardios?.umbral_tardios_mes} tardíos`
                : "temprano + puntual"}
            </p>
          </div>
          <div className="text-3xl text-rosen-blue">
            <FiPieChart />
          </div>
        </div>
      </div>

      {/* Llegadas Tardías */}
      <div
        className="card-rosen p-6 cursor-pointer hover:shadow-lg transition-shadow duration-200"
        onClick={() =>
          onKpiClick(
            "llegadasTardias",
            "Llegadas Tardías",
            kpis?.totalLlegadasTardias
          )
        }
      >
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm font-medium text-rosen-gray-600">
              Llegadas Tardías
            </p>
            <p className="text-2xl font-bold text-rosen-red">
              {kpis?.totalLlegadasTardias || 0}
            </p>
            <p className="text-sm text-rosen-gray-500">registros</p>
          </div>
          <div className="text-3xl text-rosen-red">
            <FiBarChart2 />
          </div>
        </div>
      </div>

      {/* Promedio de Atraso */}
      <div
        className="card-rosen p-6 cursor-pointer hover:shadow-lg transition-shadow duration-200"
        onClick={() =>
          onKpiClick(
            "promedioAtraso",
            "Promedio de Atraso",
            kpis?.promedioMinutosAtraso
          )
        }
      >
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm font-medium text-rosen-gray-600">
              Promedio de Atraso
            </p>
            <p className="text-2xl font-bold text-rosen-red">
              {safeNumber(kpis?.promedioMinutosAtraso)}
            </p>
            <p className="text-sm text-rosen-gray-500">minutos</p>
          </div>
          <div className="text-3xl text-rosen-red">
            <FiClock />
          </div>
        </div>
      </div>

        {/* Marcas Alteradas (mostrar % + bruto) */}
     <div
       className="card-rosen p-6 cursor-pointer hover:shadow-lg transition-shadow duration-200"
       onClick={() =>
         onKpiClick("marcasAlteradas", "Marcas Alteradas", kpis?.marcasAlteradas)
       }
     >
       <div className="flex items-center justify-between">
         <div>
           <p className="text-sm font-medium text-rosen-gray-600">Marcas alteradas</p>
           {/* Total en % y número bruto */}
           <p className="text-2xl font-bold text-rosen-red">
              {`${pctTotal}%`}
             <span className="ml-2 text-base font-medium text-rosen-gray-500">
               ({totalAlteradas})
             </span>
           </p>
           {/* Desglose en % y número */}
           <p className="text-sm text-rosen-gray-500">
              {`${pctSoloSalida}% (${soloSalida}) solo salida · ${pctSoloEntrada}% (${soloEntrada}) solo entrada`}
           </p>
         </div>
         <div className="text-3xl text-rosen-red">
           <FiAlertTriangle />
         </div>
       </div>
     </div>
    </div>
  );
};

export default KpiResumenView;
