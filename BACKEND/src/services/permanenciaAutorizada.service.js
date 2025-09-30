const path = require('path');
const centrosDeCostoData = require(path.resolve(__dirname, '../../utils/centrosDeCosto'));
const { normalize } = require(path.resolve(__dirname, '../../utils/normalize'));
const {
  fetchGenHoras,
  sumHoursQlik,
} = require(path.join(__dirname, '../repositories/genhoras.repo.js'));

async function getPermanenciaAutorizadaTotal(filters = {}) {
  const rows = await fetchGenHoras(filters, {
    selectCols: `
      ${sumHoursQlik('T1."HORA_MIN_PERMANENCIA_AUTORIZADA"')} AS he_aut_h
    `,
    groupBy: ``,
  });
  const heAut = Number(rows?.[0]?.HE_AUT_H || 0);
  return { he_aut: heAut };
}

async function getPermanenciaAutorizadaPorNegocio(filters) {
  const hasNegocio =
    !!filters.negocio &&
    !['TODOS','TODAS','TODOS LOS NEGOCIOS','TODAS LAS AREAS','TODAS LAS ÁREAS']
      .includes(normalize(filters.negocio));
  
  const hasUnidadProd = !!filters.unidadProd;
  const hasCodCentroCosto = !!filters.codCentroCosto;
  const hasCecos = Array.isArray(filters.cecos) && filters.cecos.length > 0;

  let selectCols;
  let groupByCols;
  let additionalWhere = '';

  if (hasCodCentroCosto) {
    // Si hay un CECO específico, agrupar por CECO
    selectCols = `
      T1."COD_CENTRO_COSTO",
      ${sumHoursQlik('T1."HORA_MIN_PERMANENCIA_AUTORIZADA"')} AS he_aut_h
    `;
    groupByCols = `T1."COD_CENTRO_COSTO"`;
  } else if (hasNegocio && !hasUnidadProd) {
    // Negocio sin unidad: agrupar por CECO y luego mapear CECO -> UnidadProd
    selectCols = `
      T1."COD_CENTRO_COSTO",
      ${sumHoursQlik('T1."HORA_MIN_PERMANENCIA_AUTORIZADA"')} AS he_aut_h
    `;
    groupByCols = `T1."COD_CENTRO_COSTO"`;
  } else if (hasUnidadProd || hasCecos) {
    // Si hay unidad productiva (con o sin negocio) o vienen CECOs, agrupar por CECO
    selectCols = `
      T1."COD_CENTRO_COSTO",
      ${sumHoursQlik('T1."HORA_MIN_PERMANENCIA_AUTORIZADA"')} AS he_aut_h
    `;
    groupByCols = `T1."COD_CENTRO_COSTO"`;
  } else {
    // Por defecto: traemos CECO y luego mapeamos a Nivel 1 usando el JSON
    selectCols = `
      T1."COD_CENTRO_COSTO",
      ${sumHoursQlik('T1."HORA_MIN_PERMANENCIA_AUTORIZADA"')} AS he_aut_h
    `;
    groupByCols = `T1."COD_CENTRO_COSTO"`;
  }

  const rows = await fetchGenHoras(filters, {
    selectCols: selectCols,
    groupBy: groupByCols,
    whereExtras: additionalWhere, // Pasar la condición WHERE adicional como whereExtras
  });

  // Procesar los resultados según el tipo de agrupación
  if (hasCodCentroCosto || hasUnidadProd || hasCecos) {
    // Agrupación por CECO (ya sea por CECO específico, por unidad productiva o por CECOs del front)
    const items = rows.map(r => {
      const cecoCode = r.COD_CENTRO_COSTO;
      const info = centrosDeCostoData[cecoCode] || {};
      const etiqueta = info['Descripcion Ceco']
        ? `${info['Descripcion Ceco']} (${cecoCode})`
        : String(cecoCode);
      return {
        name: etiqueta, // Cambiado de 'negocio' a 'name' para compatibilidad con el frontend
        value: Number(Number(r.HE_AUT_H || 0).toFixed(1)) // Cambiado de 'permanenciaAutorizadaHoras' a 'value'
      };
    }).filter(it => it.value > 0)
      .sort((a,b) => b.value - a.value);
    return items;
  } else if (hasNegocio && !hasUnidadProd) {
    // Tenemos CECOs + horas → CECO -> UnidadProd con el JSON y filtramos por el Negocio (Nivel 1)
    const porUnidadProd = rows.reduce((acc, r) => {
      const ceco = r.COD_CENTRO_COSTO;
      const info = centrosDeCostoData[ceco] || {};
      // Solo los CECOs cuyo "Nivel 1" coincide con el negocio seleccionado
      if (normalize(info['Nivel 1']) !== normalize(filters.negocio)) return acc;
      const unidad = info.UnidadProd || 'Materias Primas';
      const heAut = Number(r.HE_AUT_H || 0);
      acc[unidad] = (acc[unidad] || 0) + heAut;
      return acc;
    }, {});
    return Object.entries(porUnidadProd)
      .map(([name, horas]) => ({ name, value: Number(horas.toFixed(1)) }))
      .sort((a, b) => b.value - a.value);
  } else {
    // Mapear CECO -> Nivel 1 (JSON) y sumar por negocio de Nivel 1
    const porNivel1 = rows.reduce((acc, r) => {
      const cecoCode = String(r.COD_CENTRO_COSTO);
      const info = centrosDeCostoData[cecoCode];
      const nivel1 = info?.['Nivel 1'] || 'Materias Primas';
      acc[nivel1] = (acc[nivel1] || 0) + Number(r.HE_AUT_H || 0);
      return acc;
    }, {});
    return Object.entries(porNivel1)
      .map(([name, horas]) => ({ name, value: Number(horas.toFixed(1)) }))
      .sort((a, b) => b.value - a.value);
  }
}

module.exports = {
  getPermanenciaAutorizadaTotal,
  getPermanenciaAutorizadaPorNegocio,
};