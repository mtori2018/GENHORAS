// src/GraficosView/KpiResumenContainer.jsx
import React, { useMemo } from "react";
import KpiResumenView from "./KpiResumenView.jsx";
import useMarcasAlteradas from "../features/puntualidad/hooks/useMarcasAlteradas.js";



// ---------- helpers ----------
const asNum = (v) => {
  if (v === null || v === undefined || v === "") return 0;
  if (typeof v === "number") return v;
  const s = String(v).replace(",", ".");
  const n = parseFloat(s);
  return Number.isFinite(n) ? n : 0;
};

// "HH:MM" o "HH:MM:SS" -> minutos ; "15" -> 15
const toMinutes = (v) => {
  if (v === null || v === undefined || v === "") return 0;
  if (typeof v === "number") return v;
  const s = String(v).trim();
   if (s.includes(":")) {
    const parts = s.split(":").map((x) => parseInt(x, 10) || 0);
    const [hh, mm, ss] = [parts[0] || 0, parts[1] || 0, parts[2] || 0];
    return hh * 60 + mm + Math.round(ss / 60);
  }
  const f = parseFloat(s.replace(",", "."));
  return Number.isFinite(f) ? f : 0;
};
// diferencia (real - prog) en minutos, si es tardanza (>0)
const lateDiff = (realStr, progStr) => {
  if (!realStr || !progStr) return 0;
  const r = toMinutes(realStr);
  const p = toMinutes(progStr);
  // si venían como HH:MM, toMinutes ya los convirtió a minutos totales
  const diff = r - p;
  return diff > 0 ? diff : 0;
};
// escanea recursivamente para encontrar el primer array de objetos con claves esperadas
function findRowsDeep(obj, visited = new Set(), path = "data") {
  if (!obj || typeof obj !== "object") return { rows: [], path: null };
  if (visited.has(obj)) return { rows: [], path: null };
  visited.add(obj);

  if (Array.isArray(obj) && obj.length && typeof obj[0] === "object") {
    const keys = Object.keys(obj[0]);
    const hasRut = keys.some((k) => /RUT|TRABAJ|NOMBRE/i.test(k));
    const hasFechas = keys.some((k) => /FECHA|DIA_SEMANA/i.test(k));
    if (hasRut || hasFechas) return { rows: obj, path };
  }

  const candidates = [
    "rawData",
    "rawData.rows",
    "rows",
    "detalles",
    "historial",
    "historialDiarioData",
    "historialDiario",
    "data",
  ];

  for (const cand of candidates) {
    const parts = cand.split(".");
    let cur = obj;
    let ok = true;
    for (const p of parts) {
      if (cur && typeof cur === "object" && p in cur) cur = cur[p];
      else { ok = false; break; }
    }
    if (ok) {
      const r = findRowsDeep(cur, visited, `${path}.${cand}`);
      if (r.rows.length) return r;
    }
  }

  for (const [k, v] of Object.entries(obj)) {
    if (v && typeof v === "object") {
      const r = findRowsDeep(v, visited, `${path}.${k}`);
      if (r.rows.length) return r;
    }
  }
  return { rows: [], path: null };
}

