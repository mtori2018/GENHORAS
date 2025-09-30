import React, { useEffect, useState, Suspense, useCallback } from "react";
import { formatNumber } from "../utils/numberFormatter";
import KpiContainer from "./kpi/KpiContainer";
import CircularTiempo from "./CircularTiempo";
import { fetchPuntualidadData, fetchFilterOptions, fetchTotalTrabajadores, fetchTotalAtrasosDias, fetchTotalModificados, fetchTotalNoPareados, fetchTotalRegistros } from "../api/analysisApi.js";
import OkrCascadePlaceholder from "./components/OkrCascadePlaceholder"; // Importar el nuevo componente
import { FiFileText, FiEye, FiHelpCircle } from 'react-icons/fi'; // Importar un icono para el botón de reporte
import DetailsModal from "./components/DetailsModal"; // Importar el nuevo modal
import ComparativaAtrasosAnual from "./ComparativaAtrasosAnual"; // Restaurar el gráfico anual
import GraficoNegocios from "./components/GraficoNegocios"; // Importar el nuevo gráfico de negocios
import GraficoAdherencia from "./components/Componente2";
import GraficoIID from "./components/Componente3";

const ImpactoAtrasoVsNoProducidoSemana = React.lazy(() =>
  import("./components/ImpactoAtrasoVsNoProducidoSemana.jsx")
);

