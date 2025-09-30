
import { subMonths } from 'date-fns';
import { useState, useEffect, useMemo, useRef, lazy, Suspense } from 'react';
import { createPortal } from 'react-dom';
import { FiFilter, FiBarChart2, FiPieChart, FiCalendar, FiClock, FiAlertTriangle, FiX, FiSearch, FiSettings, FiHelpCircle } from 'react-icons/fi';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, LineChart, Line } from 'recharts';
import { useNavigate, useLocation } from 'react-router-dom'; // Importar useNavigate y useLocation
import TopPuntualesView from '../GraficosView/TopPuntualesView.jsx';
import TopAtrasosView from '../GraficosView/TopAtrasosView.jsx';
import KpiResumenContainer from '../GraficosView/KpiResumenContainer.jsx';
import OrganizationFiltersPanel from '../GraficosView/utils/OrganizationFiltersPanel.jsx';
import { API_BASE_URL } from '../GraficosView/utils/constants.js';
import usePuntualidadData from '../hooks/usePuntualidadData.js'; // Importar usePuntualidadData
import { fetchPuntualidadAgregada, fetchPuntualidadData, fetchPermisosAnalysis } from '../api/analysisApi.js';
import { esDiaLibre, analizarTipoDia } from '../GraficosView/utils/dayUtils.js';
import { normalizeText, highlightMatch } from '../GraficosView/utils/textSearch.js';

// Función auxiliar para convertir tiempo HH:MM a minutos desde la medianoche
const timeToMinutes = (timeStr) => {
  if (!timeStr || typeof timeStr !== 'string' || !timeStr.includes(':')) {
    return null; // Retornar null para indicar que no es un tiempo válido
  }
  const [hours, minutes] = timeStr.split(':').map(Number);
  return hours * 60 + minutes;
};
import useNombreSuggestions from '../GraficosView/hooks/useNombreSuggestions.js';
import buildPieChartData from '../GraficosView/utils/buildPieChartData.js';
import { buildCentroCostoStats, buildAreaStats, buildNegocioStats } from '../GraficosView/utils/aggregateStats.js';
import computeKpis from '../GraficosView/utils/kpis.js';
import analyzeWorkerData from '../features/puntualidad/analysis/analyzeWorkerData.js';
import MarcasAlteradasModal from '../features/puntualidad/modals/MarcasAlteradasModal.jsx';
// Ya no necesitamos importar centro_costos.json directamente aquí, ya que viene de usePuntualidadData
// import centroCostosData from '../../centro_costos.json';

import { procesarHistorialDiario } from '../GraficosView/utils/procesarHistorialDiario.js';

const SimpleKpiModal = lazy(() => import('../components/modals/SimpleKpiModal.jsx'));
const WorkerHistoryModal = lazy(() => import('../features/puntualidad/modals/WorkerHistoryModal.jsx'));
const WorkersListModal = lazy(() => import('../features/puntualidad/modals/WorkersListModal.jsx'));
const PorcentajePuntualidadModal = lazy(() => import('../features/puntualidad/modals/PorcentajePuntualidadModal.jsx'));
const LlegadasTardiasModal = lazy(() => import('../features/puntualidad/modals/LlegadasTardiasModal.jsx'));
const PromedioAtrasoModal = lazy(() => import('../features/puntualidad/modals/PromedioAtrasoModal.jsx'));
const HistorialDetalladoModal = lazy(() => import('../features/puntualidad/modals/HistorialDetalladoModal.jsx'));
const BehaviorAnalysisModal = lazy(() => import('../features/puntualidad/modals/BehaviorAnalysisModal.jsx'));
import LoadingSkeleton from '../components/LoadingSkeleton';
import { useConfig } from '../contexts/ConfigContext'; // si lo usas en el archivo
const DistribucionPie = lazy(() => import('../features/puntualidad/components/DistribucionPie.jsx'));
const DistribucionSemanalAtrasosChart = lazy(() => import('../features/puntualidad/components/DistribucionSemanalAtrasosChart.jsx'));

const HeatmapLlegadasAuto = lazy(() => import('../features/puntualidad/components/HeatmapLlegadasAuto.jsx'));
import useTopPuntualidadDatasets from '../GraficosView/utils/useTopPuntualidadDatasets.js';
import TopTempranasVecesView from '../GraficosView/TopTempranasVecesView.jsx';
import JustificacionDetalleModal from '../GraficosView/JustificacionDetalleModal.jsx';
const RankingAtrasosDinamico = lazy(() => import('../features/puntualidad/components/RankingAtrasosDinamico.jsx'));
import TopAtrasosTiempoView from '../GraficosView/TopAtrasosTiempoView.jsx';
const HeatmapLlegadas = lazy(() => import('../features/puntualidad/components/HeatmapLlegadas.jsx'));
const PorcentajePuntualidadPorNegocioPie = lazy(() => import('../features/puntualidad/components/PorcentajePuntualidadPorNegocioPie.jsx'));
const PorcentajeAtrasoPorNegocioPie = lazy(() => import('../features/puntualidad/components/PorcentajeAtrasoPorNegocioPie.jsx')); // <-- NUEVO

import PdfButton from '../components/common/PdfButton.jsx';
import PdfGenerator from '../components/common/PdfGenerator.jsx';


const PuntualidadView = () => {
  const navigate = useNavigate(); // Inicializar useNavigate
  const location = useLocation(); // Obtener la ubicación actual
  // Obtener estados y datos precargados de usePuntualidadData
  const {
    filterOptions: precargadasFilterOptions,
    allEmployees: precargadosAllEmployees,
    isInitialLoading: isPreloading,
    loadingProgress,
    error: preloadError,
  } = usePuntualidadData();

  const [showFilters, setShowFilters] = useState(false);
  const [data, setData] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);
  const [kpiModal, setKpiModal] = useState({ isOpen: false, kpiType: '', title: '', currentValue: 0 });
  const [workerHistoryModal, setWorkerHistoryModal] = useState({
    isOpen: false,
    workerData: null,
    workerName: '',
    filterType: 'temprano',
    appliedFilters: {},
    showBackButton: false,
    returnToBehaviorAnalysis: null // Nuevo campo para guardar el estado
  });
  const [workersListModal, setWorkersListModal] = useState({
    isOpen: false,
    appliedFilters: {},
    contexto: 'tarde' // Añadir contexto por defecto
  });

  // Estado para modal de análisis de comportamiento
  const [behaviorAnalysisModal, setBehaviorAnalysisModal] = useState({
    isOpen: false,
    category: '',
    appliedFilters: {}
  });

  // Estados para los nuevos modales de KPIs
  const [porcentajePuntualidadModal, setPorcentajePuntualidadModal] = useState({ isOpen: false });
  const [llegadasTardiasModal, setLlegadasTardiasModal] = useState({ isOpen: false });
  const [promedioAtrasoModal, setPromedioAtrasoModal] = useState({ isOpen: false });
 
  // Cache para información de trabajadores
  const [workerInfoCache, setWorkerInfoCache] = useState({});

  // Estado para anomalías detectadas
  const [anomalias, setAnomalias] = useState({
    tempranas: [],
    tardias: [],
    mostrarAlerta: false
  });

  const { configTardios } = useConfig();




  // Función para detectar días libres (definida globalmente) - incluye FESTIVO
  
  // Función para procesar datos del historial diario dinámico (DEBUGGING)

// Estados para filtros
// Estado de filtros (sin hooks adentro)
const [filters, setFilters] = useState(() => {
  const toYYYYMMDD = (date) => {
    const year = date.getFullYear();
    const month = (date.getMonth() + 1).toString().padStart(2, '0'); // getMonth() es 0-indexado
    const day = date.getDate().toString().padStart(2, '0');
    return `${year}-${month}-${day}`;
  };

  const today = new Date();
  const oneMonthAgo = subMonths(today, 1);

  // Leer filtros de la URL al inicio
  const queryParams = new URLSearchParams(location.search);
  return {
    fechaInicio: queryParams.get('fechaInicio') || toYYYYMMDD(oneMonthAgo),
    fechaFin: queryParams.get('fechaFin') || toYYYYMMDD(today),
    negocio: queryParams.get('negocio') || '',
    unidadProd: queryParams.get('unidadProd') || '',
    codCentroCosto: queryParams.get('codCentroCosto') || '',
    tipoCeco: queryParams.get('tipoCeco') || '', // Añadir tipoCeco
    turno: queryParams.get('turno') || 'todos',
    rut: queryParams.get('rut') || '',
    nombre: queryParams.get('nombre') || ''
  };
});
 
  const {
    llegadasTempranasData,
    llegadasTardiasData,
    conteoTempranasVecesData,
    totalAtrasoMinutosData
  } = useTopPuntualidadDatasets({ data, filters });