export default function KpiResumenContainer({ data, configTardios, onKpiClick }) {

    // util segura para porcentajes
  const pct = (n, d) => {
    const num = Number(n || 0);
    const den = Number(d || 0);
    if (!den || !isFinite(den)) return "0.0";
    return (num * 100 / den).toFixed(1);
 };
  // Totales base desde el backend (o fallback)
  const totalRegistros =
    data?.kpis?.backendKpis?.totalRegistros ??
    data?.total_registros ??
    0;
  // Total de trabajadores (denominador que el KPI necesita)
  const totalTrabajadores =
    data?.kpis?.totalTrabajadores ??
    data?.kpis?.backendKpis?.totalTrabajadores ??
    data?.estadisticas?.trabajadores_unicos ?? // fallback extra
    0;
  // ✅ Contar trabajadores ÚNICOS usando las filas del hook (fuente confiable)
  // (si el hook no trae filas, caemos al heurístico sobre rawData)
  // 1) Marcas alteradas (hook) — ¡debe ir ANTES de usarlas!
  const {
    totalEntradaAjustada,
    totalSalidaAjustada,
    rowsEntradaAjustada,
    rowsSalidaAjustada,
    pendientesFaltaEntrada,
    pendientesFaltaSalida,
  } = useMarcasAlteradas(data);

  // ✅ Contar trabajadores ÚNICOS usando las filas del hook (fuente confiable)
  // (si el hook no trae filas, caemos al heurístico sobre rawData)
  // Extrae un identificador estable del trabajador: primero RUT/id, sino el nombre.
  const toRut = (row) => {
    if (!row || typeof row !== "object") return null;
    const candidates = [
      "rut","RUT","rut_trabajador","RUT_TRABAJADOR",
      "rut_empleado","RUT_EMPLEADO","rutTrabajador","RUT_EMPL",
      "id_trabajador","trabajador_id","ID_TRABAJADOR","EMPLEADO_ID",
    ];
    for (const k of candidates) {
      if (k in row && row[k]) return String(row[k]).trim();
    }
    // Fallback por nombre (mejor que 0): une varios campos típicos
    const nameKeys = [
      "nombre","NOMBRE","nombre_completo","NOMBRE_COMPLETO",
      "trabajador","TRABAJADOR","nombre_trabajador","NOM_TRABAJADOR",
    ];
    for (const k of nameKeys) {
      if (k in row && row[k]) return `N:${String(row[k]).trim().toUpperCase()}`;
    }
    return null;
  };
  let totalAlteradasTrab = 0;
  let soloSalidaTrab = 0;
  let soloEntradaTrab = 0;

 if ((rowsEntradaAjustada?.length || 0) + (rowsSalidaAjustada?.length || 0) > 0) {
    const setSoloE = new Set((rowsEntradaAjustada || []).map(toRut).filter(Boolean));
    const setSoloS = new Set((rowsSalidaAjustada || []).map(toRut).filter(Boolean));
    const setTotal = new Set([...setSoloE, ...setSoloS]);
    soloEntradaTrab = setSoloE.size;
    soloSalidaTrab  = setSoloS.size;
    totalAlteradasTrab = setTotal.size;
    // Si por algún motivo no pudimos identificar nadie, usa totales del hook como aproximación
    if (totalAlteradasTrab === 0) {
      soloEntradaTrab = Number(totalEntradaAjustada || 0);
      soloSalidaTrab  = Number(totalSalidaAjustada  || 0);
      totalAlteradasTrab = Math.max(soloEntradaTrab + soloSalidaTrab, Number(totalAlteradasTrab || 0));
    }
  } else {
    const hasMarcaAlterada = (r) =>
      r?.ajuste_entrada || r?.ajuste_salida ||
      r?.marcada_ajustada || r?.ajustada ||
      r?.solo_entrada || r?.solo_salida ||
      r?.tipo_ajuste || r?.ajuste;
    const esSoloSalida = (r) =>
      r?.solo_salida === true || r?.soloSalida === true ||
      (r?.ajuste_salida && !r?.ajuste_entrada);
    const esSoloEntrada = (r) =>
      r?.solo_entrada === true || r?.soloEntrada === true ||
      (r?.ajuste_entrada && !r?.ajuste_salida);
    const setTrab = new Set();
   const setS = new Set();
    const setE = new Set();
    for (const r of (data?.rawData || [])) {
      const rut = toRut(r);
     if (!rut) continue;
      if (hasMarcaAlterada(r)) setTrab.add(rut);
      if (esSoloSalida(r)) setS.add(rut);
      if (esSoloEntrada(r)) setE.add(rut);
    }
   totalAlteradasTrab = setTrab.size;
    soloSalidaTrab     = setS.size;
    soloEntradaTrab    = setE.size;  }

    // Último fallback: si todo dio 0 pero el hook trae totales, úsalo como aproximación
 if (totalAlteradasTrab === 0 && ((totalEntradaAjustada || 0) + (totalSalidaAjustada || 0) > 0)) {
      soloEntradaTrab = Number(totalEntradaAjustada || 0);
      soloSalidaTrab  = Number(totalSalidaAjustada  || 0);
      totalAlteradasTrab = Math.max(soloEntradaTrab + soloSalidaTrab, 0);
    }
  // 2) Filas para derivados
  // 2) Filas para derivados (otros KPIs)
  const { rows } = useMemo(() => findRowsDeep(data || {}), [data]);

  // 3) Derivados mínimos desde filas (para rellenar huecos)

  // 3) Derivados mínimos desde filas (para rellenar huecos)
  const derivados = useMemo(() => {
    if (!Array.isArray(rows) || rows.length === 0) {
      return { totalLlegadasTardias: 0, promedioMinutosAtraso: 0 };
    }
    let tardios = 0, sumaMin = 0, cnt = 0;
    for (const r of rows) {
       let min =
        toMinutes(r?.MINUTOS_ATRASO) ||
        toMinutes(r?.ATRASO_MINUTOS) ||
        toMinutes(r?.MIN_ATRASO) ||
        0;

      // 2) si sigue en 0, intenta calcular desde horarios (real - prog)
      if (min <= 0) {
        min = lateDiff(r?.HORARIO_REAL_ENTRADA, r?.HORARIO_PROGR_ENTRADA);
      }
      const f = (r?.DIA_CON_ATRASO ?? r?.ATRASO ?? r?.es_atraso ?? 0);
      const esAtraso =
        asNum(f) > 0 ||
        String(f).toUpperCase() === "S" ||
        String(f).toUpperCase() === "SI" ||
        String(f).toUpperCase() === "TRUE" ||
        min > 0;
      if (esAtraso) {
        tardios++;
        if (min > 0) { sumaMin += min; cnt++; }
      }
    }
    return {
      totalLlegadasTardias: tardios,
      promedioMinutosAtraso: cnt > 0 ? +(sumaMin / cnt).toFixed(1) : 0,
    };
  }, [rows]);

  // 4) KPIs base (merge híbrido backend + derivados)
  const kpisBase = useMemo(() => {
    const backend = data?.kpis ?? {};

    // total trabajadores
    const totalTrabajadores = asNum(backend?.totalTrabajadores);

    // % puntualidad (num directo o sumar temprano+puntual)
    let porcentajePuntualidadGeneral = backend?.porcentajePuntualidadGeneral;
    if (porcentajePuntualidadGeneral == null) {
      if (typeof backend?.porcentajePuntualidad === "number") {
        porcentajePuntualidadGeneral = backend.porcentajePuntualidad;
      } else if (
        backend?.porcentajePuntualidad &&
        typeof backend.porcentajePuntualidad === "object"
      ) {
        const t = asNum(backend.porcentajePuntualidad.temprano) +
                  asNum(backend.porcentajePuntualidad.puntual);
        porcentajePuntualidadGeneral = +t.toFixed(1);
      } else {
        porcentajePuntualidadGeneral = 0;
      }
    }

    // total llegadas tardías: preferir backend si lo trae;
    // si no, calcular desde porcentaje de 'tarde' + totalRegistros;
    // si tampoco, usar derivados desde filas.
    let totalLlegadasTardias =
      backend?.totalLlegadasTardias ??
      backend?.tardios ??
      (backend?.atrasos && backend.atrasos.total);

    if (totalLlegadasTardias == null) {
      const totalRegistros = asNum(backend?.totalRegistros);
      const porcTarde = backend?.porcentajePuntualidad && typeof backend.porcentajePuntualidad === "object"
        ? asNum(backend.porcentajePuntualidad.tarde)
        : null;
      if (totalRegistros && porcTarde != null) {
        totalLlegadasTardias = Math.round((totalRegistros * porcTarde) / 100);
      } else {
        totalLlegadasTardias = derivados.totalLlegadasTardias;
      }
    }

    // promedio minutos atraso: backend si viene; si no, derivados
    const promedioMinutosAtraso =
      backend?.promedioMinutosAtraso ??
      backend?.promedioAtrasoMinutos ??
      backend?.promAtraso ??
      derivados.promedioMinutosAtraso;

    return {
      totalTrabajadores,
      porcentajePuntualidadGeneral,
      totalLlegadasTardias,
      promedioMinutosAtraso,
    };
  }, [data?.kpis, derivados]);

  // 5) KPIs finales: base + marcas alteradas
 const kpisFinal = useMemo(() => {
   // raw desde hook (siempre tomamos los ajustados calculados)
   const rawSoloEntrada = Number(soloEntradaTrab || 0);
  const rawSoloSalida  = Number(soloSalidaTrab  || 0);
   const rawTotal       = Number(totalAlteradasTrab || (rawSoloEntrada + rawSoloSalida));
   // % seguros sobre totalRegistros
// % SOBRE TOTAL DE TRABAJADORES (lo que pides)
const pctSoloEntrada = pct(rawSoloEntrada, totalTrabajadores);
 const pctSoloSalida  = pct(rawSoloSalida,  totalTrabajadores);
 const pctTotal       = pct(rawTotal,       totalTrabajadores);

 // === Registros alterados (proceso) y denominador esperado ===
 // Cada fila con ajuste: salida ajustada (@) → ENTRADA alterada ; entrada ajustada (@) → SALIDA alterada
 const registrosEntradaAlterada = (rowsSalidaAjustada?.length || 0);
 const registrosSalidaAlterada  = (rowsEntradaAjustada?.length || 0);
 const registrosAlterados       = registrosEntradaAlterada + registrosSalidaAlterada;

// === DENOMINADOR: registros esperados en el período ===
// 1) Mejor: backend ya depurado (descarta ausencias/turnos especiales)
const registrosConHorarios = Number(
  data?.kpis?.backendKpis?.registrosConHorarios ??
  data?.kpis?.backendKpis?.registros_con_horarios ?? 0
);

// 2) Si no viene, calculamos días hábiles:
//    a) desde data.periodo (si trae fechaInicio/fin o diasHabiles),
//    b) y ajustamos con "días hábiles OBSERVADOS" en rows (Lun-Vie con ≥1 marca),
//       para excluir feriados (días sin ninguna marca).
const parseDateFlexible = (val) => {
  if (!val) return null;
  const s = String(val);
  // ISO / YYYY-MM-DD (con o sin 'T...')
  let d = new Date(s);
  if (!Number.isNaN(d.getTime())) return d;
  // DD/MM/YYYY o DD-MM-YYYY
  const m = s.match(/(\d{1,2})[\/-](\d{1,2})[\/-](\d{2,4})/);
  if (m) {
    let [, dd, mm, yy] = m.map((x) => parseInt(x, 10));
    if (yy < 100) yy += 2000;
    d = new Date(yy, mm - 1, dd);
    if (!Number.isNaN(d.getTime())) return d;
  }
  // YYYY/MM/DD
  const n = s.match(/(\d{4})[\/-](\d{1,2})[\/-](\d{1,2})/);
  if (n) {
    const yy = parseInt(n[1], 10), mm = parseInt(n[2], 10), dd = parseInt(n[3], 10);
    d = new Date(yy, mm - 1, dd);
    if (!Number.isNaN(d.getTime())) return d;
  }
  return null;
};

const countWeekdays = (d0, d1) => {
  if (!d0 || !d1) return 0;
  const a = new Date(d0); a.setHours(0, 0, 0, 0);
  const b = new Date(d1); b.setHours(0, 0, 0, 0);
  if (a > b) return 0;
  let c = 0;
  for (const d = new Date(a); d <= b; d.setDate(d.getDate() + 1)) {
    const wd = d.getDay(); // 0=Dom, 6=Sáb
    if (wd !== 0 && wd !== 6) c++;
  }
  return c;
};

// (a) Intentar diasHabiles directo desde data.periodo
let diasHabiles = Number(data?.periodo?.diasHabiles ?? data?.periodo?.dias_habiles ?? 0);

// (b) Si no viene, intentar por rango explícito de fechas en data.periodo
if (!diasHabiles) {
  const fIni =
    data?.periodo?.fechaInicio ?? data?.periodo?.inicio ?? data?.periodo?.from ?? null;
  const fFin =
    data?.periodo?.fechaFin ?? data?.periodo?.fin ?? data?.periodo?.to ?? null;
  const d0 = parseDateFlexible(fIni);
  const d1 = parseDateFlexible(fFin);
  const c = countWeekdays(d0, d1);
  if (c > 0) diasHabiles = c;
}

// (c) Ajuste por FERIADOS: días hábiles OBSERVADOS en rows (Lun-Vie con ≥1 marca)
let diasHabilesObservados = 0;
if (Array.isArray(rows) && rows.length) {
  const tryKeys = [
    "FECHA","fecha","DIA","dia","FECHA_EVENTO","fecha_evento",
    "FECHA_MARCA","fecha_marca","FECHA_ENTRADA","fecha_entrada",
    "FECHA_SALIDA","fecha_salida","FECHA_REGISTRO","fecha_registro"
  ];
  const toYmd = (d) => `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`;
  const seen = new Set();
  for (const r of rows) {
    let v = null;
    for (const k of tryKeys) { if (r?.[k]) { v = r[k]; break; } }
    if (!v) {
      for (const [, val] of Object.entries(r)) {
        if (typeof val === "string" && /(\d{4}|\d{2}).*(\d{2}).*(\d{2})/.test(val)) { v = val; break; }
      }
    }
    const d = parseDateFlexible(v);
    if (!d) continue;
    const wd = d.getDay();
    if (wd === 0 || wd === 6) continue; // fin de semana fuera
    seen.add(toYmd(d));
  }
  diasHabilesObservados = seen.size;
}
// Usar el menor entre teórico y observado (si observado >0). Así descontamos feriados reales.
if (diasHabilesObservados && (!diasHabiles || diasHabilesObservados < diasHabiles)) {
  diasHabiles = diasHabilesObservados;
}
// (d) Default útil si nada resolvió (semana laboral típica)
if (!diasHabiles) diasHabiles = 5;

// 3) Construir el denominador estimado si no vino del backend
let registrosEsperados = registrosConHorarios;
if (!registrosEsperados && totalTrabajadores && diasHabiles) {
  registrosEsperados = totalTrabajadores * diasHabiles * 2; // E+S por día hábil
}
// 4) Último seguro para evitar /0
if (!registrosEsperados) registrosEsperados = Math.max(registrosAlterados, 1);

const registrosPctTotal   = ((registrosAlterados       / registrosEsperados) * 100).toFixed(1);
const registrosPctEntrada = ((registrosEntradaAlterada / registrosEsperados) * 100).toFixed(1);
const registrosPctSalida  = ((registrosSalidaAlterada  / registrosEsperados) * 100).toFixed(1);

try {
  const snapshot = {
    totalTrabajadores,
    diasHabilesEstimados: Number(data?.periodo?.diasHabiles ?? data?.periodo?.dias_habiles ?? 0),
    diasHabilesObservados,
    diasHabilesUsados: diasHabiles,
    registrosEsperados,
    registrosAlterados,
    personasConMarcas: rawTotal,
    soloEntradaPersonas: rawSoloEntrada,
    soloSalidaPersonas: rawSoloSalida,
    pctPersonas: pctTotal,
    pctRegistros: {
      total: registrosPctTotal,
      entrada: registrosPctEntrada,
      salida: registrosPctSalida,
    },
  };
  window.__mkpi = snapshot;

} catch (e) {
  console.warn("[MKPI] debug error:", e);
}


   return {
      ...kpisBase,
     marcasAlteradas: {
      // PERSONAS (métrica principal)
      soloEntrada: rawSoloEntrada,
      soloSalida:  rawSoloSalida,
      total:       rawTotal,
      porcentaje:  pctTotal,
      pct: {
        total:       pctTotal,
        soloEntrada: pctSoloEntrada,
        soloSalida:  pctSoloSalida,
      },
     // REGISTROS (métrica de proceso)
      registrosTotal:   registrosAlterados,
      registrosEsperados,
      registrosPct: {
        total:   registrosPctTotal,
        entrada: registrosPctEntrada,
        salida:  registrosPctSalida,
      },
      // Etiquetas auxiliares
      view: {
        totalLabel:       `${pctTotal}% (${rawTotal})`,
        soloEntradaLabel: `${pctSoloEntrada}% (${rawSoloEntrada})`,
        soloSalidaLabel:  `${pctSoloSalida}% (${rawSoloSalida})`,
      },
    },
     // base útil para otros KPIs
      backendKpis: {
     ...(kpisBase?.backendKpis || {}),
       totalRegistros,
       totalTrabajadores
     }
   };
}, [kpisBase, totalTrabajadores, totalRegistros, totalAlteradasTrab, soloEntradaTrab, soloSalidaTrab, rows, data?.periodo]);

  // 6) Click con series si es “marcasAlteradas”
  const handleClick = (tipo, titulo, valor) => {
  if (tipo === 'marcasAlteradas') {
  onKpiClick?.(tipo, titulo, {
    soloEntrada: totalEntradaAjustada,
    soloSalida:  totalSalidaAjustada,

    // listas AJUSTADAS para gráficos/tablas del modal
    rowsEntradaAjustada,
    rowsSalidaAjustada,

    // pendientes (NO se incluyen en los gráficos; van a la sección nueva del modal)
    pendientesFaltaEntrada,
    pendientesFaltaSalida,

    // compat opcional si aún tu modal espera estos nombres:
    topSoloEntrada: rowsSalidaAjustada,
    topSoloSalida:  rowsEntradaAjustada,
  });
  return;
}
  onKpiClick?.(tipo, titulo, valor);
};

  return (
    <KpiResumenView
      kpis={kpisFinal}
      configTardios={configTardios}
      onKpiClick={handleClick}
    />
  );
}
