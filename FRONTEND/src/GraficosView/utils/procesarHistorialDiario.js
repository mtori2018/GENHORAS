// src/GraficosView/utils/procesarHistorialDiario.js
import { analizarTipoDia } from './dayUtils.js';

/**
 * Procesa el historial diario para graficar: cuenta temprano/puntual/tarde/ausencia/extra
 * y agrupa según el rango de fechas (diario / semanal / quincenal / mensual).
 *
 * @param {Array} rawData
 * @param {string} fechaInicio - 'YYYY-MM-DD'
 * @param {string} fechaFin    - 'YYYY-MM-DD'
 * @returns {Array} dataset listo para los gráficos de área/linea
 */
export function procesarHistorialDiario(rawData = [], fechaInicio, fechaFin) {
  if (!Array.isArray(rawData) || rawData.length === 0) return [];

  // Diferencia de días para decidir la granularidad
  const start = new Date(fechaInicio);
  const end = new Date(fechaFin);
  const diffDays = Math.ceil(Math.abs(end - start) / (1000 * 60 * 60 * 24));

  // 1) Acumular por fecha base
  const datosPorFecha = {};

  rawData.forEach((item) => {
    const fecha = item?.fecha;
    if (!fecha) return;

    const tipoDia = analizarTipoDia(item);

    // Solo procesamos LABORAL/EXTRA/AUSENCIA. Excluimos LIBRE/SIN_HORARIO/NO_TRABAJO.
    if (tipoDia !== 'LABORAL' && tipoDia !== 'EXTRA' && tipoDia !== 'AUSENCIA') return;

    if (!datosPorFecha[fecha]) {
      datosPorFecha[fecha] = {
        fecha,
        diaSemana: item.dia_semana,
        trabajadoresUnicos: new Set(),
        ausentes: new Set(),
        totalRegistros: 0,
        tipoDia, // se ajusta abajo si es AUSENCIA
        esExtra: tipoDia === 'EXTRA',
        comportamientos: {
          temprano: 0,
          puntual: 0,
          tarde: 0,
          extra: 0,
          ausencia: 0
        }
      };
    }

    const d = datosPorFecha[fecha];
    const trabajadorKey = `${item.rut || ''}_${item.nombre || ''}`;
    d.trabajadoresUnicos.add(trabajadorKey);
    d.totalRegistros++;

    if (tipoDia === 'LABORAL') {
      if (item.llego_temprano_entrada) d.comportamientos.temprano++;
      else if (item.minutos_tarde_entrada > 0) d.comportamientos.tarde++;
      else d.comportamientos.puntual++;
    } else if (tipoDia === 'EXTRA') {
      d.comportamientos.extra++;
    } else if (tipoDia === 'AUSENCIA') {
      // Tratar para agrupación como día laboral con ausencia
      d.tipoDia = 'LABORAL';
      d.esExtra = false;
      d.ausentes.add(trabajadorKey);
      d.comportamientos.ausencia++;
    }
  });

  // 2) Normalizar a estructura final diaria
  const diasProcesados = Object.values(datosPorFecha).reduce((acc, dia) => {
    const totalTrabajadores = dia.trabajadoresUnicos.size;
    if (totalTrabajadores === 0) return acc;

    if (dia.tipoDia === 'LABORAL') {
      const tempranos = dia.comportamientos.temprano;
      const puntuales = dia.comportamientos.puntual;
      const tardios = dia.comportamientos.tarde;
      const ausencias = dia.comportamientos.ausencia;
      const totalPresentes = tempranos + puntuales + tardios;
      const total = totalPresentes + ausencias;

      acc.push({
        fecha: dia.fecha,
        diaSemana: dia.diaSemana,
        temprano: tempranos,
        puntual: puntuales,
        tarde: tardios,
        ausencia: ausencias,
        extra: 0,
        total,
        esExtra: false,
        tipoDia: 'LABORAL',
        totalRegistros: dia.totalRegistros
      });
    } else if (dia.tipoDia === 'EXTRA') {
      const extras = dia.comportamientos.extra;
      acc.push({
        fecha: dia.fecha,
        diaSemana: dia.diaSemana,
        temprano: 0,
        puntual: 0,
        tarde: 0,
        ausencia: 0,
        extra: extras,
        total: totalTrabajadores,
        esExtra: true,
        tipoDia: 'EXTRA',
        totalRegistros: dia.totalRegistros
      });
    }
    return acc;
  }, []);

  // Orden por fecha asc
  const datosOrdenados = diasProcesados.sort((a, b) => new Date(a.fecha) - new Date(b.fecha));

  // 3) Agrupar según rango
  if (diffDays <= 31) {
    // Diario
    return datosOrdenados.map((item) => {
      // formateo dd/mm a partir de 'YYYY-MM-DD'
      const [y, m, d] = (item.fecha || '').split('-');
      return {
        ...item,
        fechaFormateada: d && m ? `${d}/${m}` : item.fecha
      };
    });
  }

  if (diffDays <= 93) {
    // Semanal (inicio de semana: domingo según Date.getDay())
    const semanas = {};
    datosOrdenados.forEach((item) => {
      const f = new Date(item.fecha);
      const inicio = new Date(f);
      inicio.setDate(f.getDate() - f.getDay()); // domingo
      const clave = inicio.toISOString().split('T')[0];

      if (!semanas[clave]) {
        semanas[clave] = {
          fecha: clave,
          temprano: 0,
          puntual: 0,
          tarde: 0,
          ausencia: 0,
          extra: 0,
          total: 0,
          fechaFormateada: `Sem ${inicio.toLocaleDateString('es-ES', { day: '2-digit', month: '2-digit' })}`
        };
      }
      semanas[clave].temprano += item.temprano;
      semanas[clave].puntual += item.puntual;
      semanas[clave].tarde += item.tarde;
      semanas[clave].ausencia += item.ausencia || 0;
      semanas[clave].extra += item.extra || 0;
      semanas[clave].total += item.total;
    });
    return Object.values(semanas).sort((a, b) => new Date(a.fecha) - new Date(b.fecha));
  }

  if (diffDays <= 186) {
    // Quincenal
    const quincenas = {};
    datosOrdenados.forEach((item) => {
      const f = new Date(item.fecha);
      const q = f.getDate() <= 15 ? 1 : 2;
      const clave = `${f.getFullYear()}-${String(f.getMonth() + 1).padStart(2, '0')}-Q${q}`;

      if (!quincenas[clave]) {
        const inicio = new Date(f.getFullYear(), f.getMonth(), q === 1 ? 1 : 16);
        quincenas[clave] = {
          fecha: clave,
          temprano: 0,
          puntual: 0,
          tarde: 0,
          ausencia: 0,
          extra: 0,
          total: 0,
          fechaFormateada: `Q${q} ${inicio.toLocaleDateString('es-ES', { month: 'short', year: '2-digit' })}`
        };
      }
      quincenas[clave].temprano += item.temprano;
      quincenas[clave].puntual += item.puntual;
      quincenas[clave].tarde += item.tarde;
      quincenas[clave].ausencia += item.ausencia || 0;
      quincenas[clave].extra += item.extra || 0;
      quincenas[clave].total += item.total;
    });
    return Object.values(quincenas).sort((a, b) => a.fecha.localeCompare(b.fecha));
  }

  // Mensual
  const meses = {};
  datosOrdenados.forEach((item) => {
    const f = new Date(item.fecha);
    const clave = `${f.getFullYear()}-${String(f.getMonth() + 1).padStart(2, '0')}`;

    if (!meses[clave]) {
      meses[clave] = {
        fecha: clave,
        temprano: 0,
        puntual: 0,
        tarde: 0,
        ausencia: 0,
        extra: 0,
        total: 0,
        fechaFormateada: f.toLocaleDateString('es-ES', { month: 'short', year: '2-digit' })
      };
    }
    meses[clave].temprano += item.temprano;
    meses[clave].puntual += item.puntual;
    meses[clave].tarde += item.tarde;
    meses[clave].ausencia += item.ausencia || 0;
    meses[clave].extra += item.extra || 0;
    meses[clave].total += item.total;
  });

  return Object.values(meses).sort((a, b) => a.fecha.localeCompare(b.fecha));
}