// Hook de sugerencias (debajo del estado de filtros)
  // Usar allEmployees precargados directamente
  const allWorkers = useMemo(() => {
    return precargadosAllEmployees;
  }, [precargadosAllEmployees]);

  const { suggestions: nameSuggestions, findSuggestions } = useNombreSuggestions(allWorkers);
  const [showNameSuggestions, setShowNameSuggestions] = useState(false);
  const [dropdownPosition, setDropdownPosition] = useState({ top: 0, left: 0, width: 0 });
  const nameInputRef = useRef(null);

  const handleAdvancedNameSearch = (e) => {
    const { value } = e.target;
    setFilters(prev => ({ ...prev, nombre: value, rut: '' }));
    findSuggestions(value);
    if (nameInputRef.current) {
      const rect = nameInputRef.current.getBoundingClientRect();
      setDropdownPosition({ top: rect.bottom + window.scrollY, left: rect.left + window.scrollX, width: rect.width });
    }
    setShowNameSuggestions(true);
  };

  const selectNameSuggestion = (suggestion) => {
    setFilters(prev => ({ ...prev, nombre: suggestion.nombre, rut: suggestion.rut }));
    setShowNameSuggestions(false);
    // La llamada a loadPuntualidadData() se elimina aquí
    // porque el useEffect unificado se encargará de recargar los datos
    // cuando los filtros 'nombre' y 'rut' cambien.
  };

  const clearNameSearch = () => {
    setFilters(prev => ({ ...prev, nombre: '', rut: '' }));
    setShowNameSuggestions(false);
  };




  // Estado para modal de historial detallado
  const [showHistorialModal, setShowHistorialModal] = useState(false);




  // Función para determinar si un trabajador es tardío según la configuración
  const esTrabajadorTardio = (diasTarde, totalDiasLaborales, fechas = []) => {
    if (configTardios.tipo === 'umbral_mensual') {
      // Nueva lógica: 4 o más veces tarde en el período = tardío
      return diasTarde >= configTardios.umbral_tardios_mes;
    } else {
      // Lógica original: porcentaje sobre días laborales
      const porcentaje = totalDiasLaborales > 0 ? (diasTarde / totalDiasLaborales) * 100 : 0;
      return porcentaje >= configTardios.porcentaje_minimo;
    }
  };

  // Función para analizar datos del trabajador seleccionado


  // Función para abrir modal del trabajador
  const openWorkerModal = (workerName, workerRut, fromHistorialDetallado = false) => {
    const workerData = {
      nombre: workerName,
      rut: workerRut
    };
    handleWorkerClick(workerData, 'temprano', fromHistorialDetallado);
  };

  // Función para cerrar modal de trabajador y volver al análisis de comportamiento

  // Opciones para filtros (ahora derivadas de precargadasFilterOptions)
  // Ya no necesitamos estos estados aquí, ya que OrganizationFiltersPanel los manejará internamente
  // const [negocioOptions, setNegocioOptions] = useState([]);
  // const [unidadProdOptions, setUnidadProdOptions] = useState([]);
  // const [ccOptions, setCcOptions] = useState([]);

  function isEmployeeSelected() {
    return Boolean((filters?.rut ?? '').trim() || (filters?.nombre ?? '').trim());
  }

  // Lógica para extraer opciones de los datos de centros de costo y aplicar cascada
  // Este useEffect ya no es necesario aquí, ya que OrganizationFiltersPanel manejará el filtrado internamente
  // useEffect(() => {
  //   const fullMap = precargadasFilterOptions?.fullMap || {};
  //   if (Object.keys(fullMap).length > 0) {
  //     const allNegocios = new Set();
  //     const filteredUnidadesProd = new Set();
  //     const filteredCc = [];

  //     Object.values(fullMap).forEach(item => {
  //       // Siempre añadir todos los negocios
  //       if (item['Nivel 1']) {
  //         allNegocios.add(item['Nivel 1']);
  //       }

  //       // Filtrar unidades productivas por negocio seleccionado
  //       if (!filters.negocio || item['Nivel 1'] === filters.negocio) {
  //         if (item.UnidadProd) {
  //           filteredUnidadesProd.add(item.UnidadProd);
  //         }
  //       }

  //       // Filtrar centros de costo por negocio y unidad productiva seleccionados
  //       if ((!filters.negocio || item['Nivel 1'] === filters.negocio) &&
  //           (!filters.unidadProd || item.UnidadProd === filters.unidadProd)) {
  //         if (item.CentroCosto && item['Descripcion Ceco']) {
  //           filteredCc.push({
  //             code: String(item.CentroCosto),
  //             description: `${item['Descripcion Ceco']} (${item.CentroCosto})`
  //           });
  //         }
  //       }
  //     });

  //     setNegocioOptions(Array.from(allNegocios).sort());
  //     setUnidadProdOptions(Array.from(filteredUnidadesProd).sort());
  //     setCcOptions(filteredCc.sort((a, b) => a.description.localeCompare(b.description)));
  //   }
  // }, [precargadasFilterOptions, filters.negocio, filters.unidadProd]); // Dependencias: precargadasFilterOptions y los filtros de negocio/unidadProd

  // No necesitamos cargar opciones de filtro desde una API si ya las tenemos en el JSON local
  // Eliminar el useEffect que llama a /api/filter-options

  // Cargar empleados cuando cambian los filtros

  // Función principal para cargar datos de puntualidad
  const loadPuntualidadData = async () => {
  setIsLoading(true);
  setError(null);
  setData(null);

  try {
    const params = new URLSearchParams({
      fechaInicio: filters.fechaInicio,
      fechaFin: filters.fechaFin,
      ...(filters.negocio && { negocio: filters.negocio }),
      ...(filters.unidadProd && { unidadProd: filters.unidadProd }),
      ...(filters.tipoCeco && { tipoCeco: filters.tipoCeco }), // Asegurar que tipoCeco se envíe
      ...(filters.codCentroCosto && { codCentroCosto: filters.codCentroCosto }),
      ...(filters.turno && { turno: filters.turno }),
      ...(filters.rut && { rut: filters.rut }),
      ...(filters.nombre && { nombre: filters.nombre })
    });

    const [puntualidadData, permisosResponse] = await Promise.all([
      fetchPuntualidadData(filters),
      fetchPermisosAnalysis(filters) // Usar el nuevo endpoint que no requiere RUT.
    ]);

    let datos = puntualidadData.datos || [];
    // El nuevo endpoint devuelve un objeto con una propiedad `tablas`.
    const permisos = permisosResponse?.tablas?.todosLosRegistros || [];

    // Adaptar al nuevo formato de `permisos`.
    const permisosSet = new Set(permisos.map(p => `${p.fecha}::${p.rut}`));

    // Filtrar los datos de puntualidad para excluir los registros que coincidan en fecha y RUT con un permiso
    datos = datos.filter(d => !permisosSet.has(`${d.fecha}::${d.rut}`));

    // 1) Pie
    const pieChartData = buildPieChartData(datos, configTardios, filters.reglaDiezMin);
    // 3) Historial
    const historialDiarioData = procesarHistorialDiario(
      datos,
      filters.fechaInicio,
      filters.fechaFin
    );
 // --- Garantizar que kpisDerivados exista ---
 // Si tienes la utilidad computeKpis, úsala para derivar algunos KPIs;
 // si no, queda como {} para no romper.
 let kpisDerivados = {};
 try {
   if (typeof computeKpis === 'function') {
     kpisDerivados = computeKpis(datos, { pieChartData, reglaDiezMin: filters.reglaDiezMin }) || {};
   }
 } catch (e) {
   console.debug('[kpisDerivados] computeKpis falló o no existe, se usa {}', e);
   kpisDerivados = {};
 }

    // 4) Agregados (centro/área/negocio)
    const centroCostoData = buildCentroCostoStats(datos, { limit: 10 });
    const areaData = buildAreaStats(datos, { limit: 8 });
    const negocioData = buildNegocioStats(datos, { limit: 10 }); // <-- NUEVO: Datos por negocio
const backendKpis = {
  totalTrabajadores: puntualidadData?.estadisticas?.trabajadores_unicos || 0,
  totalRegistros: puntualidadData?.total_registros || 0,
  registrosConHorarios: puntualidadData?.registros_con_horarios || 0,
  porcentajePuntualidad: {
    temprano: Number(puntualidadData?.estadisticas?.puntualidad?.porcentaje_temprano || 0),
    puntual: Number(puntualidadData?.estadisticas?.puntualidad?.porcentaje_puntual || 0),
    tarde: Number(puntualidadData?.estadisticas?.puntualidad?.porcentaje_tarde || 0),
  },
};
// --- Completar KPIs que faltan (tardanzas y promedio) ---
const pctTemprano = Number(backendKpis?.porcentajePuntualidad?.temprano || 0);
const pctPuntual  = Number(backendKpis?.porcentajePuntualidad?.puntual  || 0);
const pctTarde    = Number(backendKpis?.porcentajePuntualidad?.tarde    || 0);
const totalRegs   = Number(backendKpis?.totalRegistros || 0);

// 1) % puntualidad general (temprano + puntual) si no lo traía ya listo
const porcentajePuntualidadGeneral =
  typeof kpisDerivados?.porcentajePuntualidadGeneral === 'number'
    ? kpisDerivados.porcentajePuntualidadGeneral
    : Number((pctTemprano + pctPuntual).toFixed(1));

// 2) Total llegadas tardías desde % tarde y total registros si no viene del derivado
const totalLlegadasTardias =
  typeof kpisDerivados?.totalLlegadasTardias === 'number'
    ? kpisDerivados.totalLlegadasTardias
    : Math.round(totalRegs * (pctTarde / 100));

// 3) Promedio de atraso en minutos: usar derivado si existe, si no, 0
const promedioMinutosAtraso =
  typeof kpisDerivados?.promedioMinutosAtraso === 'number'
    ? kpisDerivados.promedioMinutosAtraso
    : 0;

// KPIs que complementan a los del backend
const kpisFrontend = {
  porcentajePuntualidadGeneral,
  totalLlegadasTardias,
  promedioMinutosAtraso
};

    // processedData limpio
    const processedData = {
  rawData: datos,
  estadisticas: puntualidadData.estadisticas || {},
  periodo: puntualidadData.periodo || {},
    kpis: {
          ...backendKpis,     // ⬅️ KPIs del backend
    ...kpisDerivados,   // ⬅️ lo que ya calcule tu util
      ...kpisFrontend     // ⬅️ completar: % general, tardanzas, promedio
    },
  pieChartData,
  historialDiarioData,
  needsProcessing: true,
  centroCostoData,
  areaData,
  negocioData // <-- NUEVO: Añadir datos por negocio
};

    setData(processedData);


  } catch (err) {
    console.error('❌ Error cargando datos de puntualidad:', err);
    setError(err.message);
  } finally {
    setIsLoading(false);
  }
};




  // Función para obtener información del período del historial diario
  const getHistorialPeriodInfo = () => {
    if (!filters.fechaInicio || !filters.fechaFin) {
      return { agrupacion: 'Diario', diffDays: 0, descripcion: 'Seleccione un período' };
    }

    const inicio = new Date(filters.fechaInicio);
    const fin = new Date(filters.fechaFin);
    const diffTime = Math.abs(fin - inicio);
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

    let agrupacion = '';
    let descripcion = '';

    if (diffDays <= 31) {
      agrupacion = 'Diario';
      descripcion = 'Cada punto representa un día específico';
    } else if (diffDays <= 93) {
      agrupacion = 'Semanal';
      descripcion = 'Cada punto representa una semana (lunes a domingo)';
    } else if (diffDays <= 186) {
      agrupacion = 'Quincenal';
      descripcion = 'Cada punto representa una quincena (1-15 y 16-fin de mes)';
    } else {
      agrupacion = 'Mensual';
      descripcion = 'Cada punto representa un mes completo';
    }

    return { agrupacion, diffDays, descripcion };
  };


  // Componente de placeholder para gráficos no cargados
  const ChartPlaceholder = ({ title, height = "h-64" }) => (
    <div className={`${height} flex flex-col items-center justify-center bg-gray-50 rounded-lg border-2 border-dashed border-gray-300`}>
      <div className="animate-pulse">
        <FiBarChart2 className="text-4xl text-gray-400 mb-2" />
      </div>
      <p className="text-gray-500 text-sm">{title}</p>
      <p className="text-gray-400 text-xs mt-1">Cargando cuando sea visible...</p>
    </div>
  );

  // Función para activar carga de gráficos cuando sea necesario
  const loadChart = (chartType) => {
    setVisibleCharts(prev => ({ ...prev, [chartType]: true }));
  };

  // Procesamiento optimizado de datos para gráficos usando useMemo con paginación
  const chartData = useMemo(() => {
    if (!data || !data.needsProcessing) {
      return {
        llegadasTempranasData: [],
        llegadasTardiasData: [],
        isProcessing: false
      };
    }
    const rawData = data.rawData || [];
    // Debug: Verificar datos disponibles
    if (rawData.length > 0) {
      // ...existing code...
    }
    // Optimización mejorada: Procesamiento por lotes
    // Desactivado temporalmente para depuración de conteo de atrasos
    const dataToProcess = rawData;
    const shouldSample = false; // Forzar a false para depuración
    // Función para detectar anomalías en minutos
    const detectarAnomalia = (minutos, tipo) => {
      if (tipo === 'temprano') {
        // Anomalía si llega más de 2 horas temprano (120 minutos)
        return minutos > 120;
      } else if (tipo === 'tarde') {
        // Anomalía si llega más de 2 horas tarde (120 minutos)
        return minutos > 120;
      }
      return false;
    };

    // Generar datos específicos del empleado si está seleccionado
    const employeeSpecificData = (() => {
      if (!isEmployeeSelected()) return null;
      const employeeData = dataToProcess.filter(item =>
        item.rut === filters.rut || item.nombre === filters.nombre
      );
      if (employeeData.length === 0) return null;

      // Información básica del empleado
      const empleadoInfo = employeeData;
      // Estadísticas de puntualidad del empleado
      const stats = {
        totalRegistros: employeeData.length,
        llegadasTempranas: employeeData.filter(item => item.llego_temprano_entrada).length,
        llegadasPuntuales: employeeData.filter(item => !item.llego_temprano_entrada && item.minutos_tarde_entrada === 0).length,
        llegadasTardias: employeeData.filter(item => (item.minutos_tarde_entrada || 0) > 0).length
      };
      // Calcular porcentajes
      stats.porcentajeTempranas = ((stats.llegadasTempranas / stats.totalRegistros) * 100).toFixed(1);
      stats.porcentajePuntuales = ((stats.llegadasPuntuales / stats.totalRegistros) * 100).toFixed(1);
      stats.porcentajeTardias = ((stats.llegadasTardias / stats.totalRegistros) * 100).toFixed(1);
      stats.porcentajePuntualidadGeneral = ((stats.llegadasTempranas + stats.llegadasPuntuales) / stats.totalRegistros * 100).toFixed(1);
      // Análisis de tendencias por día de la semana
      const diasSemanaJS = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'];
      const diasSemanaOrdenados = ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado', 'Domingo'];
      const tendenciasPorDia = diasSemanaOrdenados.map(dia => {
        const registrosDia = employeeData.filter(item => {
          // Usar parseado más robusto para evitar problemas de zona horaria
          const fechaParts = item.fecha.split('-'); // Formato: YYYY-MM-DD
          const fecha = new Date(parseInt(fechaParts), parseInt(fechaParts) - 1, parseInt(fechaParts));
          const diaJS = diasSemanaJS[fecha.getDay()]; // Obtener día según JavaScript (0=Domingo)
          return diaJS === dia;
        });
        return {
          dia,
          total: registrosDia.length,
          tempranas: registrosDia.filter(item => item.llego_temprano_entrada).length,
          puntuales: registrosDia.filter(item => !item.llego_temprano_entrada && item.minutos_tarde_entrada === 0).length,
          tardias: registrosDia.filter(item => (item.minutos_tarde_entrada || 0) > 0).length
        };
      }).filter(dia => dia.total > 0);
      // Análisis de horarios más problemáticos
      const registrosTardios = employeeData.filter(item => (item.minutos_tarde_entrada || 0) > 0);
      const promedioAtraso = registrosTardios.length > 0 ?
        (registrosTardios.reduce((sum, item) => sum + item.minutos_tarde_entrada, 0) / registrosTardios.length).toFixed(1) : 0;
      const peorAtraso = registrosTardios.length > 0 ?
        Math.max(...registrosTardios.map(item => item.minutos_tarde_entrada)) : 0;
      return {
        empleadoInfo,
        stats,
        tendenciasPorDia,
        promedioAtraso,
        peorAtraso,
        registrosTardios: registrosTardios.slice(0, 10) // Top 10 peores atrasos
      };
    })();
    // --- Top Atrasos (Bar Chart) ---
    const llegadasTardiasData = (() => {
      const map = {};
      const filtered = dataToProcess.filter(
        (r) => (r.minutos_tarde_entrada || 0) > 0 && !esDiaLibre(r.horario_progr_entrada)
      );
      filtered.forEach((r) => {
        if (!map[r.nombre]) {
          map[r.nombre] = {
            nombre: r.nombre,
            rut: r.rut,
            centro_costo: r.centro_costo,
            vecesLlegaTarde: 0,
            totalMinutosTarde: 0,
            peorRetraso: 0,
            fechaPeorRetraso: r.fecha,
          };
        }
        map[r.nombre].vecesLlegaTarde += 1;
        map[r.nombre].totalMinutosTarde += r.minutos_tarde_entrada;
        if (r.minutos_tarde_entrada > map[r.nombre].peorRetraso) {
          map[r.nombre].peorRetraso = r.minutos_tarde_entrada;
          map[r.nombre].fechaPeorRetraso = r.fecha;
        }
      });
      return Object.values(map)
        .sort((a, b) => b.vecesLlegaTarde - a.vecesLlegaTarde)
        .slice(0, 20)
        .map((x) => ({
          ...x,
          nombreCorto: (x.nombre || '').split(' ').slice(0,2).join(' '),
          minutos: x.vecesLlegaTarde,
          promedioMinutosTarde: x.vecesLlegaTarde > 0 ? Math.round(x.totalMinutosTarde / x.vecesLlegaTarde) : 0,
        }));
    })();
    return {
      llegadasTempranasData,
      llegadasTardiasData,
      employeeSpecificData,
      shouldSample,
      isProcessing: false
    };
  }, [data, filters]);

  // Cargar datos iniciales al montar el componente
  useEffect(() => {
    // Solo cargar si las fechas están definidas.
    if (filters.fechaInicio && filters.fechaFin) {
      loadPuntualidadData();
    }
  }, []); // Dependencia vacía para que se ejecute solo una vez al montar

