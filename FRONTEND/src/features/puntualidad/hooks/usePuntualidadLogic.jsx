// Funciones auxiliares para el procesamiento de datos

/**
 * Función para detectar si un día es libre, incluyendo FESTIVO
 * @param {string} horario_progr_entrada - El horario programado de entrada.
 * @returns {boolean} - Verdadero si es un día libre o festivo, falso en caso contrario.
 */
export const esDiaLibre = (horario_progr_entrada) => {
  return horario_progr_entrada === 'LIBRE' ||
         horario_progr_entrada === 'libre' ||
         horario_progr_entrada === 'FESTIVO' ||
         horario_progr_entrada === 'festivo' ||
         (horario_progr_entrada && horario_progr_entrada.toLowerCase().includes('libre')) ||
         (horario_progr_entrada && horario_progr_entrada.toLowerCase().includes('festivo'));
};

/**
 * Función mejorada para detectar tipos de días y ausencias
 * @param {object} item - El objeto de registro de asistencia.
 * @returns {string} - El tipo de día ('EXTRA', 'LIBRE', 'SIN_HORARIO', 'AUSENCIA', 'LABORAL').
 */
export const analizarTipoDia = (item) => {
  const esLibre = esDiaLibre(item.horario_progr_entrada);
  const esFinDeSemana = item.dia_semana === 'SABADO' ||
                       item.dia_semana === 'DOMINGO' ||
                       item.dia_semana === 'Sábado' ||
                       item.dia_semana === 'Domingo';
  const trabajoReal = item.horario_real_entrada && item.horario_real_salida &&
                      item.horario_real_entrada !== '' && item.horario_real_salida !== '';
  const tieneHorarioProgramado = item.horario_progr_entrada && item.horario_progr_salida &&
                                 item.horario_progr_entrada !== '' && item.horario_progr_salida !== '';

  if (esLibre || esFinDeSemana) {
    return trabajoReal ? 'EXTRA' : 'LIBRE';
  }
  if (!tieneHorarioProgramado) {
    return 'SIN_HORARIO';
  }
  if (tieneHorarioProgramado && !trabajoReal) {
    return 'AUSENCIA';
  }
  return 'LABORAL';
};

/**
 * Función para procesar datos del historial diario dinámico.
 * @param {Array} rawData - Los datos brutos de asistencia.
 * @param {string} fechaInicio - La fecha de inicio del período.
 * @param {string} fechaFin - La fecha de fin del período.
 * @returns {Array} - Un array de datos procesados para el gráfico de área.
 */
