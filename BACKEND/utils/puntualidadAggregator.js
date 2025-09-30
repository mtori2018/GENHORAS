// BACKEND/utils/puntualidadAggregator.js

// --- Funciones de dayUtils.js ---
function esDiaLibre(horario_progr_entrada) {
  return horario_progr_entrada === 'LIBRE' ||
         horario_progr_entrada === 'libre' ||
         horario_progr_entrada === 'FESTIVO' ||
         horario_progr_entrada === 'festivo' ||
         (horario_progr_entrada && horario_progr_entrada.toLowerCase().includes('libre')) ||
         (horario_progr_entrada && horario_progr_entrada.toLowerCase().includes('festivo'));
}

// --- Funciones de buildPieChartData.js ---
function esTrabajadorTardio(diasTarde, totalDias, config) {
  if (!config) return false;
  if (config.tipo === 'umbral_mensual') {
    return diasTarde >= Number(config.umbral_tardios_mes || 0);
  }
  const pct = totalDias > 0 ? (diasTarde / totalDias) * 100 : 0;
  return pct >= Number(config.porcentaje_minimo || 0);
}

function buildPieChartData(datos = [], configTardios) {
  const trabajadores = new Map();

  for (const item of datos) {
    if (esDiaLibre(item?.horario_progr_entrada)) continue;

    const key = `${item?.rut || ''}_${item?.nombre || ''}`;
    if (!trabajadores.has(key)) {
      trabajadores.set(key, {
        nombre: item?.nombre,
        rut: item?.rut,
        llegadas_tempranas: 0,
        llegadas_puntuales: 0,
        llegadas_tardias: 0,
        total_dias: 0,
      });
    }
    const t = trabajadores.get(key);
    t.total_dias += 1;

    const minutosTarde = Number(item?.minutos_tarde_entrada);

    if (item?.llego_temprano_entrada) {
      t.llegadas_tempranas += 1;
    } else if (minutosTarde > 0) {
      t.llegadas_tardias += 1;
    } else if (item?.horario_progr_entrada && item?.horario_real_entrada) {
      t.llegadas_puntuales += 1;
    }
  }

  let tempranos = 0, puntuales = 0, tardios = 0, sinDatos = 0;

  for (const t of trabajadores.values()) {
    if (t.total_dias === 0) {
      sinDatos += 1;
      continue;
    }

    if (configTardios?.tipo === 'umbral_mensual') {
      if (esTrabajadorTardio(t.llegadas_tardias, t.total_dias, configTardios)) {
        tardios += 1;
      } else {
        if (t.llegadas_tempranas > t.llegadas_puntuales) tempranos += 1;
        else puntuales += 1;
      }
    } else {
      if (t.llegadas_tardias > t.llegadas_tempranas && t.llegadas_tardias > t.llegadas_puntuales) {
        tardios += 1;
      } else if (t.llegadas_puntuales >= t.llegadas_tempranas) {
        puntuales += 1;
      } else {
        tempranos += 1;
      }
    }
  }

  const total = tempranos + puntuales + tardios + sinDatos;
  const pct = v => (total > 0 ? ((v / total) * 100).toFixed(1) : '0.0');

  return [
    { name: 'Tempranos', value: tempranos, color: '#009845', percentage: pct(tempranos) },
    { name: 'Puntuales', value: puntuales, color: '#3b82f6', percentage: pct(puntuales) },
    { name: 'Tardíos',   value: tardios,   color: '#ef4444', percentage: pct(tardios) },
    { name: 'Sin Datos', value: sinDatos,  color: '#f59e0b', percentage: pct(sinDatos) },
  ].filter(i => i.value > 0);
}

// --- Funciones de aggregateStats.js ---
function predominante(stats) {
  if (stats.temprano >= stats.tarde && stats.temprano >= stats.puntual) return 'temprano';
  if (stats.tarde >= stats.temprano && stats.tarde >= stats.puntual) return 'tarde';
  return 'puntual';
}

