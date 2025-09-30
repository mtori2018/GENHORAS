import { API_BASE_URL } from '../GraficosView/utils/constants.js';

export const fetchHeatmapData = async (filters) => {
  const params = new URLSearchParams({
    fechaInicio: filters.fechaInicio,
    fechaFin: filters.fechaFin,
    ...(filters.negocio && { negocio: filters.negocio }),
    ...(filters.unidadProd && { unidadProd: filters.unidadProd }),
    ...((filters.ceco || filters.codCentroCosto) && {
      codCentroCosto: filters.ceco || filters.codCentroCosto,
    })
  });

  const response = await fetch(`${API_BASE_URL}/api/heatmap-puntualidad?${params.toString()}`);
  if (!response.ok) {
    throw new Error('Error al cargar datos del mapa de calor');
  }
  return response.json();
};

export const fetchTotalAtrasosPorMes = async (filters) => {
  const params = new URLSearchParams({
    fechaInicio: filters.fechaInicio,
    fechaFin: filters.fechaFin,
    ...(filters.negocio && { negocio: filters.negocio }),
    ...(filters.unidadProd && { unidadProd: filters.unidadProd }),
    ...(filters.codCentroCosto && { codCentroCosto: filters.codCentroCosto }),
  });

  const response = await fetch(`${API_BASE_URL}/api/total-atrasos-por-mes?${params.toString()}`);
  if (!response.ok) throw new Error('Error al cargar el total de atrasos por mes');
  return response.json();
};

export const fetchPuntualidadData = async (filters) => {
  const params = new URLSearchParams({
    fechaInicio: filters.fechaInicio,
    fechaFin: filters.fechaFin,
    ...(filters.negocio && { negocio: filters.negocio }),
    ...(filters.unidadProd && { unidadProd: filters.unidadProd }),
    ...(filters.tipoCeco && { tipoCeco: filters.tipoCeco }), // Añadir tipoCeco
    ...((filters.codCentroCosto || filters.ceco) && {
      codCentroCosto: filters.codCentroCosto || filters.ceco,
    }),
    ...(filters.turno && { turno: filters.turno }),
    ...(filters.rut && { rut: filters.rut }),
    ...(filters.nombre && { nombre: filters.nombre }),
    ...(filters.reglaDiezMin && { reglaDiezMin: filters.reglaDiezMin }),
  });

  const response = await fetch(`${API_BASE_URL}/api/analisis-puntualidad?${params.toString()}`);
  if (!response.ok) throw new Error('Error al cargar datos de puntualidad');
  return response.json();
};

export const fetchPuntualidadAgregada = async (filters) => {
  const params = new URLSearchParams({
    fechaInicio: filters.fechaInicio,
    fechaFin: filters.fechaFin,
    ...(filters.negocio && { negocio: filters.negocio }),
    ...(filters.unidadProd && { unidadProd: filters.unidadProd }),
    ...((filters.codCentroCosto || filters.ceco) && {
      codCentroCosto: filters.codCentroCosto || filters.ceco,
    }),
    ...(filters.turno && { turno: filters.turno }),
    ...(filters.reglaDiezMin && { reglaDiezMin: filters.reglaDiezMin }),
  });

  const response = await fetch(`${API_BASE_URL}/api/puntualidad-agregada?${params.toString()}`);
  if (!response.ok) throw new Error('Error al cargar datos agregados de puntualidad');
  return response.json();
};

export const fetchPuntualidadKpi = async (filters) => {
  const params = new URLSearchParams({
    fechaInicio: filters.fechaInicio,
    fechaFin: filters.fechaFin,
    ...(filters.negocio && { negocio: filters.negocio }),
  });

  const response = await fetch(`${API_BASE_URL}/api/kpi-puntualidad?${params.toString()}`);
  if (!response.ok) throw new Error('Error al cargar el KPI de puntualidad');
  return response.json();
};

// ---------- NUEVO: opciones para selects (negocios, unidadProd, etc.) ----------
export const fetchFilterOptions = async () => {
  const res = await fetch(`${API_BASE_URL}/api/filter-options`);
  if (!res.ok) throw new Error('Error al cargar opciones de filtros');
  return res.json();
};