export const procesarHistorialDiario = (rawData, fechaInicio, fechaFin) => {
  if (!rawData || rawData.length === 0) return [];
  const inicio = new Date(fechaInicio);
  const fin = new Date(fechaFin);
  const diffTime = Math.abs(fin - inicio);
  const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
  const datosPorFecha = {};

  rawData.forEach(item => {
    const fecha = item.fecha;
    if (!fecha) return;
    const tipoDia = analizarTipoDia(item);
    if (tipoDia === 'LABORAL' || tipoDia === 'EXTRA' || tipoDia === 'AUSENCIA') {
      if (!datosPorFecha[fecha]) {
        datosPorFecha[fecha] = {
          fecha,
          trabajadoresUnicos: new Set(),
          ausentes: new Set(),
          comportamientos: { temprano: 0, puntual: 0, tarde: 0, extra: 0, ausencia: 0 },
          diaSemana: item.dia_semana,
          totalRegistros: 0,
          tipoDia,
          esExtra: tipoDia === 'EXTRA'
        };
      }
      const trabajadorKey = `${item.rut}_${item.nombre}`;
      datosPorFecha[fecha].trabajadoresUnicos.add(trabajadorKey);
      datosPorFecha[fecha].totalRegistros++;
      if (tipoDia === 'LABORAL') {
        if (item.llego_temprano_entrada) {
          datosPorFecha[fecha].comportamientos.temprano++;
        } else if (item.minutos_tarde_entrada > 0) {
          datosPorFecha[fecha].comportamientos.tarde++;
        } else {
          datosPorFecha[fecha].comportamientos.puntual++;
        }
      } else if (tipoDia === 'EXTRA') {
        datosPorFecha[fecha].comportamientos.extra++;
      } else if (tipoDia === 'AUSENCIA') {
        datosPorFecha[fecha].ausentes.add(trabajadorKey);
        datosPorFecha[fecha].comportamientos.ausencia++;
      }
    }
  });

  const diasProcesados = {};
  Object.values(datosPorFecha).forEach(dia => {
    if (dia.trabajadoresUnicos.size > 0 || dia.ausentes.size > 0) {
      diasProcesados[dia.fecha] = {
        fecha: dia.fecha,
        temprano: dia.comportamientos.temprano,
        puntual: dia.comportamientos.puntual,
        tarde: dia.comportamientos.tarde,
        ausencia: dia.comportamientos.ausencia,
        extra: dia.comportamientos.extra,
        total: dia.trabajadoresUnicos.size,
        esExtra: dia.esExtra,
        diaSemana: dia.diaSemana,
        tipoDia: dia.tipoDia
      };
    }
  });

  let datosOrdenados = Object.values(diasProcesados).sort((a, b) => new Date(a.fecha) - new Date(b.fecha));

  if (diffDays <= 31) {
    return datosOrdenados.map(item => ({
      ...item,
      fechaFormateada: `${item.fecha.split('-')[2]}/${item.fecha.split('-')[1]}`
    }));
  } else if (diffDays <= 93) {
    const semanas = {};
    datosOrdenados.forEach(item => {
      const fecha = new Date(item.fecha);
      const inicioSemana = new Date(fecha);
      inicioSemana.setDate(fecha.getDate() - fecha.getDay());
      const claveSemana = inicioSemana.toISOString().split('T')[0];
      if (!semanas[claveSemana]) {
        semanas[claveSemana] = {
          fecha: claveSemana, temprano: 0, puntual: 0, tarde: 0, total: 0,
          ausencia: 0, extra: 0, fechaFormateada: `Sem ${inicioSemana.toLocaleDateString('es-ES', { day: '2-digit', month: '2-digit' })}`
        };
      }
      semanas[claveSemana].temprano += item.temprano;
      semanas[claveSemana].puntual += item.puntual;
      semanas[claveSemana].tarde += item.tarde;
      semanas[claveSemana].ausencia += item.ausencia;
      semanas[claveSemana].extra += item.extra;
      semanas[claveSemana].total += item.total;
    });
    return Object.values(semanas).sort((a, b) => new Date(a.fecha) - new Date(b.fecha));
  } else if (diffDays <= 186) {
    const quincenas = {};
    datosOrdenados.forEach(item => {
      const fecha = new Date(item.fecha);
      const dia = fecha.getDate();
      const quincena = dia <= 15 ? 1 : 2;
      const claveQuincena = `${fecha.getFullYear()}-${String(fecha.getMonth() + 1).padStart(2, '0')}-Q${quincena}`;
      if (!quincenas[claveQuincena]) {
        const fechaInicio = new Date(fecha.getFullYear(), fecha.getMonth(), quincena === 1 ? 1 : 16);
        quincenas[claveQuincena] = {
          fecha: claveQuincena, temprano: 0, puntual: 0, tarde: 0, total: 0,
          ausencia: 0, extra: 0, fechaFormateada: `Q${quincena} ${fechaInicio.toLocaleDateString('es-ES', { month: 'short', year: '2-digit' })}`
        };
      }
      quincenas[claveQuincena].temprano += item.temprano;
      quincenas[claveQuincena].puntual += item.puntual;
      quincenas[claveQuincena].tarde += item.tarde;
      quincenas[claveQuincena].ausencia += item.ausencia;
      quincenas[claveQuincena].extra += item.extra;
      quincenas[claveQuincena].total += item.total;
    });
    return Object.values(quincenas).sort((a, b) => a.fecha.localeCompare(b.fecha));
  } else {
    const meses = {};
    datosOrdenados.forEach(item => {
      const fecha = new Date(item.fecha);
      const claveMes = `${fecha.getFullYear()}-${String(fecha.getMonth() + 1).padStart(2, '0')}`;
      if (!meses[claveMes]) {
        meses[claveMes] = {
          fecha: claveMes, temprano: 0, puntual: 0, tarde: 0, total: 0,
          ausencia: 0, extra: 0, fechaFormateada: fecha.toLocaleDateString('es-ES', { month: 'short', year: '2-digit' })
        };
      }
      meses[claveMes].temprano += item.temprano;
      meses[claveMes].puntual += item.puntual;
      meses[claveMes].tarde += item.tarde;
      meses[claveMes].ausencia += item.ausencia;
      meses[claveMes].extra += item.extra;
      meses[claveMes].total += item.total;
    });
    return Object.values(meses).sort((a, b) => a.fecha.localeCompare(b.fecha));
  }
};