// Campos fijos que no deben cambiarse desde la UI
const handleFilterChange = (e) => {
  const { name, value } = e.target;

  setFilters((prev) => {
    let newFilters = { ...prev, [name]: value };

    // Lógica de cascada para filtros de organización
    if (name === 'negocio') {
      newFilters.unidadProd = ''; // Resetear unidad productiva si cambia el negocio
      newFilters.codCentroCosto = ''; // Resetear centro de costo si cambia el negocio
    } else if (name === 'unidadProd') {
      newFilters.codCentroCosto = ''; // Resetear centro de costo si cambia la unidad productiva
    }

    // Cascada opcional para evitar ambigüedad entre búsquedas por nombre y por rut:
    if (name === 'rut') newFilters.nombre = '';
    if (name === 'nombre') newFilters.rut = '';

    return newFilters;
  });
};


const handleApplyFilters = () => {
    // Construir los parámetros de la URL a partir de los filtros actuales
    const queryParams = new URLSearchParams();
    Object.keys(filters).forEach(key => {
      if (filters[key]) {
        queryParams.append(key, filters[key]);
      }
    });
    // Actualizar la URL sin recargar la página
    navigate(`?${queryParams.toString()}`);
    loadPuntualidadData();
  };

 

  // Función para manejar click en KPI
  const handleKpiClick = (kpiType, title, currentValue) => {
    if (kpiType === 'totalTrabajadores') {
      // Para el KPI de Total Trabajadores, abrir la lista de trabajadores
      // PASAR TODOS LOS FILTROS DE ORGANIZACIÓN
      const appliedFilters = {
        // Fechas
        fechaInicio: filters.fechaInicio,
        fechaFin: filters.fechaFin,
        // Filtros de organización
        negocio: filters.negocio,
        unidadProd: filters.unidadProd,
        codCentroCosto: filters.codCentroCosto,
        centroCosto: filters.codCentroCosto, // Para compatibilidad
        turno: filters.turno || 'todos'
      };


      setWorkersListModal({
        isOpen: true,
        appliedFilters: appliedFilters,
        historialDetalladoData: data,
        contexto: 'tarde' // Especificar contexto para este KPI
      });
    } else if (kpiType === 'porcentajePuntualidad') {
      // Abrir modal detallado de porcentaje de puntualidad
      setPorcentajePuntualidadModal({ isOpen: true });
    } else if (kpiType === 'llegadasTardias') {
      // Abrir modal detallado de llegadas tardías
      setLlegadasTardiasModal({ isOpen: true });
    } else if (kpiType === 'promedioAtraso') {
      // Abrir modal detallado de promedio de atraso
      setPromedioAtrasoModal({ isOpen: true });
    }  else if (kpiType === 'marcasAlteradas') {
  setMarcasAlteradasModal({ isOpen: true, payload: currentValue });
} else {
      // Para otros KPIs, abrir el modal normal
      setKpiModal({
        isOpen: true,
        kpiType,
        title,
        currentValue: currentValue || 0
      });
    } 
  };
