// GraficosView/utils/aggregateStats.js
import { esDiaLibre } from './dayUtils.js';

function predominante(stats) {
  if (stats.temprano >= stats.tarde && stats.temprano >= stats.puntual) return 'temprano';
  if (stats.tarde >= stats.temprano && stats.tarde >= stats.puntual) return 'tarde';
  return 'puntual';
}

function baseAgrupador({ datos, clave, labelTrunc = 20 }) {
  const porGrupo = {};
  for (const item of datos) {
    if (esDiaLibre(item?.horario_progr_entrada)) continue;

    const grupo = (item?.[clave] || (clave === 'centro_costo' ? 'Sin Centro' : 'Sin Área'));
    const trabajador = item?.nombre || item?.rut || 'N/D';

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

    for (const trabajador of Object.keys(porGrupo[grupo])) {
      const s = porGrupo[grupo][trabajador];
      resumen.total += 1;
      if (s.tarde > 0) {
        resumen.trabajadoresConAtrasos += 1;
        resumen.totalRegistrosAtrasos += s.tarde;
      }
      const pred = predominante(s);
      resumen[pred] += 1;
    }

    const porcentajePuntualidad = resumen.total > 0
      ? (((resumen.temprano + resumen.puntual) / resumen.total) * 100).toFixed(1)
      : '0.0';
    
    const porcentajeAtraso = resumen.total > 0
      ? ((resumen.tarde / resumen.total) * 100).toFixed(1)
      : '0.0';

    out.push({
      etiqueta: grupo,
      etiquetaCorta: grupo.length > labelTrunc ? grupo.slice(0, labelTrunc) + '...' : grupo,
      ...resumen,
      porcentajePuntualidad,
      porcentajeAtraso
    });
  }
  return out;
}

/**
 * Centros de costo → array de objetos
 */
export function buildCentroCostoStats(datos = [], { limit = 10 } = {}) {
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

/**
 * Áreas → array de objetos
 */
export function buildAreaStats(datos = [], { limit = 8 } = {}) {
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

/**
 * Negocios → array de objetos con total de minutos de atraso
 */
export function buildNegocioStats(datos = [], { limit = 10 } = {}) {
  const arr = baseAgrupador({ datos, clave: 'negocio', labelTrunc: 20 });
  return arr
    .map(x => ({
      negocio: x.etiquetaCorta,
      negocioCompleto: x.etiqueta,
      temprano: x.temprano,
      tarde: x.tarde,
      puntual: x.puntual,
      total: x.total,
      porcentajePuntualidad: Number(x.porcentajePuntualidad), // Asegurarse de que sea un número
      porcentajeAtraso: Number(x.porcentajeAtraso), // Asegurarse de que sea un número
      trabajadoresConAtrasos: x.trabajadoresConAtrasos,
      totalRegistrosAtrasos: x.totalRegistrosAtrasos
    }))
    .sort((a, b) => b.porcentajePuntualidad - a.porcentajePuntualidad)
    .slice(0, limit);
}
