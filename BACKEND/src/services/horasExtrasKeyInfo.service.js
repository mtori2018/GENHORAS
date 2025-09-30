const { fetchGenHoras, sumHoursQlik } = require('../repositories/genhoras.repo.js');
const centrosDeCostoData = require('../../utils/centrosDeCosto');
const { normalize } = require('../../utils/normalize');

async function getHorasExtrasKeyInfo(filters) {
  // 1. Top de horas extras y menor participación
  const horasPorNegocio = await getHorasExtraPorNegocioAgrupado(filters);
  const topNegocio = horasPorNegocio.length > 0 ? horasPorNegocio[0] : null;
  const menorParticipacionNegocio = horasPorNegocio.length > 0 ? horasPorNegocio[horasPorNegocio.length - 1] : null;

  // 2. Horas extras en días de inventario (simulado por ahora, se necesita lógica de backend para identificar días de inventario)
  const horasExtrasInventario = await getHorasExtrasEnDiasInventario(filters);

  // 3. Unidad que aporta con más porcentaje (asumiendo "UnidadProd" del JSON de centros de costo)
  const unidadMayorPorcentaje = await getUnidadConMayorPorcentaje(filters);

  // 4. Otra información relevante (ejemplo)
  const totalHorasExtras = await getTotalHorasExtras(filters);

  return {
    topNegocio: topNegocio,
    menorParticipacionNegocio: menorParticipacionNegocio,
    horasExtrasInventario: horasExtrasInventario,
    unidadMayorPorcentaje: unidadMayorPorcentaje,
    totalHorasExtras: totalHorasExtras,
    // Puedes agregar más campos según sea necesario
  };
}

async function getHorasExtraPorNegocioAgrupado(filters) {
  const rows = await fetchGenHoras(filters, {
    selectCols: `
      T1."COD_CENTRO_COSTO",
      ${sumHoursQlik('T1."TOTAL_HE_H_H"', 'T1."HORA_MIN_PERMANENCIA_AUTORIZADA"')} AS he_aut_h
    `,
    groupBy: `T1."COD_CENTRO_COSTO"`,
  });

  const porNegocio = {};
  for (const r of rows) {
    const negocio = centrosDeCostoData[r.COD_CENTRO_COSTO]?.['Nivel 1'] || 'Desconocido';
    porNegocio[negocio] = (porNegocio[negocio] || 0) + (Number(r.HE_AUT_H) || 0);
  }

  const entries = Object.entries(porNegocio)
    .map(([negocio, horas]) => ({ negocio, horas: Number(horas.toFixed(1)) }))
    .filter(it => it.horas > 0);

  const totalHoras = entries.reduce((sum, item) => sum + item.horas, 0);

  return entries
    .map(item => ({
      ...item,
      porcentaje: totalHoras > 0 ? (item.horas * 100) / totalHoras : 0,
    }))
    .sort((a, b) => b.horas - a.horas);
}

async function getHorasExtrasEnDiasInventario(filters) {
  // Esta es una implementación de ejemplo.
  // Para una implementación real, necesitarías:
  // 1. Una forma de identificar los "días de inventario" (ej. una tabla en la DB, un flag en los datos).
  // 2. Modificar fetchGenHoras o hacer una nueva consulta para filtrar por esos días.

  // Por ahora, simularemos un valor fijo o un cálculo simple.
  // Podrías agregar un filtro a fetchGenHoras para "esDiaInventario" si existiera.
  const rows = await fetchGenHoras(filters, {
    selectCols: `
      ${sumHoursQlik('T1."TOTAL_HE_H_H"', 'T1."HORA_MIN_PERMANENCIA_AUTORIZADA"')} AS he_aut_h
    `,
    whereClauses: [`T1."ES_DIA_INVENTARIO" = 'S'`], // Suponiendo una columna ES_DIA_INVENTARIO
  });
  const totalHorasInventario = Number(rows?.[0]?.HE_AUT_H || 0);

  // Para el porcentaje, necesitaríamos el total de horas extras para el mismo período
  const totalHoras = await getTotalHorasExtras(filters);
  const porcentaje = totalHoras > 0 ? (totalHorasInventario * 100) / totalHoras : 0;

  return {
    horas: Number(totalHorasInventario.toFixed(1)),
    porcentaje: Number(porcentaje.toFixed(1)),
  };
}

async function getUnidadConMayorPorcentaje(filters) {
  const rows = await fetchGenHoras(filters, {
    selectCols: `
      T1."COD_CENTRO_COSTO",
      ${sumHoursQlik('T1."TOTAL_HE_H_H"', 'T1."HORA_MIN_PERMANENCIA_AUTORIZADA"')} AS he_aut_h
    `,
    groupBy: `T1."COD_CENTRO_COSTO"`,
  });

  const porUnidadProd = {};
  for (const r of rows) {
    const unidadProd = centrosDeCostoData[r.COD_CENTRO_COSTO]?.['UnidadProd'] || 'Desconocida';
    porUnidadProd[unidadProd] = (porUnidadProd[unidadProd] || 0) + (Number(r.HE_AUT_H) || 0);
  }

  const entries = Object.entries(porUnidadProd)
    .map(([unidad, horas]) => ({ unidad, horas: Number(horas.toFixed(1)) }))
    .filter(it => it.horas > 0);

  const totalHoras = entries.reduce((sum, item) => sum + item.horas, 0);

  const unidadConPorcentaje = entries
    .map(item => ({
      ...item,
      porcentaje: totalHoras > 0 ? (item.horas * 100) / totalHoras : 0,
    }))
    .sort((a, b) => b.porcentaje - a.porcentaje);

  return unidadConPorcentaje.length > 0 ? unidadConPorcentaje[0] : null;
}

async function getTotalHorasExtras(filters) {
  const rows = await fetchGenHoras(filters, {
    selectCols: `
      ${sumHoursQlik('T1."TOTAL_HE_H_H"', 'T1."HORA_MIN_PERMANENCIA_AUTORIZADA"')} AS he_aut_h
    `,
  });
  return Number(rows?.[0]?.HE_AUT_H || 0).toFixed(1);
}

module.exports = {
  getHorasExtrasKeyInfo,
};