const [marcasAlteradasModal, setMarcasAlteradasModal] = useState({ isOpen: false, payload: null });
  // Función para cerrar modal de KPI
  const handleCloseKpiModal = () => {
    setKpiModal({ isOpen: false, kpiType: '', title: '', currentValue: 0 });
  };

  // Funciones para cerrar los nuevos modales de KPIs
  const handleClosePorcentajePuntualidadModal = () => {
    setPorcentajePuntualidadModal({ isOpen: false });
  };

  const handleCloseLlegadasTardiasModal = () => {
    setLlegadasTardiasModal({ isOpen: false });
  };

  const handleClosePromedioAtrasoModal = () => {
    setPromedioAtrasoModal({ isOpen: false });
  };

  // Función para manejar click en trabajador del gráfico
  const handleWorkerClick = async (workerData, filterType = 'temprano', fromHistorialDetallado = false) => {
    // Verificar si ya tenemos información en cache
    const cacheKey = workerData.nombre;
    const cachedInfo = workerInfoCache[cacheKey];

    // Abrir modal inmediatamente con información básica
    setWorkerHistoryModal({
      isOpen: true,
      workerData: workerData,
      workerName: workerData.nombre,
      filterType: filterType,
      appliedFilters: cachedInfo || { loading: true },
      showBackButton: fromHistorialDetallado,
      returnToHistorialDetallado: fromHistorialDetallado
    });

    // Si no tenemos cache, cargar información completa
    if (!cachedInfo) {
      try {
        // Obtener datos completos del trabajador
        const workerResponse = await fetch(`${API_BASE_URL}/api/analisis-puntualidad?${new URLSearchParams({
          ...filters,
          nombre: workerData.nombre
        })}`);

        let workerInfo = {};

        if (workerResponse.ok) {
          const workerFullData = await workerResponse.json();

          if (workerFullData.datos && workerFullData.datos.length > 0) {
            const firstRecord = workerFullData.datos;

            workerInfo = {
              negocio: 'No especificado',
              unidad: 'No especificado',
              tipoCeco: 'No especificado',
              centroCosto: firstRecord.centro_costo || firstRecord.DESC_CENTRO_COSTO || 'No especificado',
              area: firstRecord.area || firstRecord.AREA || 'No especificado',
              gerencia: firstRecord.gerencia || firstRecord.GERENCIA || 'No especificado',
              jerarquia: firstRecord.jerarquia || firstRecord.JERARQUIA || 'No especificado'
            };

            // Obtener información del centro de costo desde precargadasFilterOptions
            const codCentroCosto = firstRecord.cod_centro_costo || firstRecord.COD_CENTRO_COSTO;
            const fullMap = precargadasFilterOptions?.fullMap || {};
            if (codCentroCosto && fullMap[codCentroCosto]) {
              const centroData = fullMap[codCentroCosto];
              workerInfo.negocio = centroData['Nivel 1'] || 'No especificado';
              workerInfo.unidad = centroData.Unidad || 'No especificado';
              workerInfo.tipoCeco = centroData.TipoCeco || 'No especificado';
            }

            // Si no tenemos área, gerencia o jerarquía, intentar obtenerlos de otros campos
            if (workerInfo.area === 'No especificado') {
              workerInfo.area = firstRecord.DESC_AREA || firstRecord.NOMBRE_AREA || 'No especificado';
            }
            if (workerInfo.gerencia === 'No especificado') {
              workerInfo.gerencia = firstRecord.DESC_GERENCIA || firstRecord.NOMBRE_GERENCIA || 'No especificado';
            }
            if (workerInfo.jerarquia === 'No especificado') {
              workerInfo.jerarquia = firstRecord.DESC_JERARQUIA || firstRecord.NOMBRE_JERARQUIA || 'No especificado';
            }
          }
        }

        // Usar información básica si no se pudo obtener completa
        if (!workerInfo.centroCosto) {
          workerInfo = {
            centroCosto: workerData.centro_costo || 'No especificado',
            area: 'No especificado',
            gerencia: 'No especificado', 
            jerarquia: 'No especificado'
          };
        }

        // Guardar en cache
        setWorkerInfoCache(prev => ({
          ...prev,
          [cacheKey]: workerInfo
        }));

        // Actualizar el modal con la información completa
        setWorkerHistoryModal(prev => ({
          ...prev,
          appliedFilters: workerInfo
        }));

      } catch (error) {
        console.error('❌ Error al obtener información del trabajador:', error);
        
        // Fallback con información básica
        const basicInfo = {
          centroCosto: workerData.centro_costo || 'No especificado'
        };

        setWorkerInfoCache(prev => ({
          ...prev,
          [cacheKey]: basicInfo
        }));

        setWorkerHistoryModal(prev => ({
          ...prev,
          appliedFilters: basicInfo
        }));
      }
    }
  };

  // Función para cerrar modal de historial del trabajador
  const handleCloseWorkerHistoryModal = () => {
    const cameFromHistorialDetallado = workerHistoryModal.returnToHistorialDetallado;

    setWorkerHistoryModal({
      isOpen: false,
      workerData: null,
      workerName: '',
      filterType: 'temprano',
      appliedFilters: {},
      showBackButton: false,
      returnToHistorialDetallado: false // Resetear
    });

    if (cameFromHistorialDetallado) {
      setShowHistorialModal(true); // Reabrir el modal de historial detallado
    }
  };

  // Función para cerrar modal de lista de trabajadores
  const handleCloseWorkersListModal = () => {
    setWorkersListModal({
      isOpen: false,
      appliedFilters: {},
      contexto: 'tarde' // Resetear a valor por defecto
    });
  };

  // Función para manejar cambios de filtros desde el modal
  const handleFiltersChangeFromModal = (newFilters) => {
    // Actualizar los filtros principales
    setFilters(prev => ({
      ...prev,
      turno: newFilters.turno || 'todos'
    }));

    // Recargar datos con los nuevos filtros
    };

  // Función para manejar clic en gráfico de torta
  const handlePieChartClick = (data) => {
    if (!data || !data.name) {
      return;
    }

    // Abrir modal de análisis de comportamiento
    setBehaviorAnalysisModal({
      isOpen: true,
      category: data.name,
      appliedFilters: {
        ...filters
      }
    });
  };

  // Función para manejar click desde BehaviorAnalysisModal
  const handleWorkerClickFromBehavior = (worker) => {
    // Mantener el estado del modal de comportamiento para volver después
    const currentBehaviorState = { ...behaviorAnalysisModal };
    
    // Cerrar modal de análisis temporalmente
    setBehaviorAnalysisModal({
      isOpen: false,
      category: '',
      appliedFilters: {}
    });
    
    // Abrir modal de trabajador individual
    openWorkerModal(worker.nombre, worker.rut);
    
    // Guardar el estado para poder volver
    setWorkerHistoryModal(prev => ({
      ...prev,
      returnToBehaviorAnalysis: currentBehaviorState
    }));
  };

  // Función para cerrar modal de análisis de comportamiento
  const handleCloseBehaviorAnalysisModal = () => {
    setBehaviorAnalysisModal({
      isOpen: false,
      category: '',
      appliedFilters: {}
    });
  };

  // Función para manejar click en trabajador desde la lista
  const handleWorkerClickFromList = async (workerData, filterType = 'temprano') => {
    // Verificar si ya tenemos información en cache
    const cacheKey = workerData.nombre;
    const cachedInfo = workerInfoCache[cacheKey];

    if (cachedInfo) {

      // Abrir modal inmediatamente con información del cache
      setWorkerHistoryModal({
        isOpen: true,
        workerData: workerData,
        workerName: workerData.nombre,
        filterType: filterType,
        appliedFilters: cachedInfo,
        showBackButton: true
      });
      return Promise.resolve();
    }

    // Abrir el modal inmediatamente con información básica y loading state
    setWorkerHistoryModal({
      isOpen: true,
      workerData: workerData,
      workerName: workerData.nombre,
      filterType: filterType,
      appliedFilters: { loading: true }, // Indicador de loading
      showBackButton: true
    });

    try {
      // Obtener información completa del trabajador desde el backend usando el período consultado
      const params = new URLSearchParams({
        fechaInicio: filters.fechaInicio,
        fechaFin: filters.fechaFin,
        nombre: workerData.nombre,
        // Incluir filtros organizacionales si están aplicados
        ...(filters.negocio && { negocio: filters.negocio }),
        ...(filters.unidadProd && { unidadProd: filters.unidadProd }),
        ...(filters.codCentroCosto && { codCentroCosto: filters.codCentroCosto }),
        ...(filters.turno && { turno: filters.turno })
      });

      const response = await fetch(`${API_BASE_URL}/api/analisis-puntualidad?${params}`);

      if (!response.ok) throw new Error('Error al obtener información del trabajador');

      const workerFullData = await response.json();
      // Extraer información del trabajador desde los datos
      let workerInfo = {};

      // Intentar obtener información de diferentes fuentes
      if (workerFullData.datos && workerFullData.datos.length > 0) {
        const firstRecord = workerFullData.datos;

        // Usar información básica disponible directamente de los datos
        workerInfo = {
          negocio: 'No especificado', // Se obtendrá del centro de costo
          unidad: 'No especificado', // Se obtendrá del centro de costo
          tipoCeco: 'No especificado', // Se obtendrá del centro de costo
          centroCosto: firstRecord.centro_costo || firstRecord.DESC_CENTRO_COSTO || 'No especificado',
          area: firstRecord.area || firstRecord.AREA || 'No especificado',
          gerencia: firstRecord.gerencia || firstRecord.GERENCIA || 'No especificado',
          jerarquia: firstRecord.jerarquia || firstRecord.JERARQUIA || 'No especificado'
        };

        // Obtener información del centro de costo directamente del JSON importado
        const codCentroCosto = firstRecord.cod_centro_costo || firstRecord.COD_CENTRO_COSTO;
        if (codCentroCosto && centroCostosData[codCentroCosto]) {
          const centroData = centroCostosData[codCentroCosto];
          workerInfo.negocio = centroData['Nivel 1'] || 'No especificado';
          workerInfo.unidad = centroData.Unidad || 'No especificado';
          workerInfo.tipoCeco = centroData.TipoCeco || 'No especificado';
        }
      } else {
        // Fallback: usar información básica disponible
        workerInfo = {
          negocio: 'No especificado',
          unidad: 'No especificado',
          tipoCeco: 'No especificado',
          centroCosto: workerData.centro_costo || 'No especificado',
          area: 'No especificado',
          gerencia: 'No especificado',
          jerarquia: 'No especificado'
        };
      }

      // Guardar en cache
      setWorkerInfoCache(prev => ({
        ...prev,
        [cacheKey]: workerInfo
      }));

      // Actualizar el modal con la información completa
      setWorkerHistoryModal(prev => ({
        ...prev,
        appliedFilters: workerInfo
      }));

    } catch (error) {
      console.error('❌ Error al obtener información del trabajador:', error);

      // Fallback: usar información básica disponible
      const basicInfo = {
        centroCosto: workerData.centro_costo || 'No especificado'
      };

      // Guardar información básica en cache
      setWorkerInfoCache(prev => ({
        ...prev,
        [cacheKey]: basicInfo
      }));

      // Actualizar el modal con información básica
      setWorkerHistoryModal(prev => ({
        ...prev,
        appliedFilters: basicInfo
      }));
    }

    // Retornar éxito para que el modal de lista sepa que puede cerrarse
    return Promise.resolve();
  };

  // Función para volver a la lista desde el historial
  const handleBackToList = () => {
    // Cerrar el modal de historial
    setWorkerHistoryModal({
      isOpen: false,
      workerData: null,
      workerName: '',
      filterType: 'temprano',
      appliedFilters: {},
      showBackButton: false,
      returnToHistorialDetallado: false // Resetear
    });

    // Reabrir la lista de trabajadores con los mismos filtros
    // PASAR TODOS LOS FILTROS DE ORGANIZACIÓN
    const appliedFilters = {
      // Fechas
      fechaInicio: filters.fechaInicio,
      fechaFin: filters.fechaFin,
      // Filtros de organización
      negocio: filters.negocio,
      unidadProd: filters.unidadProd,
      tipoCeco: filters.tipoCeco,
      codCentroCosto: filters.codCentroCosto,
      centroCosto: filters.codCentroCosto, // Para compatibilidad
      turno: filters.turno || 'todos'
    };

    setWorkersListModal({
      isOpen: true,
      appliedFilters: appliedFilters,
      historialDetalladoData: data, // Pasar el objeto 'data' completo
      contexto: workersListModal.contexto // Mantener el contexto al volver
    });
  };


  // Constantes para colores de gráficos - Mejor contraste visual
  const COLORS_PIE = ['#009845', '#3b82f6', '#ef4444']; // Verde, Azul, Rojo para mejor distinción


  return (
    <div id="main-puntualidad-container" className="p-6 sm:p-8 bg-rosen-gray-50 min-h-screen">

        {error && (
          <div className="mb-6 bg-red-50 border border-red-200 rounded-md p-4">
            <div className="flex">
              <div className="ml-3">
                <h3 className="text-sm font-medium text-red-800">Error al cargar datos</h3>
                <div className="mt-2 text-sm text-red-700">
                  <p>{error}</p>
                </div>
              </div>
            </div>
          </div>
        )}



<div className="relative mb-6 flex justify-between items-center">
  <button
    onClick={() => setShowFilters(!showFilters)}
    className="bg-rosen-blue hover:bg-rosen-blue-dark text-white font-bold py-2 px-4 rounded-lg shadow-md transition duration-300 ease-in-out flex items-center gap-2"
  >
    <FiFilter /> Mostrar/Cerrar Filtros
  </button>

  <PdfGenerator
      data={data}
      chartData={chartData}
      reportDetails={data ? {
        fechaConsultada: `${filters.fechaInicio} a ${filters.fechaFin}`,
        centroCosto: filters.codCentroCosto || 'Todos',
        negocio: filters.negocio || 'Todos',
        unidadProd: filters.unidadProd || 'Todos',
        periodoTexto: getHistorialPeriodInfo().descripcion,
        // Usar directamente los KPIs calculados para consistencia
        totalTrabajadores: data.kpis.totalTrabajadores,
        totalRegistros: data.kpis.totalRegistros,
        registrosConHorarios: data.kpis.registrosConHorarios,
        porcentajePuntualidadGeneral: data.kpis.porcentajePuntualidadGeneral,
        promedioMinutosAtraso: data.kpis.promedioMinutosAtraso,
        totalLlegadasTardias: data.kpis.totalLlegadasTardias,
        puntualidadRegistros: {
          temprano: data.pieChartData.find(p => p.name === 'Tempranos')?.percentage || 0,
          puntual: data.pieChartData.find(p => p.name === 'Puntuales')?.percentage || 0,
          tarde: data.pieChartData.find(p => p.name === 'Tardíos')?.percentage || 0,
        },
        puntualidadTrabajadores: {
          frecuentementeTempranos: data.pieChartData.find(p => p.name === 'Frecuentemente Tempranos')?.value || 0,
          frecuentementePuntuales: data.pieChartData.find(p => p.name === 'Frecuentemente Puntuales')?.value || 0,
          frecuentementeTardios: data.pieChartData.find(p => p.name === 'Frecuentemente Tardíos')?.value || 0,
          sinDatos: data.pieChartData.find(p => p.name === 'Sin Datos Suficientes')?.value || 0,
        },
        frequentlyLateWorkers: llegadasTardiasData.map(worker => {
          const workerRecords = data.rawData.filter(r => r.rut === worker.rut);
          const recordsNoLibres = workerRecords.filter(r => !esDiaLibre(r.horario_progr_entrada));
          
          const tardiosRecords = recordsNoLibres.filter(r => r.minutos_tarde_entrada > 0);
          const totalMinutosAtraso = tardiosRecords.reduce((sum, r) => sum + r.minutos_tarde_entrada, 0);
          const promedioMinutosAtraso = tardiosRecords.length > 0 ? totalMinutosAtraso / tardiosRecords.length : 0;

          const puntuales = recordsNoLibres.filter(r => !r.llego_temprano_entrada && r.minutos_tarde_entrada === 0).length;
          const tempranas = recordsNoLibres.filter(r => r.llego_temprano_entrada).length;
          const totalRegistros = recordsNoLibres.length;
          
          return {
            ...worker,
            tardias: tardiosRecords.length,
            puntuales,
            tempranas,
            totalRegistros,
            promedioMinutosAtraso, // Añadir esta línea
          };
        })
      } : {}}
      className="bg-green-600 hover:bg-green-700 text-white font-bold py-2 px-4 rounded-lg shadow-md transition duration-300 ease-in-out flex items-center gap-2"
    />
</div>
{/* Contenedor de filtros con transición */}
<div
  className={`transition-all duration-300 ease-in-out overflow-hidden ${
    showFilters ? 'max-h-[1000px] opacity-100' : 'max-h-0 opacity-0'
  }`}
>
  <div className="bg-white p-6 rounded-xl shadow-lg mb-6 border border-gray-200/80">
    <h3 className="text-lg font-semibold text-gray-800 mb-4 border-b pb-2">Filtros de Búsqueda</h3>
    
    <OrganizationFiltersPanel
      filters={filters}
      setFilters={setFilters}
      allFilterOptions={precargadasFilterOptions?.fullMap || {}} // Pasar el fullMap
      nameSearch={{
        nameInputRef,
        nameSuggestions,
        showNameSuggestions,
        dropdownPosition,
        setShowNameSuggestions,
        setDropdownPosition,
        handleAdvancedNameSearch,
        selectNameSuggestion,
        clearNameSearch,
        highlightMatch
      }}
      handleApplyFilters={handleApplyFilters} // Pasar la función para aplicar filtros
    />
    
    {/* El botón "Aplicar Filtros" ahora está dentro de OrganizationFiltersPanel */}
  </div>
</div>


        <div className="grid grid-cols-1 lg:grid-cols-4 gap-6 items-start">
          {/* Área principal de contenido */}
          <div className="lg:col-span-4">
            {/* Contenido principal del Dashboard */}
            {isLoading && (
              <div className="space-y-6">
                {/* Skeleton para KPIs */}
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                  <LoadingSkeleton type="card" height="h-24" count={4} />
                </div>

                {/* Skeleton para gráfico de torta */}
                <LoadingSkeleton type="pie" height="h-80" />

                {/* Skeleton para gráficos de barras */}
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  <LoadingSkeleton type="chart" height="h-96" count={2} />
                </div>

                {/* Mensaje de carga */}
                <div className="text-center py-4">
                  <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-rosen-blue mx-auto mb-2"></div>
                  <span className="text-rosen-gray text-sm">Realizando análisis de puntualidad...</span>
                  {chartData.shouldSample && (
                    <p className="text-xs text-rosen-gray-500 mt-1">
                      Procesando muestra de datos para mejor rendimiento...
                    </p>
                  )}
                </div>
              </div>
            )}
            {error && <div className="p-10 text-center bg-red-50 border border-red-200 rounded-lg text-red-600">{error}</div>}

            {!isLoading && !error && data && (
              <div id="pdf-content" className="space-y-8">
                {/* KPIs */}
               <div id="kpi-resumen">
  <KpiResumenContainer
    data={data}
    configTardios={configTardios}
    onKpiClick={handleKpiClick}
  />
</div>

               

                {/* Gráficos Principales - Vista Condicional */}
                {isEmployeeSelected() && chartData.employeeSpecificData ? (
                  /* Vista Específica del Empleado */
                  <div className="space-y-6">
                    {/* Información del Empleado */}
                    <div className="card-rosen p-6">
                      <h3 className="rosen-title-4 rosen-medium text-rosen-gray mb-4 flex items-center gap-2">
                        <FiBarChart2 /> Análisis de Puntualidad - {chartData.employeeSpecificData.empleadoInfo.nombre}
                      </h3>
                      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
                        <div className="bg-green-50 p-4 rounded-lg border border-green-200">
                          <div className="text-sm text-green-600 font-medium">Llegadas Tempranas</div>
                          <div className="text-2xl font-bold text-green-700">
                            {chartData.employeeSpecificData.stats.llegadasTempranas}
                          </div>
                          <div className="text-xs text-green-600">
                            {chartData.employeeSpecificData.stats.porcentajeTempranas}% del total
                          </div>
                        </div>
                        <div className="bg-blue-50 p-4 rounded-lg border border-blue-200">
                          <div className="text-sm text-blue-600 font-medium">Llegadas Puntuales</div>
                          <div className="text-2xl font-bold text-blue-700">
                            {chartData.employeeSpecificData.stats.llegadasPuntuales}
                          </div>
                          <div className="text-xs text-blue-600">
                            {chartData.employeeSpecificData.stats.porcentajePuntuales}% del total
                          </div>
                        </div>
                        <div className="bg-red-50 p-4 rounded-lg border border-red-200">
                          <div className="text-sm text-red-600 font-medium">Llegadas Tardías</div>
                          <div className="text-2xl font-bold text-red-700">
                            {chartData.employeeSpecificData.stats.llegadasTardias}
                          </div>
                          <div className="text-xs text-red-600">
                            {chartData.employeeSpecificData.stats.porcentajeTardias}% del total
                          </div>
                        </div>
                        <div className="bg-purple-50 p-4 rounded-lg border border-purple-200">
                          <div className="text-sm text-purple-600 font-medium">Puntualidad General</div>
                          <div className="text-2xl font-bold text-purple-700">
                            {chartData.employeeSpecificData.stats.porcentajePuntualidadGeneral}%
                          </div>
                          <div className="text-xs text-purple-600">
                            Tempranas + Puntuales
                          </div>
                        </div>
                      </div>

                      {/* Información adicional del empleado */}
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
                        <div>
                          <span className="font-medium text-rosen-gray-700">RUT:</span>
                          <span className="ml-2 text-rosen-gray-600">{chartData.employeeSpecificData.empleadoInfo.rut}</span>
                        </div>
                        <div>
                          <span className="font-medium text-rosen-gray-700">Centro de Costo:</span>
                          <span className="ml-2 text-rosen-gray-600">{chartData.employeeSpecificData.empleadoInfo.centro_costo}</span>
                        </div>
                        <div>
                          <span className="font-medium text-rosen-gray-700">Total Registros:</span>
                          <span className="ml-2 text-rosen-gray-600">{chartData.employeeSpecificData.stats.totalRegistros}</span>
                        </div>
                      </div>
                    </div>

                    {/* Gráficos específicos del empleado */}
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                      {/* Gráfico de tendencias por día de la semana */}
                      <div className="card-rosen p-6">
                        <h3 className="rosen-title-5 rosen-medium flex items-center gap-2 text-rosen-gray mb-4">
                          <FiBarChart2 /> Puntualidad por Día de la Semana
                        </h3>
                        <div className="h-80">
                          <ResponsiveContainer width="100%" height="100%">
                            <BarChart
                              data={chartData.employeeSpecificData.tendenciasPorDia}
                              margin={{ top: 20, right: 30, left: 20, bottom: 5 }}
                            >
                              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                              <XAxis dataKey="dia" stroke="#64748b" fontSize={12} />
                              <YAxis stroke="#64748b" />
                              <Tooltip
                                contentStyle={{
                                  backgroundColor: '#f8fafc',
                                  border: '1px solid #e2e8f0',
                                  borderRadius: '8px',
                                  boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1)'
                                }}
                              />
                              <Legend />
                              <Bar dataKey="tempranas" fill="#10b981" name="Tempranas" stackId="puntualidad" isAnimationActive={false} />
                              <Bar dataKey="puntuales" fill="#3b82f6" name="Puntuales" stackId="puntualidad" isAnimationActive={false} />
                              <Bar dataKey="tardias" fill="#ef4444" name="Tardías" stackId="puntualidad" />
                            </BarChart>
                          </ResponsiveContainer>
                        </div>
                      </div>

                      {/* Análisis de atrasos */}
                      <div className="card-rosen p-6">
                        <h3 className="rosen-title-5 rosen-medium flex items-center gap-2 text-rosen-gray mb-4">
                          <FiClock /> Análisis de Atrasos
                        </h3>
                        <div className="space-y-4">
                          <div className="grid grid-cols-2 gap-4">
                            <div className="bg-orange-50 p-4 rounded-lg border border-orange-200">
                              <div className="text-sm text-orange-600 font-medium">Promedio de Atraso</div>
                              <div className="text-2xl font-bold text-orange-700">
                                {chartData.employeeSpecificData.promedioAtraso} min
                              </div>
                              <div className="text-xs text-orange-600">
                                Promedio de minutos de atraso
                              </div>
                            </div>
                            <div className="bg-red-50 p-4 rounded-lg border border-red-200">
                              <div className="text-sm text-red-600 font-medium">Peor Atraso</div>
                              <div className="text-2xl font-bold text-red-700">
                                {chartData.employeeSpecificData.peorAtraso} min
                              </div>
                              <div className="text-xs text-red-600">
                                Mayor atraso registrado
                              </div>
                            </div>
                          </div>
                          {chartData.employeeSpecificData.registrosTardios.length > 0 && (
                            <div>
                              <h4 className="font-semibold text-rosen-gray-700 mb-2">Últimos Atrasos:</h4>
                              <ul className="list-disc list-inside text-sm text-rosen-gray-600">
                                {chartData.employeeSpecificData.registrosTardios.map((registro, index) => (
                                  <li key={index}>
                                    {registro.fecha}: {registro.minutos_tarde_entrada} min tarde
                                  </li>
                                ))}
                              </ul>
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                ) : (
                  /* Vista General */
                  <div className="space-y-6">
                    {/* Contenedor para Gráfico de Torta y Top Tempranos */}
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                      {/* Gráfico de Torta de Puntualidad */}
                      <div className="card-rosen p-6">
                        <div className="flex items-center mb-4">
                          <h3 className="rosen-title-4 rosen-medium text-rosen-gray flex items-center gap-2">
                            <FiPieChart /> Distribución de Puntualidad por Registros
                          </h3>
                          <div className="relative group ml-2">
                            <FiHelpCircle className="text-gray-400 cursor-pointer" />
                            <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 w-72 bg-gray-800 text-white text-xs rounded-lg py-2 px-3 opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none z-10">
                              Este gráfico muestra cómo se distribuyen los registros de entrada de los trabajadores en tres categorías, basado en su hora de llegada comparada con la hora programada.
                              <ul className="list-disc list-inside mt-2">
                                <li><b>Tempranos:</b> Llegan antes de la hora.</li>
                                <li><b>Puntuales:</b> Llegan a la hora exacta.</li>
                                <li><b>Tardíos:</b> Llegan después de la hora.</li>
                              </ul>
                              <div className="absolute top-full left-1/2 -translate-x-1/2 w-0 h-0 border-x-4 border-x-transparent border-t-4 border-t-gray-800"></div>
                            </div>
                          </div>
                        </div>
                        <Suspense fallback={<ChartPlaceholder title="Cargando Distribución de Puntualidad..." />}>
                          <DistribucionPie
                            data={data.pieChartData}
                            colors={COLORS_PIE}
                            onSegmentClick={handlePieChartClick}
                          />
                        </Suspense>
                      </div>

                      {/* Gráfico de Top Llegadas Tempranas */}
                      <Suspense fallback={<ChartPlaceholder title="Cargando Top Llegadas Tempranas..." />}>
                        <TopPuntualesView
                          data={llegadasTempranasData}
                          onBarClick={handleWorkerClick}
                        />
                      </Suspense>
                    </div>

                    {/* Gráficos de Barras */}
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                      <div className="card-rosen p-6">
                        <div className="flex items-center mb-4">
                          <h3 className="rosen-title-5 rosen-medium flex items-center gap-2 text-rosen-gray">
                            <FiBarChart2 /> Top 20 Trabajadores con Más Atrasos
                          </h3>
                          <div className="relative group ml-2">
                            <FiHelpCircle className="text-gray-400 cursor-pointer" />
                            <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 w-72 bg-gray-800 text-white text-xs rounded-lg py-2 px-3 opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none z-10">
                              Clasifica a los 20 trabajadores con la mayor cantidad de llegadas tardías registradas en el período seleccionado. Permite identificar a los individuos con mayor frecuencia de atrasos.
                              <div className="absolute top-full left-1/2 -translate-x-1/2 w-0 h-0 border-x-4 border-x-transparent border-t-4 border-t-gray-800"></div>
                            </div>
                          </div>
                        </div>
                        <Suspense fallback={<ChartPlaceholder title="Cargando Top Atrasos..." />}>
                          <TopAtrasosView
                            data={llegadasTardiasData}
                            onWorkerClick={handleWorkerClick}
                          />
                        </Suspense>
                      </div>
                      <div className="card-rosen p-6">
                        <div className="flex items-center mb-3">
                          <h3 className="text-lg font-semibold flex items-center gap-1 text-gray-700">
                            <FiBarChart2 />Trabajadores con Más Llegadas Tempranas
                          </h3>
                          <div className="relative group ml-2">
                            <FiHelpCircle className="text-gray-400 cursor-pointer" />
                            <div className="absolute bottom-full right-0 mb-2 w-72 bg-gray-800 text-white text-xs rounded-lg py-2 px-3 opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none z-10">
                              Identifica a los trabajadores que registran la mayor cantidad de llegadas antes de su hora de entrada programada.
                              <div className="absolute top-full right-4 w-0 h-0 border-x-4 border-x-transparent border-t-4 border-t-gray-800"></div>
                            </div>
                          </div>
                        </div>
                        <Suspense fallback={<ChartPlaceholder title="Cargando Top Tempranas..." />}>
                          <TopTempranasVecesView
                            data={conteoTempranasVecesData}
                            onWorkerClick={handleWorkerClick}
                          />
                        </Suspense>
                      </div>
                    </div>

                    {/* Nuevos gráficos de barras por tiempo de atraso */}
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                      <div className="card-rosen p-6">
                        <div className="flex items-center mb-4">
                          <h3 className="rosen-title-5 rosen-medium flex items-center gap-2 text-rosen-gray">
                            <FiClock />Trabajadores con Mayor Tiempo de Atraso
                          </h3>
                          <div className="relative group ml-2">
                            <FiHelpCircle className="text-gray-400 cursor-pointer" />
                            <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 w-72 bg-gray-800 text-white text-xs rounded-lg py-2 px-3 opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none z-10">
                              Muestra un ranking de los trabajadores que acumulan la mayor cantidad de minutos de atraso en total, destacando el impacto en tiempo perdido.
                              <div className="absolute top-full left-1/2 -translate-x-1/2 w-0 h-0 border-x-4 border-x-transparent border-t-4 border-t-gray-800"></div>
                            </div>
                          </div>
                        </div>
                        <Suspense fallback={<ChartPlaceholder title="Cargando Top Atrasos por Tiempo..." />}>
                          <TopAtrasosTiempoView
                            data={totalAtrasoMinutosData}
                            onWorkerClick={handleWorkerClick}
                          />
                        </Suspense>
                      </div>
                      <div className="card-rosen p-6">
                        <div className="flex items-center mb-10">
                          <h3 className="rosen-title-5 rosen-medium flex items-center gap-2 text-rosen-gray">
                            <FiCalendar /> Distribución Semanal de Atrasos
                          </h3>
                          <div className="relative group ml-2">
                            <FiHelpCircle className="text-gray-400 cursor-pointer" />
                            <div className="absolute bottom-full right-0 mb-2 w-72 bg-gray-800 text-white text-xs rounded-lg py-2 px-3 opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none z-10">
                              Analiza la concentración de atrasos a lo largo de los días de la semana, ayudando a identificar patrones y días críticos con mayor incidencia de impuntualidad.
                              <div className="absolute top-full right-4 w-0 h-0 border-x-4 border-x-transparent border-t-4 border-t-gray-800"></div>
                            </div>
                          </div>
                        </div>
                        <Suspense fallback={<ChartPlaceholder title="Cargando Distribución Semanal..." />}>
                          <DistribucionSemanalAtrasosChart
                            rawData={data.rawData}
                            isLoading={isLoading}
                          />
                        </Suspense>
                      </div>
                    </div>

                    {/* Heatmap de Llegadas */}
                    <div className="card-rosen p-6">
                      <div className="flex items-center mb-4">
                        <h3 className="rosen-title-4 rosen-medium text-rosen-gray flex items-center gap-2">
                          <FiCalendar /> Heatmap de Llegadas (Entrada)
                        </h3>
                        <div className="relative group ml-2">
                          <FiHelpCircle className="text-gray-400 cursor-pointer" />
                          <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 w-72 bg-gray-800 text-white text-xs rounded-lg py-2 px-3 opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none z-10">
                            Visualiza la puntualidad de las llegadas a lo largo del tiempo. Cada cuadro representa un día, y su color indica si la mayoría de las llegadas fueron tempranas (verde), puntuales (azul) o tardías (rojo), permitiendo detectar tendencias diarias.
                            <div className="absolute top-full left-1/2 -translate-x-1/2 w-0 h-0 border-x-4 border-x-transparent border-t-4 border-t-gray-800"></div>
                          </div>
                        </div>
                      </div>
                      <Suspense fallback={<ChartPlaceholder title="Cargando Heatmap de Llegadas..." />}>
                        <HeatmapLlegadas
                          data={data.rawData}
                          fechaInicio={filters.fechaInicio}
                          fechaFin={filters.fechaFin}
                        />
                      </Suspense>
                    </div>

                    {/* Gráficos de Negocio, Unidad Productiva y Centro de Costo */}
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                      <div className="card-rosen p-6">
                        <div className="flex items-center mb-4">
                          <h3 className="rosen-title-5 rosen-medium flex items-center gap-2 text-rosen-gray">
                            <FiPieChart /> Porcentaje de Puntualidad por Negocio
                          </h3>
                          <div className="relative group ml-2">
                            <FiHelpCircle className="text-gray-400 cursor-pointer" />
                            <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 w-72 bg-gray-800 text-white text-xs rounded-lg py-2 px-3 opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none z-10">
                              Compara el porcentaje de puntualidad (llegadas tempranas + a tiempo) entre las distintas áreas de negocio, permitiendo una visión comparativa del rendimiento.
                              <div className="absolute top-full left-1/2 -translate-x-1/2 w-0 h-0 border-x-4 border-x-transparent border-t-4 border-t-gray-800"></div>
                            </div>
                          </div>
                        </div>
                        <Suspense fallback={<ChartPlaceholder title="Cargando Puntualidad por Negocio..." />}>
                          <PorcentajePuntualidadPorNegocioPie
                            data={data.negocioData}
                            onSegmentClick={(segment) => handleKpiClick('negocio', `Puntualidad en ${segment.name}`, segment.value)}
                          />
                        </Suspense>
                      </div>
                      <div className="card-rosen p-6">
                        <div className="flex items-center mb-4">
                          <h3 className="rosen-title-5 rosen-medium flex items-center gap-2 text-rosen-gray">
                            <FiPieChart /> Porcentaje de Atraso por Negocio
                          </h3>
                          <div className="relative group ml-2">
                            <FiHelpCircle className="text-gray-400 cursor-pointer" />
                            <div className="absolute bottom-full right-0 mb-2 w-72 bg-gray-800 text-white text-xs rounded-lg py-2 px-3 opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none z-10">
                              Muestra la proporción de atrasos por cada área de negocio, ayudando a identificar qué áreas contribuyen en mayor medida al total de impuntualidad.
                              <div className="absolute top-full right-4 w-0 h-0 border-x-4 border-x-transparent border-t-4 border-t-gray-800"></div>
                            </div>
                          </div>
                        </div>
                        <Suspense fallback={<ChartPlaceholder title="Cargando Atraso por Negocio..." />}>
                          <PorcentajeAtrasoPorNegocioPie
                            data={data.negocioData}
                            onSegmentClick={(segment) => handleKpiClick('negocio', `Atraso en ${segment.name}`, segment.value)}
                          />
                        </Suspense>
                      </div>
                    </div>

                    {/* Ranking de Atrasos Dinámico */}
                    <div className="card-rosen p-6">
                      <div className="flex items-center mb-4">
                        <h3 className="rosen-title-4 rosen-medium text-rosen-gray flex items-center gap-2">
                          <FiAlertTriangle /> Ranking de Atrasos Dinámico
                        </h3>
                        <div className="relative group ml-2">
                          <FiHelpCircle className="text-gray-400 cursor-pointer" />
                          <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 w-72 bg-gray-800 text-white text-xs rounded-lg py-2 px-3 opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none z-10">
                            Ofrece una vista interactiva para clasificar a los trabajadores según diferentes métricas de atraso, como frecuencia, tiempo total o promedio de minutos tarde.
                            <div className="absolute top-full left-1/2 -translate-x-1/2 w-0 h-0 border-x-4 border-x-transparent border-t-4 border-t-gray-800"></div>
                          </div>
                        </div>
                      </div>
                      <Suspense fallback={<ChartPlaceholder title="Cargando Ranking de Atrasos..." />}>
                        <RankingAtrasosDinamico
                          data={data.rawData}
                          filters={filters}
                          onWorkerClick={handleWorkerClick}
                        />
                      </Suspense>
                    </div>

                    {/* Sección Historial Detallado */}
                    <div className="mt-8 bg-white p-6 rounded-xl shadow-lg border border-gray-200/80 text-center">
                      <h3 className="text-lg font-semibold text-gray-800 mb-2 flex items-center justify-center gap-2">
                        <FiCalendar />
                        Historial Detallado de Puntualidad
                      </h3>
                      <p className="text-gray-600 mb-4 max-w-md mx-auto">
                        Accede al detalle completo de puntualidad con filtros avanzados y vista optimizada.
                      </p>
                      <button
                        onClick={() => setShowHistorialModal(true)}
                        className="bg-blue-600 hover:bg-blue-700 text-white font-bold py-2 px-4 rounded-lg shadow-md transition duration-300 ease-in-out flex items-center gap-2 mx-auto"
                      >
                        <FiCalendar />
                        <span>Ver Historial Detallado</span>
                        {data?.rawData?.length > 0 && (
                          <span className="bg-blue-100 text-blue-800 text-xs font-semibold ml-2 px-2.5 py-0.5 rounded-full">
                            {data.rawData.length} registros
                          </span>
                        )}
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Modales */}
        <Suspense fallback={<div>Cargando modal...</div>}>
          {kpiModal.isOpen && (
            <SimpleKpiModal
              isOpen={kpiModal.isOpen}
              onClose={handleCloseKpiModal}
              title={kpiModal.title}
              kpiType={kpiModal.kpiType}
              currentValue={kpiModal.currentValue}
              data={data}
              filters={filters}
              onWorkerClick={handleWorkerClick}
            />
          )}
          {workerHistoryModal.isOpen && (
            <WorkerHistoryModal
              isOpen={workerHistoryModal.isOpen}
              onClose={handleCloseWorkerHistoryModal}
              workerData={workerHistoryModal.workerData}
              workerName={workerHistoryModal.workerName}
              filterType={workerHistoryModal.filterType}
              appliedFilters={workerHistoryModal.appliedFilters}
              showBackButton={workerHistoryModal.showBackButton}
              onBack={handleBackToList}
              returnToBehaviorAnalysis={workerHistoryModal.returnToBehaviorAnalysis}
            />
          )}
          {workersListModal.isOpen && (
            <WorkersListModal
              isOpen={workersListModal.isOpen}
              onClose={handleCloseWorkersListModal}
              appliedFilters={workersListModal.appliedFilters}
              historialDetalladoData={workersListModal.historialDetalladoData} // Pasar la prop correcta
              onWorkerClick={handleWorkerClickFromList}
              contexto={workersListModal.contexto}
            />
          )}
          {porcentajePuntualidadModal.isOpen && (
            <PorcentajePuntualidadModal
              isOpen={porcentajePuntualidadModal.isOpen}
              onClose={handleClosePorcentajePuntualidadModal}
              data={data}
              filters={filters}
              onWorkerClick={handleWorkerClick}
            />
          )}
          {llegadasTardiasModal.isOpen && (
            <LlegadasTardiasModal
              isOpen={llegadasTardiasModal.isOpen}
              onClose={handleCloseLlegadasTardiasModal}
              data={data}
              filters={filters}
              onWorkerClick={handleWorkerClick}
            />
          )}
          {promedioAtrasoModal.isOpen && (
            <PromedioAtrasoModal
              isOpen={promedioAtrasoModal.isOpen}
              onClose={handleClosePromedioAtrasoModal}
              data={data}
              filters={filters}
              onWorkerClick={handleWorkerClick}
            />
          )}
          {showHistorialModal && (
            <HistorialDetalladoModal
              isOpen={showHistorialModal}
              onClose={() => setShowHistorialModal(false)}
              data={data}
              onOpenWorkerModal={(workerName, workerRut) => openWorkerModal(workerName, workerRut, true)}
            />
          )}
          {behaviorAnalysisModal.isOpen && (
            <BehaviorAnalysisModal
              isOpen={behaviorAnalysisModal.isOpen}
              onClose={handleCloseBehaviorAnalysisModal}
              category={behaviorAnalysisModal.category}
              appliedFilters={behaviorAnalysisModal.appliedFilters}
              preFilteredData={data}
              onWorkerClick={handleWorkerClickFromBehavior}
            />
          )}
          {marcasAlteradasModal.isOpen && (
            <MarcasAlteradasModal
              isOpen={marcasAlteradasModal.isOpen}
              onClose={() => setMarcasAlteradasModal({ isOpen: false, payload: null })}
              data={marcasAlteradasModal.payload}
              filters={filters}
            />
          )}
        </Suspense>
      </div>
    );
};

export default PuntualidadView;