export default function VistaGeneralView() {
  const [showReport, setShowReport] = useState(false); // Estado para controlar la visibilidad del reporte
  const [kpiValues, setKpiValues] = useState({ puntualidad: null, adherencia: null, integridad: null });
  const [testJson, setTestJson] = useState(null);
  const [totalRegistros, setTotalRegistros] = useState(null); // Estado para el recuento de registros
  const [totalTrabajadores, setTotalTrabajadores] = useState(null); // Estado para el recuento de trabajadores únicos
  const [totalHorasProgramadas, setTotalHorasProgramadas] = useState(null); // Estado para las horas programadas
  const [totalHorasReales, setTotalHorasReales] = useState(null); // Estado para las horas reales
  const [detailedData, setDetailedData] = useState([]); // Estado para los datos detallados
  const [showDetailsModal, setShowDetailsModal] = useState(false); // Estado para mostrar el modal
  const [totalGrafico, setTotalGrafico] = useState(null);
  const [puntualidadBreakdown, setPuntualidadBreakdown] = useState([]);
  const [registrosPorNegocio, setRegistrosPorNegocio] = useState({});
  const [horasPorNegocio, setHorasPorNegocio] = useState({});
  const [iidDataPorNegocio, setIidDataPorNegocio] = useState({});
  const [showDebug, setShowDebug] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [debugData, setDebugData] = useState(null);
  const [adherenciaDesglose, setAdherenciaDesglose] = useState([]);


  const handleDebugNegocio = (negocioToDebug) => {
    if (negocioToDebug === 'Logística Inversa') {
      setDebugData(null);
      return;
    }
    const negocioData = detailedData.filter(row => row.negocio === negocioToDebug);
    const total = negocioData.length;
    
    const sinProgEntrada = negocioData.filter(row => !row.horario_progr_entrada).length;
    const libres = negocioData.filter(row => row.horario_progr_entrada && row.horario_progr_entrada.toLowerCase() === 'libre').length;
    const festivos = negocioData.filter(row => row.horario_progr_entrada && row.horario_progr_entrada.toLowerCase() === 'festivo').length;
    
    const horariosValidos = negocioData.filter(row => 
      row.horario_progr_entrada && 
      row.horario_progr_entrada.toLowerCase() !== 'libre' && 
      row.horario_progr_entrada.toLowerCase() !== 'festivo'
    );

    const puntualesExactos = horariosValidos.filter(row => {
      const realEntrada = row.horario_real_entrada;
      const progEntrada = row.horario_progr_entrada;
      const esModificada = typeof realEntrada === 'string' && realEntrada.startsWith('@');
      return !esModificada && realEntrada && progEntrada && realEntrada === progEntrada;
    }).length;

    const tempranos = horariosValidos.filter(row => {
      const realEntrada = row.horario_real_entrada;
      const progEntrada = row.horario_progr_entrada;
      const esModificada = typeof realEntrada === 'string' && realEntrada.startsWith('@');
      return !esModificada && realEntrada && progEntrada && realEntrada < progEntrada;
    }).length;

    const modificados = horariosValidos.filter(row => {
      const realEntrada = row.horario_real_entrada;
      return typeof realEntrada === 'string' && realEntrada.startsWith('@');
    }).length;

    const tarde = horariosValidos.length - (puntualesExactos + tempranos + modificados);

    setDebugData({
      negocio: negocioToDebug,
      total,
      sinProgEntrada,
      libres,
      festivos,
      totalDescartados: sinProgEntrada + libres + festivos,
      conHorarioValido: horariosValidos.length,
      puntualesExactos,
      tempranos,
      modificados,
      tarde,
    });
  };

  const handleKpiUpdate = useCallback((kpiName, value) => {
    setKpiValues(prev => ({ ...prev, [kpiName]: value }));
  }, []);

  useEffect(() => {
    // Console log para ver los valores de los KPIs cuando cambian
    const allValuesSet = Object.values(kpiValues).every(v => v !== null);
    if (allValuesSet) {
      console.log("Valores de KPI actualizados:", kpiValues);
    }
  }, [kpiValues]);

  // --- Filtros y datos SOLO del gráfico nuevo ---
  const [vgFilters, setVgFilters] = useState({
    fechaInicio: "2025-07-01",
    fechaFin: "2025-08-28",
    negocio: "",
  });

  const [negocioOptions, setNegocioOptions] = useState([]);

  const fmt = (d) => {
    if (!d) return 'N/A';
    // Parsear la cadena YYYY-MM-DD para evitar problemas de zona horaria
    const [year, month, day] = d.split('-').map(Number);
    // month - 1 porque los meses en JavaScript son de 0 a 11
    const date = new Date(year, month - 1, day);
    return date.toLocaleDateString('es-CL', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    });
  };

  // Cargar opciones de negocio una vez
  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const opts = await fetchFilterOptions();
        if (mounted) {
          const filteredNegocios = Array.isArray(opts?.negocios)
            ? opts.negocios.filter(n => n.toLowerCase() !== 'logística inversa')
            : [];
          setNegocioOptions(filteredNegocios);
        }
      } catch (e) {
        console.warn("No se pudieron cargar las opciones de negocio:", e?.message);
      }
    })();
    return () => {
      mounted = false;
    };
  }, []);


  // Helper function to parse time, inspired by AdherentHoursKpi
  const parseTimeToMinutes = (timeStr) => {
    if (typeof timeStr !== 'string') {
      return null;
    }
    const trimmedTime = timeStr.trim();
    // Regex to match HH:MM or HH:MM:SS
    const match = trimmedTime.match(/^(\d{2}):(\d{2})(?::\d{2})?$/);
    if (!match) {
      return null;
    }
    const hours = parseInt(match[1], 10);
    const minutes = parseInt(match[2], 10);
    return hours * 60 + minutes;
  };

  // Efecto para cargar y procesar todos los datos de la zona de pruebas
  useEffect(() => {
    const loadAndProcessData = async () => {
      if (!vgFilters.fechaInicio || !vgFilters.fechaFin) return;

      setTotalRegistros(null);
      setTotalTrabajadores(null);
      setTotalHorasProgramadas(null);
      setTotalHorasReales(null);
      setDetailedData([]);
      setTestJson(null); // Resetear datos brutos al cargar
      setLoading(true);
      setError(null);

      try {
        // Crear un objeto de filtros que solo contenga fechas para los gráficos por negocio
        const filtersForCharts = {
          fechaInicio: vgFilters.fechaInicio,
          fechaFin: vgFilters.fechaFin,
          negocio: "", // Asegurarse de que no se filtre por negocio para estos datos
        };

        // Fetch raw data for hours calculation and specific count for workers in parallel
        const [
          unfilteredPuntualidadData, // Datos sin filtrar por negocio para los gráficos
          puntualidadDataFilteredByNegocio, // Datos filtrados por negocio para la tabla de detalles
          trabajadoresData,
          atrasosData,
          modificadosData,
          noPareadosData
        ] = await Promise.all([
          fetchPuntualidadData(filtersForCharts), // Usar filtros sin negocio para los gráficos
          fetchPuntualidadData(vgFilters), // Usar filtros con negocio para la tabla de detalles
          fetchTotalTrabajadores(vgFilters),
          fetchTotalAtrasosDias(vgFilters),
          fetchTotalModificados(vgFilters),
          fetchTotalNoPareados(vgFilters)
        ]);

        // Construir el objeto testJson con los datos brutos
        const datosBrutos = {
          total_trabajadores: trabajadoresData?.total_trabajadores,
          total_atrasos_dias: atrasosData?.total_atrasos_dias,
          modificados: modificadosData?.modificados,
          no_pareados_detalle: noPareadosData?.no_pareados_detalle
        };
        setTestJson(datosBrutos);
        
        // Set worker count from the reliable endpoint
        if (trabajadoresData && trabajadoresData.total_trabajadores !== undefined) {
          setTotalTrabajadores(trabajadoresData.total_trabajadores);
        } else {
          setTotalTrabajadores(0);
        }

        // Process hours from the detailed data (filtered by vgFilters.negocio)
        if (puntualidadDataFilteredByNegocio && Array.isArray(puntualidadDataFilteredByNegocio.datos)) {
          const filteredDataForDetails = puntualidadDataFilteredByNegocio.datos.filter(row => 
            row.negocio?.toLowerCase() !== 'logística inversa'
          );
          setDetailedData(filteredDataForDetails); // Guardar los datos detallados filtrados
          setTotalRegistros(filteredDataForDetails.length);
        } else {
          setDetailedData([]);
          setTotalRegistros(0);
        }

        // Process data for charts (unfiltered by vgFilters.negocio)
        if (unfilteredPuntualidadData && Array.isArray(unfilteredPuntualidadData.datos)) {
          const unfilteredDataForCharts = unfilteredPuntualidadData.datos.filter(row => 
            row.negocio?.toLowerCase() !== 'logística inversa'
          );
          setTotalGrafico(unfilteredDataForCharts.length);

          // 3. Calcular registros por negocio y con horario válido
          const counts = unfilteredDataForCharts.reduce((acc, row) => {
            let negocio = row.negocio || 'Sin Negocio';
            if (negocio.toUpperCase() === 'ADMINISTRACIÓN') {
              negocio = 'ADMIN';
            }
            if (negocio.toLowerCase() === 'logística inversa') {
              return acc; // Ignorar Logística Inversa
            }

            if (!acc[negocio]) {
              acc[negocio] = { total: 0, conHorario: 0, puntuales: 0 };
            }

            acc[negocio].total += 1;

            const progEntrada = row.horario_progr_entrada;
            if (progEntrada && progEntrada.toLowerCase() !== 'libre' && progEntrada.toLowerCase() !== 'festivo') {
              acc[negocio].conHorario += 1;

              const realEntrada = row.horario_real_entrada;
              const esModificada = typeof realEntrada === 'string' && realEntrada.startsWith('@');
              
              const progMinutes = parseTimeToMinutes(progEntrada);
              const realMinutes = parseTimeToMinutes(realEntrada);

              if (progMinutes !== null && realMinutes !== null) {
                if (!esModificada && realMinutes <= progMinutes) {
                  acc[negocio].puntuales += 1;
                }
              }
            }
            
            return acc;
          }, {});
          setRegistrosPorNegocio(counts);


          // 2. Calcular horas programadas y reales por negocio
          const horasCalculadas = unfilteredDataForCharts.reduce((acc, row) => {
            let negocio = row.negocio || 'Sin Negocio';
            if (negocio.toUpperCase() === 'ADMINISTRACIÓN') {
              negocio = 'ADMIN';
            }
            if (negocio.toLowerCase() === 'logística inversa') {
              return acc; // Ignorar Logística Inversa
            }
            if (!acc[negocio]) {
              acc[negocio] = { progMinutes: 0, realMinutes: 0 };
            }

            // Horas Programadas
            const startProgMinutes = parseTimeToMinutes(row.horario_progr_entrada);
            const endProgMinutes = parseTimeToMinutes(row.horario_progr_salida);
            if (startProgMinutes !== null && endProgMinutes !== null) {
              let duration = endProgMinutes - startProgMinutes;
              if (duration < 0) { duration += 24 * 60; }
              acc[negocio].progMinutes += duration;
            }

            // Horas Reales
            const startRealMinutes = parseTimeToMinutes(row.horario_real_entrada);
            const endRealMinutes = parseTimeToMinutes(row.horario_real_salida);
            if (startRealMinutes !== null && endRealMinutes !== null) {
              let duration = endRealMinutes - startRealMinutes;
              if (duration < 0) { duration += 24 * 60; }
              acc[negocio].realMinutes += duration;
            }

            return acc;
          }, {});

          setHorasPorNegocio(horasCalculadas);

          // 4. Calcular datos para IID por negocio (Lógica mejorada y completa)
          const iidCalculado = unfilteredDataForCharts.reduce((acc, row) => {
            let negocio = row.negocio || 'Sin Negocio';
            if (negocio.toUpperCase() === 'ADMINISTRACIÓN') {
              negocio = 'ADMIN';
            }
            if (negocio.toLowerCase() === 'logística inversa') {
              return acc; // Ignorar Logística Inversa
            }
            if (!acc[negocio]) {
              acc[negocio] = { programados: 0, modificadas: 0, noProgramados: 0 };
            }

            // Contar horarios programados (el denominador)
            if (row.horario_progr_entrada && 
                row.horario_progr_entrada.toLowerCase() !== 'libre' &&
                row.horario_progr_entrada.toLowerCase() !== 'festivo') { // Usamos 'festivo' como en el resto del componente
              acc[negocio].programados++;
            }

            // Contar marcas modificadas (entrada o salida)
            const esModificada = (row.horario_real_entrada && row.horario_real_entrada.startsWith('@')) ||
                                 (row.horario_real_salida && row.horario_real_salida.startsWith('@'));
            if (esModificada) {
              acc[negocio].modificadas++;
            }
            
            // Contar horarios no programados (la condición que faltaba)
            if (!row.horario_progr_entrada) {
              acc[negocio].noProgramados++;
            }

            return acc;
          }, {});
          setIidDataPorNegocio(iidCalculado);

          // Calcular totales generales a partir del desglose
          let totalProgMinutesSum = 0;
          let totalRealMinutesSum = 0;
          for (const negocio in horasCalculadas) {
            totalProgMinutesSum += horasCalculadas[negocio].progMinutes;
            totalRealMinutesSum += horasCalculadas[negocio].realMinutes;
          }
          setTotalHorasProgramadas(totalProgMinutesSum / 60);
          setTotalHorasReales(totalRealMinutesSum / 60);

        } else {
            setTotalGrafico(0);
            setTotalHorasProgramadas(0);
            setTotalHorasReales(0);
        }
      } catch (error) {
        console.error("Error fetching or processing data:", error);
        setError("Error al cargar datos");
        setTotalRegistros("Error");
        setTotalTrabajadores("Error");
        setTotalHorasProgramadas("Error");
        setTotalHorasReales("Error");
      } finally {
        setLoading(false);
      }
    };

    loadAndProcessData();
  }, [vgFilters]);

  return (
    <div className="p-6 bg-gray-50 min-h-screen">
      {/* Encabezado y Filtro Global */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between mb-6">
        <div>
          <h1 className="text-3xl font-bold text-gray-800">Análisis de Eficiencia</h1>
          <p className="text-gray-500">Vista consolidada de los indicadores clave de rendimiento.</p>
        </div>
        {/* Filtro Global: Negocio */}
        <div className="flex flex-col sm:flex-row sm:items-end space-y-4 sm:space-y-0 sm:space-x-4 mt-4 sm:mt-0">
          {/* Filtro de Fecha Inicio */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Fecha Inicio</label>
            <input
              type="date"
              className="text-sm border rounded-md px-3 py-2 bg-white shadow-sm w-full sm:w-auto"
              value={vgFilters.fechaInicio}
              onChange={(e) => setVgFilters((f) => ({ ...f, fechaInicio: e.target.value }))}
            />
          </div>
          {/* Filtro de Fecha Fin */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Fecha Fin</label>
            <input
              type="date"
              className="text-sm border rounded-md px-3 py-2 bg-white shadow-sm w-full sm:w-auto"
              value={vgFilters.fechaFin}
              onChange={(e) => setVgFilters((f) => ({ ...f, fechaFin: e.target.value }))}
            />
          </div>
          {/* Filtro de Negocio */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Filtrar por Negocio</label>
            <select
              className="text-sm border rounded-md px-3 py-2 bg-white shadow-sm w-full sm:w-auto"
              value={vgFilters.negocio}
              onChange={(e) =>
                setVgFilters((f) => ({ ...f, negocio: e.target.value || "" }))
              }
            >
              <option value="">Todos los negocios</option>
              {negocioOptions.map((n) => (
                <option key={n} value={n}>
                  {n}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* === TUS BLOQUES EXISTENTES: NO SE TOCAN === */}

      {/* Fila 1: KPIs Principales */}
      <KpiContainer 
        filters={vgFilters} 
        onKpiUpdate={handleKpiUpdate}
        onBreakdownUpdate={setPuntualidadBreakdown}
        loading={loading}
        error={error}
        iidDataPorNegocio={iidDataPorNegocio}
        onAdherenciaDataLoaded={setAdherenciaDesglose}
      />

      {/* Nueva Fila de Componentes Personalizados */}
      <div className="bg-white p-4 rounded-lg shadow-md mb-6">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {/* Gráfico de Negocios */}
          <div className="col-span-1 md:col-span-1">
            <GraficoNegocios data={puntualidadBreakdown} />
          </div>
          {/* Placeholder 2 */}
          <div className="col-span-1 md:col-span-1">
            <GraficoAdherencia data={adherenciaDesglose} />
          </div>
          {/* Placeholder 3 */}
          <div className="col-span-1 md:col-span-1">
            <GraficoIID data={iidDataPorNegocio} />
          </div>
        </div>
      </div>

      {/* Fila 2: Gráficos (los que ya tenías) */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
        {/* Columna de Gráfico 1: Impacto por atraso */}
        <div className="bg-white p-4 rounded-lg shadow-md">
          <div className="mb-3">
            <div className="flex items-center">
              <h2 className="text-xl font-semibold text-gray-800">
                Impacto por atraso vs tiempo de sobrepermanencia (L–V)
              </h2>
              <div className="relative ml-2 group">
                <FiHelpCircle className="text-gray-500 cursor-pointer" />
                <div className="absolute bottom-full mb-2 w-72 bg-gray-800 text-white text-xs rounded-lg py-2 px-3 opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none z-10">
                  Este gráfico analiza el balance entre el tiempo perdido por atrasos y el tiempo de sobrepermanencia. Permite evaluar si la gestión del tiempo se traduce en una recuperación efectiva del tiempo productivo a nivel semanal. Azul: Total de minutos de atraso. Barra Roja: Sobrepermanencia (salida). Barra Naranja: Sobrepermanencia (entrada).
                  <div className="absolute top-full left-1/2 -translate-x-1/2 w-0 h-0 border-x-4 border-x-transparent border-t-4 border-t-gray-800"></div>
                </div>
              </div>
            </div>
            <p className="text-xs text-gray-500">
              Rango activo: {fmt(vgFilters.fechaInicio)} – {fmt(vgFilters.fechaFin)}
            </p>
          </div>

          <Suspense
            fallback={
              <div className="h-72 bg-gray-50 border border-dashed rounded-lg" />
            }
          >
            <ImpactoAtrasoVsNoProducidoSemana filters={vgFilters} />
          </Suspense>
        </div>
        {/* Columna de Gráfico 2 */}
        <div className="bg-white p-4 rounded-lg shadow-md flex flex-col">
          <div className="flex items-center mb-4">
            <h2 className="text-xl font-semibold text-gray-800">Distribución de Horas</h2>
            <div className="relative ml-2 group">
              <FiHelpCircle className="text-gray-500 cursor-pointer" />
              <div className="absolute bottom-full mb-2 w-72 bg-gray-800 text-white text-xs rounded-lg py-2 px-3 opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none z-10">
                Este componente visualiza la relación entre las horas que fueron planificadas para el trabajo y las que efectivamente se registraron. Es un indicador clave para analizar la eficiencia operativa y la precisión en la planificación de recursos.
                <div className="absolute top-full left-1/2 -translate-x-1/2 w-0 h-0 border-x-4 border-x-transparent border-t-4 border-t-gray-800"></div>
              </div>
            </div>
          </div>
          <div className="flex-grow flex items-center justify-center">
            <CircularTiempo filters={vgFilters} />
          </div>
        </div>
      </div>

      {/* Gráfico de Comparativa Anual */}
      <div className="bg-white p-4 rounded-lg shadow-md mt-6">
        <div className="flex items-center mb-4">
          <h2 className="text-xl font-semibold text-gray-800">Comparativa de Atrasos vs Año Anterior</h2>
          <div className="relative ml-2 group">
            <FiHelpCircle className="text-gray-500 cursor-pointer" />
            <div className="absolute bottom-full mb-2 w-72 bg-gray-800 text-white text-xs rounded-lg py-2 px-3 opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none z-10">
              Este gráfico ofrece una perspectiva histórica del rendimiento de la puntualidad. Compara el total de minutos de atraso acumulados en el período actual con los del mismo período en el año anterior, permitiendo identificar tendencias y evaluar el impacto de las iniciativas de mejora.
              <div className="absolute top-full left-1/2 -translate-x-1/2 w-0 h-0 border-x-4 border-x-transparent border-t-4 border-t-gray-800"></div>
            </div>
          </div>
        </div>
        <ComparativaAtrasosAnual filters={vgFilters} />
      </div>

      {/* Fila 3: Tabla de Datos (la que ya tenías) */}
      <div className="bg-white p-4 rounded-lg shadow-md mt-6">
        <h2 className="text-xl font-semibold text-gray-800 mb-4">Tabla de Detalles</h2>
        <OkrCascadePlaceholder kpiValues={kpiValues} testJson={testJson} /> {/* Reemplazar el div placeholder con el nuevo componente */}
      </div>

      {/* Botón de Reporte */}
      <div className="mt-6 flex justify-end space-x-4">
        <button
          onClick={() => setShowDebug(!showDebug)}
          className="bg-yellow-500 hover:bg-yellow-600 text-white font-bold py-2 px-4 rounded-lg shadow-md flex items-center space-x-2 transition-colors duration-200"
        >
          <span>{showDebug ? 'Ocultar Debug' : 'Mostrar Debug'}</span>
        </button>
        <button
          onClick={() => setShowReport(!showReport)}
          className="bg-gray-800 hover:bg-gray-700 text-white font-bold py-2 px-4 rounded-lg shadow-md flex items-center space-x-2 transition-colors duration-200"
        >
          <FiFileText />
          <span>{showReport ? 'Ocultar Reporte' : 'Mostrar Reporte'}</span>
        </button>
      </div>

      {/* Contenedor del Reporte */}
      {showReport && (
        <div className="bg-gray-900 p-6 rounded-lg shadow-xl mt-6 text-white font-mono text-sm overflow-auto max-h-96">
          <pre>{JSON.stringify(getColumnReport(), null, 2)}</pre>
        </div>
      )}

      {showDebug && (
        <>
          {/* Zona de Debug */}
          <div className="bg-gray-100 border-2 border-dashed border-gray-400 p-4 rounded-lg mt-6">
            <h3 className="text-lg font-semibold text-gray-700 mb-2">Zona de Pruebas</h3>
            <div className="text-sm text-gray-600 space-y-1">
              <p className="flex items-center">
                <strong>Registros Totales:</strong>{' '}
                <span className="ml-2">{totalRegistros === null ? 'Cargando...' : formatNumber(totalRegistros)}</span>
                {totalRegistros > 0 && (
                  <button onClick={() => setShowDetailsModal(true)} className="ml-4 text-blue-600 hover:text-blue-800">
                    <FiEye />
                  </button>
                )}
              </p>
              <p>
                <strong>Trabajadores Únicos (RUT):</strong>{' '}
                {totalTrabajadores === null ? 'Cargando...' : formatNumber(totalTrabajadores)}
              </p>
              <p>
                <strong>Total Horas Programadas:</strong>{' '}
                {totalHorasProgramadas === null ? 'Cargando...' : `${formatNumber(totalHorasProgramadas, { minimumFractionDigits: 1, maximumFractionDigits: 1 })} hrs`}
              </p>
              <p>
                <strong>Total Horas Reales:</strong>{' '}
                {totalHorasReales === null ? 'Cargando...' : `${formatNumber(totalHorasReales, { minimumFractionDigits: 1, maximumFractionDigits: 1 })} hrs`}
              </p>
              <hr className="my-2 border-gray-300"/>
              <h4 className="font-semibold text-gray-700">Desglose de Horas por Negocio:</h4>
              {Object.entries(horasPorNegocio).map(([negocio, horas]) => (
                <div key={negocio} className="text-xs">
                  <strong>{negocio}:</strong>
                  <span className="ml-2">Prog: {formatNumber(horas.progMinutes / 60, { minimumFractionDigits: 1, maximumFractionDigits: 1 })} hrs</span>
                  <span className="ml-2">|</span>
                  <span className="ml-2">Real: {formatNumber(horas.realMinutes / 60, { minimumFractionDigits: 1, maximumFractionDigits: 1 })} hrs</span>
                </div>
              ))}
            </div>
          </div>

          {/* Zona de Debug para Gráfico Negocios */}
          <div className="bg-gray-100 border-2 border-dashed border-gray-400 p-4 rounded-lg mt-6">
            <h3 className="text-lg font-semibold text-gray-700 mb-2">Zona de Pruebas - Gráfico Negocios</h3>
            <div className="text-sm text-gray-600 space-y-1">
              <p>
                <strong>Registros Totales (Gráfico):</strong>{' '}
                {totalGrafico === null ? 'Cargando...' : formatNumber(totalGrafico)}
              </p>
              <hr className="my-2 border-gray-300"/>
              <div className="flex items-center space-x-2">
                <select
                  onChange={(e) => handleDebugNegocio(e.target.value)}
                  className="my-2 px-3 py-1 text-xs border border-gray-300 rounded-md focus:outline-none focus:border-blue-500"
                >
                  <option value="">Seleccionar Negocio</option>
                  {negocioOptions.map(n => (
                    <option key={n} value={n}>{n}</option>
                  ))}
                </select>
              </div>
              {debugData && (
                <div className="mt-2 p-2 bg-blue-50 border border-blue-200 rounded-md text-xs">
                  <h5 className="font-bold">Desglose "{debugData.negocio}"</h5>
                  <p>Total de Registros: {debugData.total}</p>
                  <p className="text-red-600"> -&nbsp;Sin Horario Prog.: {debugData.sinProgEntrada}</p>
                  <p className="text-red-600"> -&nbsp;Días Libres: {debugData.libres}</p>
                  <p className="text-red-600"> -&nbsp;Días Festivos: {debugData.festivos}</p>
                  <p className="font-semibold border-t border-blue-200 mt-1 pt-1"> =&nbsp;Horarios Válidos: {debugData.conHorarioValido}</p>
                  <div className="pl-4">
                    <p className="text-green-600">↳ Puntuales (exactos): {debugData.puntualesExactos}</p>
                    <p className="text-green-600">↳ Tempranos: {debugData.tempranos}</p>
                    <p className="text-orange-600">↳ Modificados (descartados): {debugData.modificados}</p>
                    <p className="text-red-600">↳ Tarde (descartados): {debugData.tarde}</p>
                  </div>
                </div>
              )}
              <hr className="my-2 border-gray-300"/>
              <h4 className="font-semibold text-gray-700">Desglose por Negocio:</h4>
              {Object.entries(registrosPorNegocio).map(([negocio, counts]) => {
                const porcentaje = counts.conHorario > 0 
                  ? ((counts.puntuales / counts.conHorario) * 100)
                  : 0;

                return (
                  <p key={negocio}>
                    <strong>{negocio}:</strong> {formatNumber(counts.total)}{' '}
                    <span className="text-gray-500">(Horario Válido: {formatNumber(counts.conHorario)})</span>
                    <span className="text-green-600 ml-2">(Puntuales: {formatNumber(counts.puntuales)})</span>
                    <span className="text-blue-600 ml-2">({formatNumber(porcentaje, { minimumFractionDigits: 1, maximumFractionDigits: 1 })}%)</span>
                  </p>
                );
              })}
            </div>
          </div>
        </>
      )}

      <DetailsModal 
        show={showDetailsModal} 
        onClose={() => setShowDetailsModal(false)} 
        data={detailedData} 
      />
    </div>
  );

  function getColumnReport() {
    return {
      "Filtros Globales": [
        "fechaInicio",
        "fechaFin",
        "negocio",
        "unidadProd",
        "codCentroCosto / ceco",
        "turno",
        "rut",
        "nombre",
        "reglaDiezMin",
        "limit"
      ],
      "KPI de Puntualidad": [
        "estadisticas.puntualidad_registros.llegaron_puntuales",
        "estadisticas.puntualidad_registros.llegaron_temprano",
        "registros_con_horarios",
        "datos.horario_progr_entrada",
        "datos.horario_progr_salida",
        "datos.horario_real_entrada",
        "datos.horario_real_salida"
      ],
      "KPI de Adherencia de Horas": [
        "estadisticas.puntualidad_registros.llegaron_puntuales",
        "estadisticas.puntualidad_registros.llegaron_temprano",
        "registros_con_horarios",
        "datos.horario_progr_entrada",
        "datos.horario_progr_salida",
        "datos.horario_real_entrada",
        "datos.horario_real_salida"
      ],
      "KPI de Índice de Integridad de Datos (IID)": [
        "datos.horario_progr_entrada",
        "datos.horario_progr_salida",
        "datos.horario_real_entrada",
        "datos.horario_real_salida"
      ],
      "Impacto por atraso vs tiempo de sobrepermanencia": [
        "fechaInicio",
        "fechaFin",
        "negocio",
        "unidadProd",
        "codCentroCosto / ceco",
        "turno",
        "nombre",
        "limit",
        "registros con horas reales/programadas",
        "dia_semana",
        "minutos_atraso"
      ],
      "Distribución de Horas": [
        "fechaInicio",
        "fechaFin",
        "negocio",
        "horario_real_entrada",
        "horario_real_salida",
        "horario_progr_entrada",
        "horario_progr_salida"
      ]
    };
  }
}