// ---------- NUEVO: filas crudas para análisis (Vista General) ----------
// Devuelve registros con horas reales/programadas, dia_semana, minutos_atraso, etc.
export const fetchGenericData = async (filters, opts = {}) => {
  const params = new URLSearchParams({
    fechaInicio: filters.fechaInicio,
    fechaFin: filters.fechaFin,
    ...(filters.negocio && { negocio: filters.negocio }),
    ...(filters.unidadProd && { unidadProd: filters.unidadProd }),
    // acepta 'codCentroCosto' o 'ceco' como alias
    ...((filters.codCentroCosto || filters.ceco) && {
      codCentroCosto: filters.codCentroCosto || filters.ceco,
    }),
    ...(filters.turno && { turno: filters.turno }),
    ...(filters.nombre && { nombre: filters.nombre }),
    ...(opts.limit && { limit: String(opts.limit) }),
  });

  const res = await fetch(`${API_BASE_URL}/api/generic-data?${params.toString()}`);
  if (!res.ok) throw new Error('Error al cargar generic-data');
  return res.json(); // ← array de filas
};

export const fetchHorasExtrasAutorizadas = async (filters) => {
  const params = new URLSearchParams({
    fechaInicio: filters.fechaInicio,
    fechaFin: filters.fechaFin,
    ...(filters.negocio && { negocio: filters.negocio }),
    ...(filters.unidadProd && { unidadProd: filters.unidadProd }),
    ...(filters.codCentroCosto && { codCentroCosto: filters.codCentroCosto }),
    ...(filters.turno && { turno: filters.turno }),
    ...(filters.rutTrabajador && { rutTrabajador: filters.rutTrabajador }),
  });

  const response = await fetch(`${API_BASE_URL}/api/horas-extra-autorizadas?${params}`);
  if (!response.ok) throw new Error('Error al cargar datos de horas extra autorizadas');
  return response.json();
};

export const fetchHorasNormalesExtraPermisosData = async (filters) => {
  const params = new URLSearchParams({
    fechaInicio: filters.fechaInicio,
    fechaFin: filters.fechaFin,
    ...(filters.negocio && { negocio: filters.negocio }),
    ...(filters.unidadProd && { unidadProd: filters.unidadProd }),
    ...(filters.codCentroCosto && { codCentroCosto: filters.codCentroCosto }),
  });

  const response = await fetch(`${API_BASE_URL}/api/horas-extra-autorizadas?${params}`);
  if (!response.ok) throw new Error('Error al cargar datos de horas normales, extra y permisos.');
  return response.json();
};

export const fetchAllEmployees = async () => {
  const response = await fetch(`${API_BASE_URL}/api/all-employees`);
  if (!response.ok) throw new Error('Error al cargar todos los empleados');
  return response.json();
};

export const fetchTotalTrabajadores = async (filters) => {
  const params = new URLSearchParams({
    fechaInicio: filters.fechaInicio,
    fechaFin: filters.fechaFin,
    ...(filters.negocio && { negocio: filters.negocio }),
    ...(filters.unidadProd && { unidadProd: filters.unidadProd }),
    ...(filters.codCentroCosto && { codCentroCosto: filters.codCentroCosto }),
  });

  const response = await fetch(`${API_BASE_URL}/api/total-trabajadores?${params.toString()}`);
  if (!response.ok) throw new Error('Error al cargar el total de trabajadores');
  return response.json();
};

export const fetchTotalAtrasosDias = async (filters) => {
  const params = new URLSearchParams({
    fechaInicio: filters.fechaInicio,
    fechaFin: filters.fechaFin,
    ...(filters.negocio && { negocio: filters.negocio }),
    ...(filters.unidadProd && { unidadProd: filters.unidadProd }),
    ...(filters.codCentroCosto && { codCentroCosto: filters.codCentroCosto }),
  });

  const response = await fetch(`${API_BASE_URL}/api/total-atrasos-dias?${params.toString()}`);
  if (!response.ok) throw new Error('Error al cargar el total de días con atraso');
  return response.json();
};

