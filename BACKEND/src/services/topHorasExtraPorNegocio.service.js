const {
  fetchGenHoras,
  sumHoursQlik,
} = require('../repositories/genhoras.repo.js');
const centrosDeCostoData = require('../../utils/centrosDeCosto');

async function getTopHorasExtraPorNegocio(filters) {
  // Agrega por CECO con la MISMA lógica Qlik (horas)
  const rows = await fetchGenHoras(filters, {
    selectCols: `
      T1."COD_CENTRO_COSTO",
      ${sumHoursQlik('T1."HORA_MIN_PERMANENCIA_AUTORIZADA_H_H"', 'T1."HORA_MIN_PERMANENCIA_AUTORIZADA"')} AS he_aut_h
    `,
    groupBy: `T1."COD_CENTRO_COSTO"`,
  });

  // CECO -> Negocio (Nivel 1)
  const porNegocio = {};
  for (const r of rows) {
    const negocio = centrosDeCostoData[r.COD_CENTRO_COSTO]?.['Nivel 1'] || 'Materias Primas';
    porNegocio[negocio] = (porNegocio[negocio] || 0) + (Number(r.HE_AUT_H) || 0);
  }

  return Object.entries(porNegocio)
    .map(([negocio, horas]) => ({ negocio, permanenciaAutorizadaHoras: Number(horas.toFixed(1)) }))
    .sort((a,b) => b.permanenciaAutorizadaHoras - a.permanenciaAutorizadaHoras)
    .slice(0, 10);
}

module.exports = {
  getTopHorasExtraPorNegocio,
};