/**
 * Función para normalizar texto (quitar acentos, convertir a minúsculas, etc.).
 * @param {string} text - El texto a normalizar.
 * @returns {string} - El texto normalizado.
 */
export const normalizeText = (text) => {
  if (!text) return '';
  return text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
};

/**
 * Función para resaltar coincidencias en un texto.
 * @param {string} text - El texto original.
 * @param {string} searchTerm - El término de búsqueda.
 * @returns {Array} - Un array de React.Nodes con las coincidencias resaltadas.
 */
export const highlightMatch = (text, searchTerm) => {
  if (!searchTerm || !text) return text;
  const normalizedText = normalizeText(text);
  const normalizedSearch = normalizeText(searchTerm);
  if (!normalizedText.includes(normalizedSearch)) return text;
  const regex = new RegExp(`(${searchTerm.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')})`, 'gi');
  const parts = text.split(regex);
  return parts.map((part, index) =>
    regex.test(part) ?
      <span key={index} className="bg-yellow-200 font-semibold">{part}</span> :
      part
  );
};

/**
 * Función para determinar el título de un gráfico dinámico basado en los filtros.
 * @param {object} filters - Los filtros de la aplicación.
 * @returns {string} - El título del gráfico.
 */
export const getDynamicTitle = (filters) => {
  if (!filters.negocio) return 'Puntualidad por Negocio';
  if (!filters.unidadProd) return 'Puntualidad por Unidad Productiva';
  if (!filters.codCentroCosto) return 'Puntualidad por Centro de Costo';
  return 'Puntualidad por Centro de Costo';
};

/**
 * Función para determinar la descripción de un gráfico dinámico.
 * @param {object} filters - Los filtros de la aplicación.
 * @returns {string} - La descripción del gráfico.
 */
export const getDynamicDescription = (filters) => {
  const level = getDynamicTitle(filters);
  switch (level) {
    case 'Puntualidad por Negocio':
      return 'Distribución de puntualidad por línea de negocio (solo días laborales, excluye días libres)';
    case 'Puntualidad por Unidad Productiva':
      return 'Distribución de puntualidad por unidad productiva (solo días laborales, excluye días libres)';
    case 'Puntualidad por Centro de Costo':
    default:
      return 'Distribución de puntualidad por centro de costo (solo días laborales, excluye días libres)';
  }
};

/**
 * Función para obtener información del período del historial diario.
 * @param {object} filters - Los filtros de la aplicación.
 * @returns {object} - Un objeto con información sobre la agrupación y el período.
 */
export const getHistorialPeriodInfo = (filters) => {
  if (!filters.fechaInicio || !filters.fechaFin) {
    return { agrupacion: 'Diario', diffDays: 0, descripcion: 'Seleccione un período' };
  }
  const inicio = new Date(filters.fechaInicio);
  const fin = new Date(filters.fechaFin);
  const diffTime = Math.abs(fin - inicio);
  const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
  if (diffDays <= 31) {
    return { agrupacion: 'Diario', diffDays, descripcion: 'Cada punto representa un día específico' };
  } else if (diffDays <= 93) {
    return { agrupacion: 'Semanal', diffDays, descripcion: 'Cada punto representa una semana (lunes a domingo)' };
  } else if (diffDays <= 186) {
    return { agrupacion: 'Quincenal', diffDays, descripcion: 'Cada punto representa una quincena (1-15 y 16-fin de mes)' };
  } else {
    return { agrupacion: 'Mensual', diffDays, descripcion: 'Cada punto representa un mes completo' };
  }
};