export const fetchTotalRegistros = async (filters) => {
  const params = new URLSearchParams({
    fechaInicio: filters.fechaInicio,
    fechaFin: filters.fechaFin,
    ...(filters.negocio && { negocio: filters.negocio }),
    ...(filters.unidadProd && { unidadProd: filters.unidadProd }),
    ...(filters.codCentroCosto && { codCentroCosto: filters.codCentroCosto }),
  });

  const response = await fetch(`${API_BASE_URL}/api/total-registros?${params.toString()}`);
  if (!response.ok) throw new Error('Error al cargar el total de registros');
  return response.json();
};

export const fetchTotalModificados = async (filters) => {
  const params = new URLSearchParams({
    fechaInicio: filters.fechaInicio,
    fechaFin: filters.fechaFin,
    ...(filters.negocio && { negocio: filters.negocio }),
    ...(filters.unidadProd && { unidadProd: filters.unidadProd }),
    ...(filters.codCentroCosto && { codCentroCosto: filters.codCentroCosto }),
  });

  const response = await fetch(`${API_BASE_URL}/api/total-modificados?${params.toString()}`);
  if (!response.ok) throw new Error('Error al cargar el total de registros modificados');
  return response.json();
};

export const fetchTotalNoPareados = async (filters) => {
  const params = new URLSearchParams({
    fechaInicio: filters.fechaInicio,
    fechaFin: filters.fechaFin,
    ...(filters.negocio && { negocio: filters.negocio }),
    ...(filters.unidadProd && { unidadProd: filters.unidadProd }),
    ...(filters.codCentroCosto && { codCentroCosto: filters.codCentroCosto }),
  });

  const response = await fetch(`${API_BASE_URL}/api/total-no-pareados?${params.toString()}`);
  if (!response.ok) throw new Error('Error al cargar el total de registros no pareados');
  return response.json();
};

export const fetchPermisosDetalle = async (filters) => {
  const params = new URLSearchParams({
    fechaInicio: filters.fechaInicio,
    fechaFin: filters.fechaFin,
    ...(filters.rut && { rut: filters.rut }),
  });

  const response = await fetch(`${API_BASE_URL}/api/permisos-detalle?${params.toString()}`);
  if (!response.ok) throw new Error('Error al cargar detalle de permisos');
  return response.json();
};

export const fetchJustificaciones = async (filters) => {
  const params = new URLSearchParams({
    fechaInicio: filters.fechaInicio,
    fechaFin: filters.fechaFin,
    ...(filters.negocio && { negocio: filters.negocio }),
    ...(filters.unidadProd && { unidadProd: filters.unidadProd }),
    ...(filters.codCentroCosto && { codCentroCosto: filters.codCentroCosto }),
    ...(filters.turno && { turno: filters.turno }),
    ...(filters.rut && { rut: filters.rut }),
    ...(filters.nombre && { nombre: filters.nombre }),
  });

  const response = await fetch(`${API_BASE_URL}/api/justificaciones?${params.toString()}`);
  if (!response.ok) throw new Error('Error al cargar datos de justificaciones');
  return response.json();
};

export const fetchPermisosAnalysis = async (filters) => {
  const params = new URLSearchParams({
    fechaInicio: filters.fechaInicio,
    fechaFin: filters.fechaFin,
    ...(filters.negocio && { negocio: filters.negocio }),
    ...(filters.unidadProd && { unidadProd: filters.unidadProd }),
    ...(filters.tipoCeco && { tipoCeco: filters.tipoCeco }),
    ...((filters.codCentroCosto || filters.ceco) && {
      codCentroCosto: filters.codCentroCosto || filters.ceco,
    }),
    ...(filters.turno && { turno: filters.turno }),
    ...(filters.rut && { rut: filters.rut }),
    ...(filters.nombre && { nombre: filters.nombre }),
  });

  const response = await fetch(`${API_BASE_URL}/api/permisos-analysis?${params.toString()}`);
  if (!response.ok) {
    throw new Error('Error al cargar el análisis de permisos');
  }
  return response.json();
};