function baseAgrupador({ datos, clave, labelTrunc = 20 }) {
  const porGrupo = {};
  for (const item of datos) {
    if (esDiaLibre(item?.horario_progr_entrada)) continue;

    const grupo = (item?.[clave] || (clave === 'centro_costo' ? 'Sin Centro' : (clave === 'negocio' ? 'Sin Negocio' : 'Sin Área')));
    const trabajador = item?.rut || item?.nombre || 'N/D';

    porGrupo[grupo] ??= {};
    porGrupo[grupo][trabajador] ??= { temprano: 0, tarde: 0, puntual: 0, total: 0 };

    const t = porGrupo[grupo][trabajador];
    t.total += 1;
    if (item?.llego_temprano_entrada) t.temprano += 1;
    else if (Number(item?.minutos_tarde_entrada) > 0) t.tarde += 1;
    else t.puntual += 1;
  }

  const out = [];
  for (const grupo of Object.keys(porGrupo)) {
    const resumen = {
      total: 0, temprano: 0, tarde: 0, puntual: 0,
      trabajadoresConAtrasos: 0, totalRegistrosAtrasos: 0
    };
    
    const resumenRegistros = { temprano: 0, tarde: 0, puntual: 0 };

    for (const trabajador of Object.keys(porGrupo[grupo])) {
      const s = porGrupo[grupo][trabajador];
      resumen.total += 1;
      
      resumenRegistros.temprano += s.temprano;
      resumenRegistros.tarde += s.tarde;
      resumenRegistros.puntual += s.puntual;

      if (s.tarde > 0) {
        resumen.trabajadoresConAtrasos += 1;
        resumen.totalRegistrosAtrasos += s.tarde;
      }
      const pred = predominante(s);
      resumen[pred] += 1;
    }

    const totalPuntualidad = resumenRegistros.temprano + resumenRegistros.puntual + resumenRegistros.tarde;
    const porcentajePuntualidad = totalPuntualidad > 0
      ? (((resumenRegistros.temprano + resumenRegistros.puntual) / totalPuntualidad) * 100).toFixed(1)
      : '0.0';
    
    const porcentajeAtraso = totalPuntualidad > 0
      ? ((resumenRegistros.tarde / totalPuntualidad) * 100).toFixed(1)
      : '0.0';

    out.push({
      etiqueta: grupo,
      etiquetaCorta: grupo.length > labelTrunc ? grupo.slice(0, labelTrunc) + '...' : grupo,
      ...resumen,
      temprano: resumenRegistros.temprano,
      puntual: resumenRegistros.puntual,
      tarde: resumenRegistros.tarde,
      porcentajePuntualidad,
      porcentajeAtraso
    });
  }
  return out;
}

function buildCentroCostoStats(datos = [], { limit = 10 } = {}) {
  const arr = baseAgrupador({ datos, clave: 'centro_costo', labelTrunc: 20 });
  return arr
    .map(x => ({
      centro: x.etiquetaCorta,
      centroCompleto: x.etiqueta,
      temprano: x.temprano,
      tarde: x.tarde,
      puntual: x.puntual,
      total: x.total,
      porcentajePuntualidad: x.porcentajePuntualidad,
      trabajadoresConAtrasos: x.trabajadoresConAtrasos,
      totalRegistrosAtrasos: x.totalRegistrosAtrasos
    }))
    .sort((a, b) => Number(b.porcentajePuntualidad) - Number(a.porcentajePuntualidad))
    .slice(0, limit);
}

function buildAreaStats(datos = [], { limit = 8 } = {}) {
  const arr = baseAgrupador({ datos, clave: 'area', labelTrunc: 15 });
  return arr
    .map(x => ({
      area: x.etiquetaCorta,
      areaCompleta: x.etiqueta,
      temprano: x.temprano,
      tarde: x.tarde,
      puntual: x.puntual,
      total: x.total,
      porcentajePuntualidad: x.porcentajePuntualidad,
      trabajadoresConAtrasos: x.trabajadoresConAtrasos,
      totalRegistrosAtrasos: x.totalRegistrosAtrasos
    }))
    .sort((a, b) => Number(b.porcentajePuntualidad) - Number(a.porcentajePuntualidad))
    .slice(0, limit);
}

function buildNegocioStats(datos = [], { limit = 10 } = {}) {
  const arr = baseAgrupador({ datos, clave: 'negocio', labelTrunc: 20 });
  return arr
    .map(x => ({
      negocio: x.etiquetaCorta,
      negocioCompleto: x.etiqueta,
      temprano: x.temprano,
      tarde: x.tarde,
      puntual: x.puntual,
      total: x.total,
      porcentajePuntualidad: Number(x.porcentajePuntualidad),
      porcentajeAtraso: Number(x.porcentajeAtraso),
      trabajadoresConAtrasos: x.trabajadoresConAtrasos,
      totalRegistrosAtrasos: x.totalRegistrosAtrasos
    }))
    .sort((a, b) => b.porcentajePuntualidad - a.porcentajePuntualidad)
    .slice(0, limit);
}

module.exports = {
  buildPieChartData,
  buildCentroCostoStats,
  buildAreaStats,
  buildNegocioStats,
};
