import { useMemo } from "react";

// util liviana para encontrar la grilla de filas en tu objeto data
function findRowsDeep(obj) {
  const visit = new Set();
  function walk(n) {
    if (!n || typeof n !== "object" || visit.has(n)) return null;
    visit.add(n);
    if (Array.isArray(n) && n.length && typeof n[0] === "object") return n;
    for (const k of Object.keys(n)) {
      const r = walk(n[k]);
      if (r) return r;
    }
    return null;
  }
  return walk(obj) || [];
}

const toStr = (v) => (v == null ? "" : String(v));

/**
 * Devuelve conteos + registros de:
 * - soloEntrada: tiene HORARIO_REAL_ENTRADA y NO HORARIO_REAL_SALIDA
 * - soloSalida:  tiene HORARIO_REAL_SALIDA  y NO HORARIO_REAL_ENTRADA
 */
export default function useMarcasAlteradasDetallado(data) {
  return useMemo(() => {
    const rows = findRowsDeep(data || {});
    const soloEntrada = [];
    const soloSalida = [];

    for (const r of rows) {
      const nombre = r.NOMBRE_COMPLETO || r.nombre || r.userName || "";
      const rut = r.RUT_COMPLETO_TRABAJADOR || r.RUT_TRABAJADOR || r.rut || r.userId || "";
      const fecha =
        r.FECHA_ANALISIS_PLA_FECHA || r.fecha || r.dia || r.FECHA || "";
      const ceco = r.DESC_CENTRO_COSTO || r.COD_CENTRO_COSTO || r.centro_costo || "";

      const progEntrada = r.HORARIO_PROGR_ENTRADA || r.progEntrada || "";
      const progSalida  = r.HORARIO_PROGR_SALIDA || r.progSalida || "";

      const realEntrada = r.HORARIO_REAL_ENTRADA || r.realEntrada || "";
      const realSalida  = r.HORARIO_REAL_SALIDA  || r.realSalida || "";

      const tieneEntrada = !!toStr(realEntrada);
      const tieneSalida  = !!toStr(realSalida);

      if (tieneEntrada && !tieneSalida) {
        soloEntrada.push({
          rut, nombre, fecha, ceco,
          progEntrada, progSalida, realEntrada, realSalida: "",
          observacion: "Marcó ENTRADA, falta SALIDA",
        });
      } else if (!tieneEntrada && tieneSalida) {
        soloSalida.push({
          rut, nombre, fecha, ceco,
          progEntrada, progSalida, realEntrada: "", realSalida,
          observacion: "Marcó SALIDA, falta ENTRADA",
        });
      }
    }

    return {
      totalSoloEntrada: soloEntrada.length,
      totalSoloSalida: soloSalida.length,
      soloEntradaRegistros: soloEntrada,
      soloSalidaRegistros: soloSalida,
    };
  }, [data]);
}
