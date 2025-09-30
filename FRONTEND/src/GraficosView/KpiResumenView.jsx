import React from "react";
import { FiCalendar, FiPieChart, FiBarChart2, FiClock, FiAlertTriangle } from "react-icons/fi";

/**
 * KpiResumenView
 *
 * Extrae las tarjetas KPI del dashboard para reutilizarlas
 * sin modificar el patrón de click (onKpiClick).
 *
 * Props:
 * - kpis: objeto con métricas calculadas:
 *   - totalTrabajadores: number
 *   - porcentajePuntualidadGeneral: number
 *   - totalLlegadasTardias: number
 *   - promedioMinutosAtraso: number
 *   - marcasAlteradas?: { soloSalida: number, soloEntrada: number }
 * - configTardios: configuración para leyenda del KPI de puntualidad
 * - onKpiClick: (kpiType, title, currentValue) => void
 */
const KpiResumenView = ({ kpis = {}, configTardios = {}, onKpiClick = () => {} }) => {
  const num = (v) => (typeof v === "number" && !Number.isNaN(v) ? v : 0);
  const safeNumber = (val, digits = 1) =>
    typeof val === "number" && !Number.isNaN(val) ? val.toFixed(digits) : (0).toFixed(digits);

  // ---- Compatibilidad de llaves ----
  const totalTrabajadores =
    num(kpis?.totalTrabajadores ?? kpis?.total_personas ?? kpis?.total ?? 0);

  // porcentaje puntualidad:
  // - si viene como número en "porcentajePuntualidadGeneral" -> usar
  // - si viene como número en "porcentajePuntualidad" -> usar
  // - si viene como objeto {temprano, puntual, tarde} -> sumar temprano+puntual
  const porcObj = kpis?.porcentajePuntualidad;
  const porcentajePuntualidadGeneral = (() => {
    if (typeof kpis?.porcentajePuntualidadGeneral === "number") return kpis.porcentajePuntualidadGeneral;
    if (typeof kpis?.porcentajePuntualidad === "number") return kpis.porcentajePuntualidad;
    if (porcObj && typeof porcObj === "object") {
      const temprano = num(porcObj.temprano);
      const puntual  = num(porcObj.puntual);
      return temprano + puntual;
    }
    return 0;
  })();

  // llegadas tardías (varias posibles llaves)
  const totalLlegadasTardias = num(
    kpis?.totalLlegadasTardias ??
      kpis?.llegadasTardias ??
      kpis?.tardios ??
      kpis?.totalTardios ??
      (kpis?.atrasos && kpis.atrasos.total) ??
      0
  );

  // promedio minutos atraso (varias posibles llaves)
  const promedioMinutosAtraso = num(
    kpis?.promedioMinutosAtraso ??
      kpis?.promedioAtrasoMinutos ??
      kpis?.promAtraso ??
      0
  );

 
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-6">
      {/* Total Trabajadores */}
      <div
        className="card-rosen p-6 cursor-pointer hover:shadow-lg transition-shadow duration-200"
        onClick={() => onKpiClick("totalTrabajadores", "Total Trabajadores", totalTrabajadores)}
      >
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm font-medium text-rosen-gray-600">Total Trabajadores</p>
            <p className="text-2xl font-bold text-rosen-gray">{totalTrabajadores}</p>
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
        onClick={() => onKpiClick("porcentajePuntualidad", "Porcentaje de Puntualidad", porcentajePuntualidadGeneral)}
      >
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm font-medium text-rosen-gray-600">Porcentaje de Puntualidad</p>
            <p className="text-2xl font-bold text-rosen-blue">{safeNumber(porcentajePuntualidadGeneral)}%</p>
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
        onClick={() => onKpiClick("llegadasTardias", "Llegadas Tardías", totalLlegadasTardias)}
      >
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm font-medium text-rosen-gray-600">Llegadas Tardías</p>
            <p className="text-2xl font-bold text-rosen-red">{totalLlegadasTardias}</p>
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
        onClick={() => onKpiClick("promedioAtraso", "Promedio de Atraso", promedioMinutosAtraso)}
      >
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm font-medium text-rosen-gray-600">Promedio de Atraso</p>
            <p className="text-2xl font-bold text-rosen-red">{safeNumber(promedioMinutosAtraso)} </p>
            <p className="text-sm text-rosen-gray-500">minutos</p>
          </div>
          <div className="text-3xl text-rosen-red">
            <FiClock />
          </div>
        </div>
      </div>

      {/* Marcas alteradas */}
      <div
        className="card-rosen p-6 cursor-pointer hover:shadow-lg transition-shadow duration-200"
        onClick={() =>
          onKpiClick("marcasAlteradas", "Marcas Alteradas", kpis?.marcasAlteradas)
        }
        title="Personas: % de trabajadores con ≥1 marca alterada. Registros: % de marcas alteradas sobre los registros esperados (E/S por día hábil)."
      >
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm font-medium text-rosen-gray-600">Marcas Alteradas</p>
            {/* % PERSONAS (métrica principal) */}
            <p className="text-2xl font-bold text-rosen-red">
              {`${kpis?.marcasAlteradas?.porcentaje || 0}%`}
            </p>
            <p className="text-sm text-rosen-gray-500">
              {kpis?.marcasAlteradas?.total || 0} personas
            </p>
            {/* % REGISTROS (métrica de proceso) */}
            {kpis?.marcasAlteradas?.registrosTotal != null && (
              <p className="text-xs text-rosen-gray-500 mt-1">
                {`${kpis?.marcasAlteradas?.registrosPct?.total || "0.0"}% de registros`}{" "}
                ({kpis?.marcasAlteradas?.registrosTotal || 0} / {kpis?.marcasAlteradas?.registrosEsperados || 0})
              </p>
            )}
            {/* Chips Entrada/Salida (sobre registros) */}
            <div className="mt-1 flex gap-2 text-[11px]">
              <span className="px-2 py-0.5 rounded-full bg-gray-100 text-gray-700">
                Entrada {kpis?.marcasAlteradas?.registrosPct?.entrada || "0.0"}%
              </span>
              <span className="px-2 py-0.5 rounded-full bg-gray-100 text-gray-700">
                Salida {kpis?.marcasAlteradas?.registrosPct?.salida || "0.0"}%
              </span>
            </div>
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
