import { useMemo } from 'react';

function isEmptyLike(v) {
  if (v == null) return true;
  const s = String(v).trim().toLowerCase();
  return s === '' || s === 'n/a' || s === 'na' || s === 'null' || s === 'undefined' || s === 'nan' || s === '-';
}
function pickFirst(obj, keys) {
  for (const k of keys) {
    const found = Object.keys(obj).find(x => x.toLowerCase() === k.toLowerCase());
    if (found && !isEmptyLike(obj[found])) return obj[found];
  }
  return null;
}
const startsWithAt = v => (v == null ? false : String(v).trim().startsWith('@'));

function mapRow(r) {
  const entrada = pickFirst(r, [
    'HORARIO_REAL_ENTRADA','HORA_REAL_ENTRADA','ENTRADA_REAL',
    'MARCA_REAL_ENTRADA','MARCA_ENTRADA','ENTRADA','HORA_ENTRADA'
  ]);
  const salida  = pickFirst(r, [
    'HORARIO_REAL_SALIDA','HORA_REAL_SALIDA','SALIDA_REAL',
    'MARCA_REAL_SALIDA','MARCA_SALIDA','SALIDA','HORA_SALIDA'
  ]);

  const hasE = !isEmptyLike(entrada);
  const hasS = !isEmptyLike(salida);

  return {
    userId: r.RUT_COMPLETO_TRABAJADOR ?? r.userId ?? r.rut ?? r.id ?? r.RUT ?? r.RUT_TRABAJADOR,
    nombre: r.NOMBRE_COMPLETO ?? r.nombre ?? r.nombreCompleto ?? r.TRABAJADOR ?? '—',
    fecha:  r.fecha ?? r.FECHA ?? r.dia ?? r.DIA ?? null,
    entrada, salida,
    // banderas útiles
    entradaAjustada: startsWithAt(entrada),
    salidaAjustada:  startsWithAt(salida),
    hasE, hasS,
    // Campos adicionales para info del trabajador
    centro_costo: r.centro_costo ?? r.DESC_CENTRO_COSTO ?? null,
    area: r.area ?? r.AREA ?? null,
    gerencia: r.gerencia ?? r.GERENCIA ?? null,
    jerarquia: r.jerarquia ?? r.JERARQUIA ?? null,
    negocio: r.negocio ?? r.NEGOCIO ?? null,
    unidad: r.unidad ?? r.UNIDAD ?? null,
  };
}

/**
 * Devuelve:
 * - rowsEntradaAjustada:  entrada con '@'  (se ajustó ENTRADA)
 * - rowsSalidaAjustada:   salida  con '@'  (se ajustó SALIDA)
 * - pendientesFaltaEntrada: tiene SALIDA, no hay ENTRADA y tampoco '@' en entrada
 * - pendientesFaltaSalida:  tiene ENTRADA, no hay SALIDA y tampoco '@' en salida
 * Además, totales para el KPI.
 */
export default function useMarcasAlteradas(data) {
  const jornadas = useMemo(() => {
    const rows =
      data?.rawData ?? data?.rows ?? data?.historial ?? data?.detalles ??
      data?.historialDiario ?? data?.rawData?.rows ?? [];
    return rows.map(mapRow);
  }, [data]);

  const rowsEntradaAjustada = useMemo(
    () => jornadas.filter(j => j.entradaAjustada),
    [jornadas]
  );
  const rowsSalidaAjustada = useMemo(
    () => jornadas.filter(j => j.salidaAjustada),
    [jornadas]
  );

  const pendientesFaltaEntrada = useMemo(
    () => jornadas.filter(j => !j.hasE && j.hasS && !j.entradaAjustada),
    [jornadas]
  );
  const pendientesFaltaSalida = useMemo(
    () => jornadas.filter(j => j.hasE && !j.hasS && !j.salidaAjustada),
    [jornadas]
  );

  return {
    // totales para la tarjeta (resumen)
    totalEntradaAjustada: rowsEntradaAjustada.length,
    totalSalidaAjustada:  rowsSalidaAjustada.length,
    // listas para gráficos/tablas (SOLO AJUSTADOS)
    rowsEntradaAjustada,
    rowsSalidaAjustada,
    // pendientes (NO regularizados todavía)
    pendientesFaltaEntrada,
    pendientesFaltaSalida,
  };
}
