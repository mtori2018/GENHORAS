import { useState, useEffect, useMemo, useRef } from 'react';
import { useConfig } from '../../../contexts/ConfigContext';
import { esDiaLibre } from './usePuntualidadLogic';
// Constantes fijas
const API_BASE_URL = '';
const FIXED_KEYS = new Set(['negocio', 'unidadProd', 'codCentroCosto']);

export const usePuntualidadLogic = () => {
  // Estados principales
  const [data, setData] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isInitialLoading, setIsInitialLoading] = useState(true);
  const [error, setError] = useState(null);

  // Estados de modales
  const [kpiModal, setKpiModal] = useState({ isOpen: false, kpiType: '', title: '', currentValue: 0 });
  const [workerHistoryModal, setWorkerHistoryModal] = useState({
    isOpen: false,
    workerData: null,
    workerName: '',
    filterType: 'temprano',
    appliedFilters: {},
    showBackButton: false,
    returnToBehaviorAnalysis: null
  });
  const [workersListModal, setWorkersListModal] = useState({ isOpen: false, appliedFilters: {} });
  const [behaviorAnalysisModal, setBehaviorAnalysisModal] = useState({
    isOpen: false,
    category: '',
    appliedFilters: {}
  });
  const [porcentajePuntualidadModal, setPorcentajePuntualidadModal] = useState({ isOpen: false });
  const [llegadasTardiasModal, setLlegadasTardiasModal] = useState({ isOpen: false });
  const [promedioAtrasoModal, setPromedioAtrasoModal] = useState({ isOpen: false });
  const [showHistorialModal, setShowHistorialModal] = useState(false);
  const [showWorkerModal, setShowWorkerModal] = useState(false);
  const [selectedWorker, setSelectedWorker] = useState(null);

  // Estados de filtros
  const [filters, setFilters] = useState(() => {
    const today = new Date();
    const thirtyOneDaysAgo = new Date(today);
    thirtyOneDaysAgo.setDate(today.getDate() - 31);
    return {
      fechaInicio: thirtyOneDaysAgo.toISOString().split('T')[0],
      fechaFin: today.toISOString().split('T')[0],
      negocio: 'ADMINISTRACIÓN',
      unidadProd: 'Planificación',
      codCentroCosto: '20120',
      turno: 'todos',
      rut: '',
      nombre: ''
    };
  });

  const [workerInfoCache, setWorkerInfoCache] = useState({});

  // Estados para anomalías
  const [anomalias, setAnomalias] = useState({
    tempranas: [],
    tardias: [],
    mostrarAlerta: false
  });

  // Contexto y opciones de filtros
  const { configTardios } = useConfig();
  const [filterOptionsData, setFilterOptionsData] = useState({ fullMap: {} });
  const [employeeOptions, setEmployeeOptions] = useState([]);

  // Refs para lazy loading
  const barChartsRef = useRef(null);
  const lineChartsRef = useRef(null);
  const detailChartsRef = useRef(null);
  const [visibleCharts, setVisibleCharts] = useState({
    pieChart: true,
    barCharts: false,
    lineCharts: false,
    detailCharts: false
  });

  // Lógica para determinar si un trabajador es tardío según la configuración
  const esTrabajadorTardio = (diasTarde, totalDiasLaborales) => {
    if (configTardios.tipo === 'umbral_mensual') {
      return diasTarde >= configTardios.umbral_tardios_mes;
    }
    const porcentaje = totalDiasLaborales > 0 ? (diasTarde / totalDiasLaborales) * 100 : 0;
    return porcentaje >= configTardios.porcentaje_minimo;
  };

  // Lógica de análisis de datos para un trabajador específico
  const analyzeWorkerData = (workerData) => {
    if (!workerData || workerData.length === 0) return null;
    const worker = workerData[0];
    const totalDias = workerData.length;
    const diasLaborales = [];
    const diasExtras = [];
    const diasAusentes = [];
    const diasFeriados = [];
    workerData.forEach(day => {
      const esFeriadoPorCampos = day.es_feriado === true || day.es_feriado === 'true' || day.es_feriado === 1 || day.CONT_DIA_FESTIVO === "1" || day.CONT_DIA_FESTIVO === 1 || day.CONT_DIA_FESTIVO_ESPECIAL === "1" || day.CONT_DIA_FESTIVO_ESPECIAL === 1 || day.CONT_DIA_FERIADO_LEGAL === "1" || day.CONT_DIA_FERIADO_LEGAL === 1 || day.CONTADOR_DIA_FERIADO_LEGAL === "1" || day.CONTADOR_DIA_FERIADO_LEGAL === 1 || (day.observaciones && day.observaciones.toLowerCase().includes('feriado')) || (day.tipo_dia && day.tipo_dia.toLowerCase().includes('feriado')) || (day.JUSTIFICACION_TIPO && day.JUSTIFICACION_TIPO.toLowerCase().includes('feriado')) || (day.JUSTIFICACION_NOMBRE && day.JUSTIFICACION_NOMBRE.toLowerCase().includes('feriado')) || (day.CONTADOR_ALGUNA_JUSTIFICACION && day.CONTADOR_ALGUNA_JUSTIFICACION.toLowerCase().includes('feriado')) || (day.CONTADOR_LIBRE_FESTIVO && day.CONTADOR_LIBRE_FESTIVO !== 'SIN LIBRE-FEST.');
      const esFeriadoPorFecha = day.fecha && (day.fecha.includes('16/07/2025') || day.fecha.includes('15/08/2025') || day.fecha.includes('18/09/2025') || day.fecha.includes('19/09/2025') || day.fecha.includes('27/10/2025') || day.fecha.includes('01/11/2025') || day.fecha.includes('08/12/2025') || day.fecha.includes('25/12/2025'));
      const esFeriado = esFeriadoPorCampos || esFeriadoPorFecha;
      if (esFeriado) {
        diasFeriados.push(day);
        return;
      }
      const esLibre = day.horario_progr_entrada === 'LIBRE' || day.horario_progr_entrada === 'libre' || (day.horario_progr_entrada && day.horario_progr_entrada.toLowerCase().includes('libre'));
      const trabajoReal = day.horario_real_entrada && day.horario_real_salida && day.horario_real_entrada !== '' && day.horario_real_salida !== '' && day.horario_real_entrada !== 'N/A' && day.horario_real_salida !== 'N/A';
      const tieneHorarioProgramado = day.horario_progr_entrada && day.horario_progr_salida && day.horario_progr_entrada !== '' && day.horario_progr_salida !== '' && day.horario_progr_entrada !== 'N/A' && day.horario_progr_salida !== 'N/A';
      if (esLibre) {
        if (trabajoReal) {
          diasExtras.push(day);
        }
      } else if (tieneHorarioProgramado) {
        if (trabajoReal) {
          diasLaborales.push(day);
        } else {
          diasAusentes.push(day);
        }
      }
    });

    const diasTempranos = diasLaborales.filter(day => day.llego_temprano_entrada).length;
    const diasPuntuales = diasLaborales.filter(day => !day.llego_temprano_entrada && day.minutos_tarde_entrada === 0 && day.horario_real_entrada).length;
    const diasTarde = diasLaborales.filter(day => day.minutos_tarde_entrada > 0).length;
    const retrasos = diasLaborales.filter(day => day.minutos_tarde_entrada > 0).map(day => day.minutos_tarde_entrada);
    const totalMinutosTarde = retrasos.reduce((sum, min) => sum + min, 0);
    const promedioMinutosTarde = retrasos.length > 0 ? totalMinutosTarde / retrasos.length : 0;
    const peorRetraso = retrasos.length > 0 ? Math.max(...retrasos) : 0;
    const llegadasTempranas = diasLaborales.filter(day => day.llego_temprano_entrada).map(day => Math.abs(day.minutos_tarde_entrada || 0));
    const promedioMinutosTemprano = llegadasTempranas.length > 0 ? llegadasTempranas.reduce((sum, min) => sum + min, 0) / llegadasTempranas.length : 0;
    const convertirDiaCompleto = (abreviacion) => {
      const mapeoAbreviaciones = { 'LU': 'LUNES', 'MA': 'MARTES', 'MI': 'MIÉRCOLES', 'JU': 'JUEVES', 'VI': 'VIERNES', 'SA': 'SÁBADO', 'DO': 'DOMINGO', 'LUNES': 'LUNES', 'MARTES': 'MARTES', 'MIÉRCOLES': 'MIÉRCOLES', 'MIERCOLES': 'MIÉRCOLES', 'JUEVES': 'JUEVES', 'VIERNES': 'VIERNES', 'SÁBADO': 'SÁBADO', 'SABADO': 'SÁBADO', 'DOMINGO': 'DOMINGO' };
      const abrevUpper = (abreviacion || '').toString().toUpperCase().trim();
      return mapeoAbreviaciones[abrevUpper] || abrevUpper;
    };
    const porDiaSemana = {};
    [...diasLaborales, ...diasExtras, ...diasFeriados, ...diasAusentes].forEach(day => {
      const diaCompleto = convertirDiaCompleto(day.dia_semana);
      const esLaboral = diasLaborales.includes(day);
      const esExtra = diasExtras.includes(day);
      const esFeriado = diasFeriados.includes(day);
      const esAusente = diasAusentes.includes(day);
      if (!porDiaSemana[diaCompleto]) {
        porDiaSemana[diaCompleto] = { total: 0, temprano: 0, puntual: 0, tarde: 0, extra: 0, feriado: 0, ausente: 0 };
      }
      porDiaSemana[diaCompleto].total++;
      if (esFeriado) porDiaSemana[diaCompleto].feriado++;
      else if (esAusente) porDiaSemana[diaCompleto].ausente++;
      else if (esExtra) porDiaSemana[diaCompleto].extra++;
      else if (esLaboral) {
        if (day.llego_temprano_entrada) porDiaSemana[diaCompleto].temprano++;
        else if (day.minutos_tarde_entrada > 0) porDiaSemana[diaCompleto].tarde++;
        else if (day.horario_real_entrada) porDiaSemana[diaCompleto].puntual++;
      }
    });
    const diasOrdenados = [...diasLaborales].sort((a, b) => new Date(a.fecha) - new Date(b.fecha));
    const mitad = Math.floor(diasOrdenados.length / 2);
    const primeraMetad = diasOrdenados.slice(0, mitad);
    const segundaMetad = diasOrdenados.slice(mitad);
    const tardePrimera = primeraMetad.filter(day => day.minutos_tarde_entrada > 0).length;
    const tardeSegunda = segundaMetad.filter(day => day.minutos_tarde_entrada > 0).length;
    const tendencia = tardeSegunda - tardePrimera;
    return {
      nombre: worker.nombre,
      rut: worker.rut,
      centroCosto: worker.centro_costo,
      totalDias: diasLaborales.length,
      totalDiasCompletos: totalDias,
      totalDiasProgramados: diasLaborales.length + diasAusentes.length,
      diasTempranos,
      diasPuntuales,
      diasTarde,
      diasExtras: diasExtras.length,
      diasAusentes: diasAusentes.length,
      diasFeriados: diasFeriados.length,
      porcentajePuntualidad: diasLaborales.length > 0 ? ((diasTempranos + diasPuntuales) / diasLaborales.length * 100).toFixed(1) : 0,
      porcentajeTarde: (() => {
        if (configTardios.tipo === 'umbral_mensual') {
          return esTrabajadorTardio(diasTarde, diasLaborales.length) ? `${diasTarde}/${configTardios.umbral_tardios_mes}+ (Tardío)` : `${diasTarde}/${configTardios.umbral_tardios_mes}+ (OK)`;
        }
        return diasLaborales.length > 0 ? (diasTarde / diasLaborales.length * 100).toFixed(1) : 0;
      })(),
      totalMinutosTarde,
      promedioMinutosTarde: promedioMinutosTarde.toFixed(1),
      peorRetraso,
      promedioMinutosTemprano: promedioMinutosTemprano.toFixed(1),
      porDiaSemana,
      tendencia,
      tendenciaTexto: tendencia > 0 ? 'Empeorando' : tendencia < 0 ? 'Mejorando' : 'Estable',
      historialDiario: [...diasLaborales, ...diasExtras]
        .sort((a, b) => new Date(a.fecha) - new Date(b.fecha))
        .map(day => {
          const esExtra = diasExtras.includes(day);
          let minutosCalculados = 0;
          let estadoCalculado = 'puntual';
          if (esExtra) {
            estadoCalculado = 'extra';
          } else if (day.llego_temprano_entrada) {
            estadoCalculado = 'temprano';
            minutosCalculados = -(Math.abs(day.minutos_tarde_entrada) || 0);
          } else if (day.minutos_tarde_entrada > 0) {
            estadoCalculado = 'tarde';
            minutosCalculados = day.minutos_tarde_entrada;
          }
          return {
            fecha: day.fecha,
            estado: estadoCalculado,
            minutos: minutosCalculados,
            diaSemana: day.dia_semana,
            esExtra: esExtra,
            horarioProgramado: { entrada: day.horario_progr_entrada || '-', salida: day.horario_progr_salida || '-' },
            horarioReal: { entrada: day.horario_real_entrada || '-', salida: day.horario_real_salida || '-' }
          };
        })
    };
  };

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
        ...(filters.codCentroCosto && { codCentroCosto: filters.codCentroCosto }),
        ...(filters.turno && { turno: filters.turno }),
        ...(filters.rut && { rut: filters.rut }),
        ...(filters.nombre && { nombre: filters.nombre })
      });
      const response = await fetch(`${API_BASE_URL}/api/analisis-puntualidad?${params}`);
      if (!response.ok) throw new Error('Error al cargar datos de puntualidad');
      const puntualidadData = await response.json();
      const processedData = {
        rawData: puntualidadData.datos || [],
        estadisticas: puntualidadData.estadisticas || {},
        periodo: puntualidadData.periodo || {},
        kpis: {
          totalTrabajadores: puntualidadData.estadisticas?.trabajadores_unicos || 0,
          totalRegistros: puntualidadData.total_registros || 0,
          registrosConHorarios: puntualidadData.registros_con_horarios || 0,
          porcentajePuntualidad: {
            temprano: parseFloat(puntualidadData.estadisticas?.puntualidad?.porcentaje_temprano || 0),
            tarde: parseFloat(puntualidadData.estadisticas?.puntualidad?.porcentaje_tarde || 0),
            puntual: parseFloat(puntualidadData.estadisticas?.puntualidad?.porcentaje_puntual || 0)
          },
          porcentajePuntualidadGeneral: 0,
          totalLlegadasTardias: 0,
          promedioMinutosAtraso: 0,
          llegadaTempranaPromedio: 0,
          llegadaTardePromedio: 0,
        },
        pieChartData: (() => {
          const trabajadoresUnicos = {};
          puntualidadData.datos.forEach(item => {
            if (esDiaLibre(item.horario_progr_entrada)) return;
            const trabajadorKey = `${item.rut}_${item.nombre}`;
            if (!trabajadoresUnicos[trabajadorKey]) {
              trabajadoresUnicos[trabajadorKey] = { nombre: item.nombre, rut: item.rut, llegadas_tempranas: 0, llegadas_puntuales: 0, llegadas_tardias: 0, total_dias: 0 };
            }
            trabajadoresUnicos[trabajadorKey].total_dias++;
            if (item.llego_temprano_entrada) trabajadoresUnicos[trabajadorKey].llegadas_tempranas++;
            else if (item.minutos_tarde_entrada > 0) trabajadoresUnicos[trabajadorKey].llegadas_tardias++;
            else if (item.horario_progr_entrada && item.horario_real_entrada) trabajadoresUnicos[trabajadorKey].llegadas_puntuales++;
          });
          const calculatedData = { tempranos: 0, puntuales: 0, tardios: 0, sinDatos: 0 };
          Object.values(trabajadoresUnicos).forEach((trabajador) => {
            if (trabajador.total_dias === 0) {
              calculatedData.sinDatos++;
            } else {
              let comportamiento_predominante = 'puntual';
              if (configTardios.tipo === 'umbral_mensual') {
                const esTardio = esTrabajadorTardio(trabajador.llegadas_tardias, trabajador.total_dias);
                if (esTardio) {
                  comportamiento_predominante = 'tarde';
                } else {
                  comportamiento_predominante = trabajador.llegadas_tempranas > trabajador.llegadas_puntuales ? 'temprano' : 'puntual';
                }
              } else {
                if (trabajador.llegadas_tempranas >= trabajador.llegadas_tardias && trabajador.llegadas_tempranas >= trabajador.llegadas_puntuales) comportamiento_predominante = 'temprano';
                else if (trabajador.llegadas_tardias >= trabajador.llegadas_tempranas && trabajador.llegadas_tardias >= trabajador.llegadas_puntuales) comportamiento_predominante = 'tarde';
              }
              if (comportamiento_predominante === 'temprano') calculatedData.tempranos++;
              else if (comportamiento_predominante === 'tarde') calculatedData.tardios++;
              else calculatedData.puntuales++;
            }
          });
          const totalCalculado = calculatedData.tempranos + calculatedData.puntuales + calculatedData.tardios + calculatedData.sinDatos;
          return [
            { name: 'Tempranos', value: calculatedData.tempranos, color: '#009845', percentage: totalCalculado > 0 ? ((calculatedData.tempranos / totalCalculado) * 100).toFixed(1) : '0.0', description: 'Trabajadores cuyo comportamiento más frecuente es llegar temprano' },
            { name: 'Puntuales', value: calculatedData.puntuales, color: '#3b82f6', percentage: totalCalculado > 0 ? ((calculatedData.puntuales / totalCalculado) * 100).toFixed(1) : '0.0', description: 'Trabajadores cuyo comportamiento más frecuente es llegar puntual' },
            { name: 'Tardíos', value: calculatedData.tardios, color: '#ef4444', percentage: totalCalculado > 0 ? ((calculatedData.tardios / totalCalculado) * 100).toFixed(1) : '0.0', description: configTardios.tipo === 'umbral_mensual' ? `Trabajadores con ${configTardios.umbral_tardios_mes}+ llegadas tarde en el período` : 'Trabajadores cuyo comportamiento más frecuente es llegar tarde' },
            { name: 'Sin Datos', value: calculatedData.sinDatos, color: '#f59e0b', percentage: totalCalculado > 0 ? ((calculatedData.sinDatos / totalCalculado) * 100).toFixed(1) : '0.0', description: 'Trabajadores sin registros de horarios válidos' }
          ].filter(item => item.value > 0);
        })(),
        needsProcessing: true,
        centroCostoData: {},
        areaData: {}
      };
      const trabajadoresTempranos = puntualidadData.datos.filter(item => item.llego_temprano_entrada && !esDiaLibre(item.horario_progr_entrada));
      const trabajadoresTardios = puntualidadData.datos.filter(item => item.minutos_tarde_entrada > 0 && !esDiaLibre(item.horario_progr_entrada));
      if (trabajadoresTempranos.length > 0) processedData.kpis.llegadaTempranaPromedio = trabajadoresTempranos.reduce((sum, item) => sum + item.minutos_temprano_entrada, 0) / trabajadoresTempranos.length;
      if (trabajadoresTardios.length > 0) processedData.kpis.llegadaTardePromedio = trabajadoresTardios.reduce((sum, item) => sum + item.minutos_tarde_entrada, 0) / trabajadoresTardios.length;
      const porcentajeTemprano = processedData.kpis.porcentajePuntualidad.temprano;
      const porcentajePuntual = processedData.kpis.porcentajePuntualidad.puntual;
      processedData.kpis.porcentajePuntualidadGeneral = porcentajeTemprano + porcentajePuntual;
      processedData.kpis.totalLlegadasTardias = trabajadoresTardios.length;
      if (trabajadoresTardios.length > 0) processedData.kpis.promedioMinutosAtraso = trabajadoresTardios.reduce((sum, item) => sum + item.minutos_tarde_entrada, 0) / trabajadoresTardios.length;
      processedData.historialDiarioData = procesarHistorialDiario(puntualidadData.datos || [], filters.fechaInicio, filters.fechaFin);
      const centroCostoStats = {};
      const trabajadoresPorCentro = {};
      puntualidadData.datos.forEach(item => {
        if (esDiaLibre(item.horario_progr_entrada)) return;
        const centro = item.centro_costo || 'Sin Centro';
        const trabajador = item.nombre || item.rut;
        if (!trabajadoresPorCentro[centro]) trabajadoresPorCentro[centro] = {};
        if (!trabajadoresPorCentro[centro][trabajador]) trabajadoresPorCentro[centro][trabajador] = { temprano: 0, tarde: 0, puntual: 0, total: 0 };
        trabajadoresPorCentro[centro][trabajador].total++;
        if (item.llego_temprano_entrada) trabajadoresPorCentro[centro][trabajador].temprano++;
        else if (item.minutos_tarde_entrada > 0) trabajadoresPorCentro[centro][trabajador].tarde++;
        else trabajadoresPorCentro[centro][trabajador].puntual++;
      });
      Object.keys(trabajadoresPorCentro).forEach(centro => {
        centroCostoStats[centro] = { total: 0, temprano: 0, tarde: 0, puntual: 0, trabajadoresConAtrasos: 0, totalRegistrosAtrasos: 0 };
        Object.keys(trabajadoresPorCentro[centro]).forEach(trabajador => {
          const stats = trabajadoresPorCentro[centro][trabajador];
          centroCostoStats[centro].total++;
          if (stats.tarde > 0) {
            centroCostoStats[centro].trabajadoresConAtrasos++;
            centroCostoStats[centro].totalRegistrosAtrasos += stats.tarde;
          }
          if (stats.temprano >= stats.tarde && stats.temprano >= stats.puntual) centroCostoStats[centro].temprano++;
          else if (stats.tarde >= stats.temprano && stats.tarde >= stats.puntual) centroCostoStats[centro].tarde++;
          else centroCostoStats[centro].puntual++;
        });
      });
      processedData.centroCostoData = Object.entries(centroCostoStats).map(([centro, stats]) => ({
        centro: centro.length > 20 ? centro.substring(0, 20) + '...' : centro,
        centroCompleto: centro,
        temprano: stats.temprano,
        tarde: stats.tarde,
        puntual: stats.puntual,
        total: stats.total,
        porcentajePuntualidad: ((stats.temprano + stats.puntual) / stats.total * 100).toFixed(1),
        trabajadoresConAtrasos: stats.trabajadoresConAtrasos,
        totalRegistrosAtrasos: stats.totalRegistrosAtrasos
      })).sort((a, b) => b.porcentajePuntualidad - a.porcentajePuntualidad).slice(0, 10);
      const areaStats = {};
      const trabajadoresPorArea = {};
      puntualidadData.datos.forEach(item => {
        if (esDiaLibre(item.horario_progr_entrada)) return;
        const area = item.area || 'Sin Área';
        const trabajador = item.nombre || item.rut;
        if (!trabajadoresPorArea[area]) trabajadoresPorArea[area] = {};
        if (!trabajadoresPorArea[area][trabajador]) trabajadoresPorArea[area][trabajador] = { temprano: 0, tarde: 0, puntual: 0, total: 0 };
        trabajadoresPorArea[area][trabajador].total++;
        if (item.llego_temprano_entrada) trabajadoresPorArea[area][trabajador].temprano++;
        else if (item.minutos_tarde_entrada > 0) trabajadoresPorArea[area][trabajador].tarde++;
        else trabajadoresPorArea[area][trabajador].puntual++;
      });
      Object.keys(trabajadoresPorArea).forEach(area => {
        areaStats[area] = { total: 0, temprano: 0, tarde: 0, puntual: 0, trabajadoresConAtrasos: 0, totalRegistrosAtrasos: 0 };
        Object.keys(trabajadoresPorArea[area]).forEach(trabajador => {
          const stats = trabajadoresPorArea[area][trabajador];
          areaStats[area].total++;
          if (stats.tarde > 0) {
            areaStats[area].trabajadoresConAtrasos++;
            areaStats[area].totalRegistrosAtrasos += stats.tarde;
          }
          if (stats.temprano >= stats.tarde && stats.temprano >= stats.puntual) areaStats[area].temprano++;
          else if (stats.tarde >= stats.temprano && stats.tarde >= stats.puntual) areaStats[area].tarde++;
          else areaStats[area].puntual++;
        });
      });
      processedData.areaData = Object.entries(areaStats).map(([area, stats]) => ({
        area: area.length > 15 ? area.substring(0, 15) + '...' : area,
        areaCompleta: area,
        temprano: stats.temprano,
        tarde: stats.tarde,
        puntual: stats.puntual,
        total: stats.total,
        porcentajePuntualidad: ((stats.temprano + stats.puntual) / stats.total * 100).toFixed(1),
        trabajadoresConAtrasos: stats.trabajadoresConAtrasos,
        totalRegistrosAtrasos: stats.totalRegistrosAtrasos
      })).sort((a, b) => b.porcentajePuntualidad - a.porcentajePuntualidad).slice(0, 8);
      if (processedData.pieChartData && processedData.pieChartData.length > 0) {
        const tempranos = processedData.pieChartData.find(item => item.name === 'Tempranos')?.value || 0;
        const puntuales = processedData.pieChartData.find(item => item.name === 'Puntuales')?.value || 0;
        const tardios = processedData.pieChartData.find(item => item.name === 'Tardíos')?.value || 0;
        const sinDatos = processedData.pieChartData.find(item => item.name === 'Sin Datos')?.value || 0;
        const totalTrabajadores = tempranos + puntuales + tardios + sinDatos;
        let trabajadoresPuntuales;
        let nuevoPorcentaje;
        if (configTardios.tipo === 'umbral_mensual') {
          trabajadoresPuntuales = tempranos + puntuales;
          nuevoPorcentaje = totalTrabajadores > 0 ? parseFloat(((trabajadoresPuntuales / totalTrabajadores) * 100).toFixed(1)) : 0;
        } else {
          trabajadoresPuntuales = tempranos + puntuales;
          nuevoPorcentaje = totalTrabajadores > 0 ? parseFloat(((trabajadoresPuntuales / totalTrabajadores) * 100).toFixed(1)) : 0;
        }
        processedData.kpis.porcentajePuntualidadGeneral = nuevoPorcentaje;
      }
      setData(processedData);
    } catch (err) {
      setError(err.message);
    } finally {
      setIsLoading(false);
    }
  };


  // Lógica de modales y handlers
  const handleKpiClick = (kpiType, title, currentValue) => {
    if (kpiType === 'totalTrabajadores') {
      const appliedFilters = { fechaInicio: filters.fechaInicio, fechaFin: filters.fechaFin, negocio: filters.negocio, unidadProd: filters.unidadProd, codCentroCosto: filters.codCentroCosto, centroCosto: filters.codCentroCosto, turno: filters.turno || 'todos' };
      setWorkersListModal({ isOpen: true, appliedFilters: appliedFilters });
    } else if (kpiType === 'porcentajePuntualidad') {
      setPorcentajePuntualidadModal({ isOpen: true });
    } else if (kpiType === 'llegadasTardias') {
      setLlegadasTardiasModal({ isOpen: true });
    } else if (kpiType === 'promedioAtraso') {
      setPromedioAtrasoModal({ isOpen: true });
    } else {
      setKpiModal({ isOpen: true, kpiType, title, currentValue: currentValue || 0 });
    }
  };
  const handleCloseKpiModal = () => setKpiModal({ isOpen: false, kpiType: '', title: '', currentValue: 0 });
  const handleClosePorcentajePuntualidadModal = () => setPorcentajePuntualidadModal({ isOpen: false });
  const handleCloseLlegadasTardiasModal = () => setLlegadasTardiasModal({ isOpen: false });
  const handleClosePromedioAtrasoModal = () => setPromedioAtrasoModal({ isOpen: false });
  const openWorkerModal = (workerName, workerRut) => {
    const workerData = data?.rawData?.filter(item => item.nombre === workerName && item.rut === workerRut) || [];
    const analysis = analyzeWorkerData(workerData);
    analysis.rawWorkerData = workerData;
    setSelectedWorker(analysis);
    setShowWorkerModal(true);
  };
  const handleCloseWorkerModal = () => {
    setShowWorkerModal(false);
    if (workerHistoryModal.returnToBehaviorAnalysis) {
      setBehaviorAnalysisModal(workerHistoryModal.returnToBehaviorAnalysis);
      setWorkerHistoryModal(prev => ({ ...prev, returnToBehaviorAnalysis: null }));
    }
  };
  const handleWorkerClick = async (workerData, filterType = 'temprano') => {
    const cacheKey = workerData.nombre;
    const cachedInfo = workerInfoCache[cacheKey];
    setWorkerHistoryModal({ isOpen: true, workerData: workerData, workerName: workerData.nombre, filterType: filterType, appliedFilters: cachedInfo || { loading: true }, showBackButton: false });
    if (!cachedInfo) {
      try {
        const workerResponse = await fetch(`${API_BASE_URL}/api/analisis-puntualidad?${new URLSearchParams({ ...filters, nombre: workerData.nombre })}`);
        let workerInfo = {};
        if (workerResponse.ok) {
          const workerFullData = await workerResponse.json();
          if (workerFullData.datos && workerFullData.datos.length > 0) {
            const firstRecord = workerFullData.datos[0];
            workerInfo = {
              negocio: 'No especificado', unidad: 'No especificado', tipoCeco: 'No especificado', centroCosto: firstRecord.centro_costo || firstRecord.DESC_CENTRO_COSTO || 'No especificado', area: firstRecord.area || firstRecord.AREA || 'No especificado', gerencia: firstRecord.gerencia || firstRecord.GERENCIA || 'No especificado', jerarquia: firstRecord.jerarquia || firstRecord.JERARQUIA || 'No especificado'
            };
            const codCentroCosto = firstRecord.cod_centro_costo || firstRecord.COD_CENTRO_COSTO;
            if (codCentroCosto) {
              try {
                const filterResponse = await fetch(`${API_BASE_URL}/api/filter-options`);
                if (filterResponse.ok) {
                  const filterData = await filterResponse.json();
                  const centroData = filterData.centrosDeCosto?.find(centro => centro.codigo === codCentroCosto);
                  if (centroData) {
                    workerInfo.negocio = centroData.nivel1 || 'No especificado';
                    workerInfo.unidad = centroData.unidad || 'No especificado';
                    workerInfo.tipoCeco = centroData.tipoCeco || 'No especificado';
                  }
                }
              } catch (error) {

              }
            }
            if (workerInfo.area === 'No especificado') workerInfo.area = firstRecord.DESC_AREA || firstRecord.NOMBRE_AREA || 'No especificado';
            if (workerInfo.gerencia === 'No especificado') workerInfo.gerencia = firstRecord.DESC_GERENCIA || firstRecord.NOMBRE_GERENCIA || 'No especificado';
            if (workerInfo.jerarquia === 'No especificado') workerInfo.jerarquia = firstRecord.DESC_JERARQUIA || firstRecord.NOMBRE_JERARQUIA || 'No especificado';
          }
        }
        if (!workerInfo.centroCosto) workerInfo = { centroCosto: workerData.centro_costo || 'No especificado', area: 'No especificado', gerencia: 'No especificado', jerarquia: 'No especificado' };
        setWorkerInfoCache(prev => ({ ...prev, [cacheKey]: workerInfo }));
        setWorkerHistoryModal(prev => ({ ...prev, appliedFilters: workerInfo }));
      } catch (error) {
        console.error('❌ Error al obtener información del trabajador:', error);
        const basicInfo = { centroCosto: workerData.centro_costo || 'No especificado' };
        setWorkerInfoCache(prev => ({ ...prev, [cacheKey]: basicInfo }));
        setWorkerHistoryModal(prev => ({ ...prev, appliedFilters: basicInfo }));
      }
    }
  };
  const handleCloseWorkerHistoryModal = () => {
    setWorkerHistoryModal({ isOpen: false, workerData: null, workerName: '', filterType: 'temprano', appliedFilters: {}, showBackButton: false });
  };
  const handleCloseWorkersListModal = () => setWorkersListModal({ isOpen: false, appliedFilters: {} });
  const handlePieChartClick = (data) => {
    if (!data || !data.name) return;
    setBehaviorAnalysisModal({ isOpen: true, category: data.name, appliedFilters: { ...filters } });
  };
  const handleWorkerClickFromBehavior = (worker) => {
    const currentBehaviorState = { ...behaviorAnalysisModal };
    setBehaviorAnalysisModal({ isOpen: false, category: '', appliedFilters: {} });
    openWorkerModal(worker.nombre, worker.rut);
    setWorkerHistoryModal(prev => ({ ...prev, returnToBehaviorAnalysis: currentBehaviorState }));
  };
  const handleCloseBehaviorAnalysisModal = () => setBehaviorAnalysisModal({ isOpen: false, category: '', appliedFilters: {} });
  const handleWorkerClickFromList = async (workerData, filterType = 'temprano') => {
    const cacheKey = workerData.nombre;
    const cachedInfo = workerInfoCache[cacheKey];
    if (cachedInfo) {
      setWorkerHistoryModal({ isOpen: true, workerData: workerData, workerName: workerData.nombre, filterType: filterType, appliedFilters: cachedInfo, showBackButton: true });
      return Promise.resolve();
    }
    setWorkerHistoryModal({ isOpen: true, workerData: workerData, workerName: workerData.nombre, filterType: filterType, appliedFilters: { loading: true }, showBackButton: true });
    try {
      const params = new URLSearchParams({ fechaInicio: filters.fechaInicio, fechaFin: filters.fechaFin, nombre: workerData.nombre, ...(filters.negocio && { negocio: filters.negocio }), ...(filters.unidadProd && { unidadProd: filters.unidadProd }), ...(filters.tipoCeco && { tipoCeco: filters.tipoCeco }), ...(filters.codCentroCosto && { codCentroCosto: filters.codCentroCosto }) });
      const response = await fetch(`${API_BASE_URL}/api/analisis-puntualidad?${params}`);
      if (!response.ok) throw new Error('Error al obtener información del trabajador');
      const workerFullData = await response.json();
      let workerInfo = {};
      if (workerFullData.datos && workerFullData.datos.length > 0) {
        const firstRecord = workerFullData.datos[0];
        workerInfo = { negocio: 'No especificado', unidad: 'No especificado', tipoCeco: 'No especificado', centroCosto: firstRecord.centro_costo || firstRecord.DESC_CENTRO_COSTO || 'No especificado', area: firstRecord.area || firstRecord.AREA || 'No especificado', gerencia: firstRecord.gerencia || firstRecord.GERENCIA || 'No especificado', jerarquia: firstRecord.jerarquia || firstRecord.JERARQUIA || 'No especificado' };
        const codCentroCosto = firstRecord.cod_centro_costo || firstRecord.COD_CENTRO_COSTO;
        if (codCentroCosto) {
          try {
            const filterResponse = await fetch(`${API_BASE_URL}/api/filter-options`);
            if (filterResponse.ok) {
              const filterData = await filterResponse.json();
              const centroData = filterData.centrosDeCosto?.find(centro => centro.codigo === codCentroCosto);
              if (centroData) {
                workerInfo.negocio = centroData.nivel1 || 'No especificado';
                workerInfo.unidad = centroData.unidad || 'No especificado';
                workerInfo.tipoCeco = centroData.tipoCeco || 'No especificado';
              }
            }
          } catch (error) { }
        }
      } else {
        workerInfo = { negocio: 'No especificado', unidad: 'No especificado', tipoCeco: 'No especificado', centroCosto: workerData.centro_costo || 'No especificado', area: 'No especificado', gerencia: 'No especificado', jerarquia: 'No especificado' };
      }
      setWorkerInfoCache(prev => ({ ...prev, [cacheKey]: workerInfo }));
      setWorkerHistoryModal(prev => ({ ...prev, appliedFilters: workerInfo }));
    } catch (error) {
      console.error('❌ Error al obtener información del trabajador:', error);
      const basicInfo = { centroCosto: workerData.centro_costo || 'No especificado' };
      setWorkerInfoCache(prev => ({ ...prev, [cacheKey]: basicInfo }));
      setWorkerHistoryModal(prev => ({ ...prev, appliedFilters: basicInfo }));
    }
    return Promise.resolve();
  };
  const handleBackToList = () => {
    setWorkerHistoryModal({ isOpen: false, workerData: null, workerName: '', filterType: 'temprano', appliedFilters: {}, showBackButton: false });
    const appliedFilters = { fechaInicio: filters.fechaInicio, fechaFin: filters.fechaFin, negocio: filters.negocio, unidadProd: filters.unidadProd, codCentroCosto: filters.codCentroCosto, centroCosto: filters.codCentroCosto, turno: filters.turno || 'todos' };
    setWorkersListModal({ isOpen: true, appliedFilters: appliedFilters });
  };
  const handleFiltersChangeFromModal = (newFilters) => {
    setFilters(prev => ({ ...prev, turno: newFilters.turno || 'todos' }));
  };

  // Efectos de carga de datos y filtros
  useEffect(() => {
    const loadFilterOptions = async () => {
      try {
        const response = await fetch(`${API_BASE_URL}/api/filter-options`);
        if (!response.ok) throw new Error('No se pudieron cargar las opciones de filtro.');
        const optionsData = await response.json();
        setFilterOptionsData(optionsData);
        setTimeout(() => setIsInitialLoading(false), 1500);
      } catch (e) {
        setError(e.message);
        setIsInitialLoading(false);
      }
    };
    loadFilterOptions();
  }, []);

  useEffect(() => {
    const fetchEmployees = async () => {
      if (!filters.fechaInicio || !filters.fechaFin) return;
      try {
        const params = new URLSearchParams({
          fechaInicio: filters.fechaInicio,
          fechaFin: filters.fechaFin,
          ...(filters.negocio && { negocio: filters.negocio }),
          ...(filters.unidadProd && { unidadProd: filters.unidadProd }),
          ...(filters.codCentroCosto && { codCentroCosto: filters.codCentroCosto })
        });
        const response = await fetch(`${API_BASE_URL}/api/employees?${params}`);
        if (response.ok) {
          const employees = await response.json();
          setEmployeeOptions(employees);
        }
      } catch (e) {
        console.error('Error cargando empleados:', e);
      }
    };
    fetchEmployees();
  }, [filters.fechaInicio, filters.fechaFin, filters.negocio, filters.unidadProd, filters.codCentroCosto]);

  useEffect(() => {
    if (filterOptionsData.fullMap && Object.keys(filterOptionsData.fullMap).length > 0 && filters.fechaInicio && filters.fechaFin) {
      loadPuntualidadData();
    }
  }, [filterOptionsData, filters.fechaInicio, filters.fechaFin, configTardios]);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (!nameInputRef.current?.contains(event.target) && !event.target.closest('[data-dropdown="name-suggestions"]')) {
        setShowNameSuggestions(false);
      }
    };
    const updateDropdownPosition = () => {
      if (nameInputRef.current && showNameSuggestions) {
        const rect = nameInputRef.current.getBoundingClientRect();
        setDropdownPosition({ top: rect.bottom + window.scrollY, left: rect.left + window.scrollX, width: rect.width });
      }
    };
    const handleScroll = () => updateDropdownPosition();
    const handleResize = () => updateDropdownPosition();
    if (showNameSuggestions) {
      document.addEventListener('mousedown', handleClickOutside);
      window.addEventListener('scroll', handleScroll, true);
      window.addEventListener('resize', handleResize);
      return () => {
        document.removeEventListener('mousedown', handleClickOutside);
        window.removeEventListener('scroll', handleScroll, true);
        window.removeEventListener('resize', handleResize);
      };
    }
  }, [showNameSuggestions]);

  // Procesamiento optimizado de datos para gráficos
  const chartData = useMemo(() => {
    if (!data || !data.needsProcessing) {
      return {
        llegadasTempranasData: [],
        llegadasTardiasData: [],
        dynamicPuntualidadData: [],
        employeeSpecificData: null,
        shouldSample: false,
        isProcessing: false,
      };
    }

    const rawData = data.rawData || [];
    const MAX_PROCESSING_RECORDS = 5000;
    const shouldSample = rawData.length > MAX_PROCESSING_RECORDS;
    const dataToProcess = shouldSample ? rawData.sort(() => 0.5 - Math.random()).slice(0, MAX_PROCESSING_RECORDS) : rawData;
    const detectarAnomalia = (minutos, tipo) => tipo === 'temprano' ? minutos > 120 : minutos > 120;
    const llegadasTempranasData = (() => {
      const trabajadoresPorNombre = {};
      const anomaliasDetectadas = [];
      const filteredDataTempranas = data.rawData.filter(item => item.llego_temprano_entrada && !esDiaLibre(item.horario_progr_entrada));
      filteredDataTempranas.forEach(item => {
        const nombre = item.nombre;
        const esAnomalia = detectarAnomalia(item.minutos_temprano_entrada, 'temprano');
        if (esAnomalia) {
          anomaliasDetectadas.push({ nombre: item.nombre, rut: item.rut, fecha: item.fecha, minutos: item.minutos_temprano_entrada, tipo: 'temprano', centro_costo: item.centro_costo, horario_programado: item.horario_progr_entrada, horario_real: item.horario_real_entrada });
        }
        if (!trabajadoresPorNombre[nombre]) {
          trabajadoresPorNombre[nombre] = { nombre: item.nombre, rut: item.rut, centro_costo: item.centro_costo, totalMinutosTemprano: 0, totalLlegadasTempranas: 0, totalRegistrosAnómalos: 0, mejorLlegada: item.minutos_temprano_entrada, fechaMejorLlegada: item.fecha, tieneAnomalias: false };
        }
        if (!esAnomalia && item.minutos_temprano_entrada <= 120) {
          trabajadoresPorNombre[nombre].totalMinutosTemprano += item.minutos_temprano_entrada;
          trabajadoresPorNombre[nombre].totalLlegadasTempranas++;
        } else {
          trabajadoresPorNombre[nombre].totalRegistrosAnómalos++;
        }
        if (item.minutos_temprano_entrada > trabajadoresPorNombre[nombre].mejorLlegada) {
          trabajadoresPorNombre[nombre].mejorLlegada = item.minutos_temprano_entrada;
          trabajadoresPorNombre[nombre].fechaMejorLlegada = item.fecha;
        }
        if (esAnomalia) trabajadoresPorNombre[nombre].tieneAnomalias = true;
      });
      const trabajadoresConSuficientesDatos = Object.values(trabajadoresPorNombre).filter(item => item.totalLlegadasTempranas >= 3);
      const result = trabajadoresConSuficientesDatos.map(item => ({
        nombre: item.nombre,
        nombreCorto: (() => {
          const partes = item.nombre.split(' ');
          if (partes.length >= 3) return `${partes[0]} ${partes[2]}`;
          if (partes.length === 2) return `${partes[0]} ${partes[1]}`;
          return partes[0] || '';
        })(),
        minutos: item.totalLlegadasTempranas > 0 ? Math.round(item.totalMinutosTemprano / item.totalLlegadasTempranas) : 0,
        promedioMinutosTemprano: item.totalLlegadasTempranas > 0 ? Math.round(item.totalMinutosTemprano / item.totalLlegadasTempranas) : 0,
        totalLlegadasTempranas: item.totalLlegadasTempranas,
        totalRegistrosAnómalos: item.totalRegistrosAnómalos,
        mejorLlegada: item.mejorLlegada,
        fecha: item.fechaMejorLlegada,
        centro_costo: item.centro_costo,
        rut: item.rut,
        tieneAnomalias: item.tieneAnomalias,
        promedioLimpio: item.totalRegistrosAnómalos > 0
      })).sort((a, b) => b.minutos - a.minutos).slice(0, 20);
      return result;
    })();
    const llegadasTardiasData = (() => {
      const trabajadoresPorNombre = {};
      const filteredDataTardias = data.rawData.filter(item => item.minutos_tarde_entrada > 0 && !esDiaLibre(item.horario_progr_entrada));
      const anomaliasTardias = [];
      filteredDataTardias.forEach(item => {
        const nombre = item.nombre;
        const esAnomalia = detectarAnomalia(item.minutos_tarde_entrada, 'tarde');
        if (esAnomalia) {
          anomaliasTardias.push({ nombre: item.nombre, rut: item.rut, fecha: item.fecha, minutos: item.minutos_tarde_entrada, tipo: 'tarde', centro_costo: item.centro_costo, horario_programado: item.horario_progr_entrada, horario_real: item.horario_real_entrada });
        }
        if (!trabajadoresPorNombre[nombre]) {
          trabajadoresPorNombre[nombre] = { nombre: item.nombre, rut: item.rut, centro_costo: item.centro_costo, vecesLlegaTarde: 0, totalMinutosTarde: 0, peorRetraso: 0, fechaPeorRetraso: item.fecha, tieneAnomalias: false };
        }
        trabajadoresPorNombre[nombre].vecesLlegaTarde++;
        trabajadoresPorNombre[nombre].totalMinutosTarde += item.minutos_tarde_entrada;
        if (esAnomalia) trabajadoresPorNombre[nombre].tieneAnomalias = true;
        if (item.minutos_tarde_entrada > trabajadoresPorNombre[nombre].peorRetraso) {
          trabajadoresPorNombre[nombre].peorRetraso = item.minutos_tarde_entrada;
          trabajadoresPorNombre[nombre].fechaPeorRetraso = item.fecha;
        }
      });
      if (anomaliasTardias.length > 0) setAnomalias(prev => ({ ...prev, tardias: anomaliasTardias, mostrarAlerta: true }));
      return Object.values(trabajadoresPorNombre).sort((a, b) => b.vecesLlegaTarde - a.vecesLlegaTarde).slice(0, 20).map(item => ({
        nombre: item.nombre,
        nombreCorto: (() => {
          const partes = item.nombre.split(' ');
          if (partes.length >= 3) return `${partes[0]} ${partes[2]}`;
          if (partes.length === 2) return `${partes[0]} ${partes[1]}`;
          return partes[0] || '';
        })(),
        minutos: item.vecesLlegaTarde,
        vecesLlegaTarde: item.vecesLlegaTarde,
        totalMinutosTarde: item.totalMinutosTarde,
        promedioMinutosTarde: Math.round(item.totalMinutosTarde / item.vecesLlegaTarde),
        peorRetraso: item.peorRetraso,
        fecha: item.fechaPeorRetraso,
        centro_costo: item.centro_costo,
        rut: item.rut,
        tieneAnomalias: item.tieneAnomalias,
        esAnomaliaExtrema: item.peorRetraso > 120
      }));
    })();

    const employeeSpecificData = (() => {
      if (!isEmployeeSelected()) return null;
      const employeeData = dataToProcess.filter(item => item.rut === filters.rut || item.nombre === filters.nombre);
      if (employeeData.length === 0) return null;
      const analysis = analyzeWorkerData(employeeData);
      analysis.rawWorkerData = employeeData;
      return analysis;
    })();

    return {
      llegadasTempranasData,
      llegadasTardiasData,
      dynamicPuntualidadData: data.dynamicPuntualidadData,
      employeeSpecificData,
      shouldSample,
      isProcessing: false,
    };
  }, [data, filters, configTardios]);

  const isEmployeeSelected = () => filters.rut && filters.rut.trim() !== '';

  const handleFilterChange = (e) => {
    const { name, value } = e.target;
    if (FIXED_KEYS.has(name)) return;
    setFilters((prev) => {
      const newFilters = { ...prev, [name]: value };
      if (name === 'rut') newFilters.nombre = '';
      if (name === 'nombre') newFilters.rut = '';
      return newFilters;
    });
  };

  const handleApplyFilters = () => loadPuntualidadData();

  return {
    data, isLoading, isInitialLoading, error,
    kpiModal, setKpiModal, workerHistoryModal, setWorkerHistoryModal,
    workersListModal, setWorkersListModal, behaviorAnalysisModal, setBehaviorAnalysisModal,
    porcentajePuntualidadModal, setPorcentajePuntualidadModal, llegadasTardiasModal, setLlegadasTardiasModal,
    promedioAtrasoModal, setPromedioAtrasoModal, showHistorialModal, setShowHistorialModal,
    showWorkerModal, setShowWorkerModal, selectedWorker, setSelectedWorker,
    filters, setFilters, showNameSuggestions, setShowNameSuggestions,
    nameSuggestions, setNameSuggestions, dropdownPosition, setDropdownPosition,
    nameInputRef, workerInfoCache, setWorkerInfoCache, anomalias, setAnomalias,
    configTardios, filterOptionsData, setFilterOptionsData, employeeOptions, setEmployeeOptions,
    barChartsRef, lineChartsRef, detailChartsRef, visibleCharts, setVisibleCharts,
    chartData, isEmployeeSelected,
    handleFilterChange, handleApplyFilters, handleAdvancedNameSearch,
    selectNameSuggestion, clearNameSearch, handleKpiClick,
    handleCloseKpiModal, handleClosePorcentajePuntualidadModal, handleCloseLlegadasTardiasModal,
    handleClosePromedioAtrasoModal, handleWorkerClick, handleCloseWorkerHistoryModal,
    handleCloseWorkersListModal, handlePieChartClick, handleWorkerClickFromBehavior,
    handleCloseBehaviorAnalysisModal, handleWorkerClickFromList, handleBackToList,
    openWorkerModal, handleCloseWorkerModal, handleFiltersChangeFromModal,
  };
};