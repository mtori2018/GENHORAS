const path = require('path');
const centrosDeCostoData = require(path.join(__dirname, '../../utils/centrosDeCosto')); // Importar centrosDeCostoData
const {
  fetchGenHoras,
  COLS_AUTORIZADAS, // Asumo que estas columnas son suficientes o se ajustarán
} = require(path.join(__dirname, '../repositories/genhoras.repo.js'));

// Conversor robusto: acepta número (horas decimales) o string "HH:MM[:SS]" o "2.5"
const toHoursSafe = (v) => {
  if (v == null) return 0;
  if (typeof v === 'number' && Number.isFinite(v)) return v;
  const s = String(v).trim();
  if (!s) return 0;
  if (s.includes(':')) {
    const [hh, mm = '0', ss = '0'] = s.split(':');
    const H = parseFloat(hh) || 0, M = parseFloat(mm) || 0, S = parseFloat(ss) || 0;
    return H + M/60 + S/3600;
  }
  const n = Number(s.replace(',', '.'));
  return Number.isFinite(n) ? n : 0;
};

async function getHorasExtraPorNegocio(filters) {
  const rows = await fetchGenHoras(filters, { selectCols: COLS_AUTORIZADAS });

  // Agrupar por negocio y sumar las horas extra autorizadas
  const groupedByNegocio = rows.reduce((acc, row) => {
    // Usamos 'COD_CENTRO_COSTO' para encontrar el 'Nivel 1' del negocio.
    const centroCosto = centrosDeCostoData[row.COD_CENTRO_COSTO];
    const negocio = centroCosto ? centroCosto['Nivel 1'] : 'Desconocido';

    if (!acc[negocio]) {
      acc[negocio] = {
        negocio: negocio,
        totalHorasExtraAutorizadas: 0,
      };
    }

    const totalHeHH = toHoursSafe(row.TOTAL_HE_H_H);
    const heSinAutorizarHH = toHoursSafe(row.HE_SIN_AUTORIZAR_H_H);

    // Parseo robusto: acepta "HH:MM[:SS]" o números que representan MINUTOS (90 => 1.5h)
    const autFromMin = (() => {
      const v = row.HORA_MIN_PERMANENCIA_AUTORIZADA;
      if (v == null || v === '') return null;
      // Si viene como tiempo "HH:MM[:SS]" => pásalo a horas decimales
      if (typeof v === 'string' && v.includes(':')) {
        return toHoursSafe(v);
      }
      // Si viene como número o string numérico => son MINUTOS, divide por 60
      const n = Number(String(v).replace(',', '.'));
      return Number.isFinite(n) ? n / 60 : null;
    })();

    const fallbackAut = Math.max(0, totalHeHH - heSinAutorizarHH);
    // Evitar NaN: si autFromMin es NaN, trátalo como null para caer al fallback
    const heAutorizadas = Number.isFinite(autFromMin) ? autFromMin : fallbackAut;

    acc[negocio].totalHorasExtraAutorizadas += Number.isFinite(heAutorizadas) ? heAutorizadas : 0;
    acc[negocio].totalHorasExtraAutorizadas = parseFloat(acc[negocio].totalHorasExtraAutorizadas.toFixed(2));

    return acc;
  }, {});

// Convertir a array con las claves que espera el front
const entries = Object.entries(groupedByNegocio).map(([negocio, v]) => ({
  AREA: negocio,
  totalHorasAutorizadas: Number((v.totalHorasExtraAutorizadas || 0).toFixed(2)),
}));

// Calcular porcentajes
const totalAut = entries.reduce((s, x) => s + x.totalHorasAutorizadas, 0);

const result = entries
  .map(x => ({
    ...x,
    porcentaje: totalAut > 0 ? (x.totalHorasAutorizadas * 100) / totalAut : 0,
  }))
  .filter(x => x.totalHorasAutorizadas > 0)
  .sort((a, b) => b.totalHorasAutorizadas - a.totalHorasAutorizadas);

return result;
}

module.exports = {
  getHorasExtraPorNegocio,
};