// src/features/puntualidad/components/HeatmapLlegadas.jsx
import React, { useMemo, useState, useRef, useEffect } from 'react';
import { FiInfo } from 'react-icons/fi';

/**
 * Heatmap por semanas ISO (lunes–viernes), 52 semanas por página.
 * - Respeta la semana ISO: la semana 1 es la que contiene el 4 de enero.
 * - Si el 1 de enero cae a mitad de semana, esa semana se completa con días de diciembre.
 * - Colores: azul degradado
 *
 * Props:
 * - rawData: registros crudos
 * - negocio, unidadProd, ceco: filtros opcionales (string)
 * - excluirLibres: boolean (default true) -> excluye LIBRE/FESTIVO según horario programado
 * - initialFromFilters: { fechaInicio?: 'YYYY-MM-DD', fechaFin?: 'YYYY-MM-DD' }
 * - title: string
 */

// ====== FLAGS DE DEPURACIÓN (puedes ponerlos en false cuando esté OK) ======
const DEBUG = true;                 // muestra logs útiles
const IGNORE_ORG_FILTERS = false;   // ignora filtros de negocio/unidad/ceco para probar
const IGNORE_LIBRE = false;          // no excluye LIBRE/FESTIVO para probar
const IGNORE_PRESENT_CHECK = false;  // no exige presencia real para probar

export default function HeatmapLlegadas({
  rawData = [],
  rawDataFullYear = null,   // NUEVO
  totalEmpleados = 0,
  negocio = null,
  unidadProd = null,
  ceco = null,
  excluirLibres = true,
  initialFromFilters = {},
  title = 'Mapa de calor (semanassss)',
}) {

  /* ============ Utilidades de fecha ============ */
  const startOfISOWeek = (date) => {
    const d = new Date(date.getFullYear(), date.getMonth(), date.getDate());
    const day = (d.getDay() + 6) % 7; // L=0..D=6
    d.setDate(d.getDate() - day);
    d.setHours(0, 0, 0, 0);
    return d;
  };

  const addDays = (date, days) => {
    const d = new Date(date);
    d.setDate(d.getDate() + days);
    return d;
  };

 const startOfISOYear = (y) => startOfISOWeek(new Date(y, 0, 4));
  const endOfISOYear = (y) => {
    const next = startOfISOYear(y + 1);
    const e = new Date(next);
    e.setDate(e.getDate() - 1);
    e.setHours(23, 59, 59, 999);
    return e;
  };
  const dataSource = useMemo(() => {
  return (Array.isArray(rawDataFullYear) && rawDataFullYear.length > 0)
    ? rawDataFullYear
    : rawData;
}, [rawDataFullYear, rawData]);

  const addWeeks = (date, weeks) => addDays(date, weeks * 7);

  const fmtISO = (d) =>
    `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const getISOWeekNumber = (date) => {
  const tmp = new Date(date.valueOf());
  tmp.setHours(0, 0, 0, 0);
  tmp.setDate(tmp.getDate() + 3 - ((tmp.getDay() + 6) % 7));
  const week1 = new Date(tmp.getFullYear(), 0, 4);
  return (
    1 +
    Math.round(
      ((tmp.getTime() - week1.getTime()) / 86400000 - 3 + ((week1.getDay() + 6) % 7)) / 7
    )
  );
};

  const diasIdx = ['L', 'M', 'X', 'J', 'V'];
  // normaliza (minúsculas y sin tildes)
const normTxt = (s) =>
  (s ?? '').toString().toLowerCase()
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '');

const isLibre = (h) => {
  if (!h) return false;
  const s = normTxt(h);
  // agrega aquí otras palabras si tu backend las usa (ej: "descanso")
  return s.includes('libre') || s.includes('festivo') || s.includes('feriado');
};


  // Normaliza strings con hora (yyyy-mm-ddTHH:MM:SS o "yyyy-mm-dd HH:MM:SS")
  // Normaliza strings con hora (yyyy-mm-ddTHH:MM:SS o "yyyy-mm-dd HH:MM:SS")
const normalizeDateString = (s) => {
  if (typeof s !== 'string') return s;
  return s.split('T')[0].split(' ')[0];
};

// dd-MMM-yy / dd-MMM-yyyy (mes en texto, español)
const SP_MONTHS = {
  ene: 1, enero: 1,
  feb: 2, febrero: 2,
  mar: 3, marzo: 3,
  abr: 4, abril: 4,
  may: 5, mayo: 5,
  jun: 6, junio: 6,
  jul: 7, julio: 7,
  ago: 8, agosto: 8,
  sep: 9, sept: 9, septiembre: 9,
  oct: 10, octubre: 10,
  nov: 11, noviembre: 11,
  dic: 12, diciembre: 12,
};

/**
 * Busca el campo de fecha en varios nombres comunes y devuelve {date, usedKey, raw}.
 * Acepta:
 * - dd-mm-yyyy, dd/mm/yyyy, yyyy-mm-dd, yyyy/mm/dd  (con o sin hora)
 * - dd-MMM-yy / dd-MMM-yyyy (p. ej. 17-FEB-25, 28-ENE-2024) en español
 * - dd-Mes-yy / dd-Mes-yyyy (p. ej. 17-Febrero-2025)
 * - números estilo Excel (días desde 1899-12-30)
 */
const getRowDate = (row) => {
  const candidates = [
    'fecha','Fecha','FECHA','date','Date',
    'fecha_asistencia','FechaAsistencia','FECHA_ASISTENCIA',
    'fecha_entrada','FechaEntrada','FECHA_ENTRADA',
    'fechaDia','FechaDia','dia','Dia','DIA',
    'fecha_evento','FechaEvento','FECHA_EVENTO',
  ];
  let usedKey = null;
  let raw = null;
  for (const k of candidates) {
    if (row?.[k] != null) { usedKey = k; raw = row[k]; break; }
  }
  if (!usedKey) return { date: null, usedKey: null, raw: null };

  const s0 = typeof raw === 'string' ? normalizeDateString(raw) : raw;

  if (typeof s0 === 'number') {
    const excelEpoch = new Date(Date.UTC(1899, 11, 30));
    const d = new Date(excelEpoch.getTime() + s0 * 86400000);
    return { date: new Date(d.getFullYear(), d.getMonth(), d.getDate()), usedKey, raw };
  }

  if (s0 instanceof Date) {
    return { date: new Date(s0.getFullYear(), s0.getMonth(), s0.getDate()), usedKey, raw };
  }

  if (typeof s0 !== 'string') return { date: null, usedKey, raw };

  const s = s0.trim();

  // Caso 1: dd-MMM-yy / dd-MMM-yyyy  (MMM o Mes completo en español)
  // ejemplos: 17-FEB-25, 28-ENE-2024, 05-sept-2023, 02-Marzo-2024
  const mTxt = s.match(/^(\d{1,2})[-/.\s]([A-Za-zÁÉÍÓÚÑáéíóúñ]+)[-/.\s](\d{2,4})$/);
  if (mTxt) {
    let d = Number(mTxt[1]);
    let mName = mTxt[2].toLowerCase();
    mName = mName.normalize('NFD').replace(/[\u0300-\u036f]/g, ''); // quita tildes
    let y = Number(mTxt[3]);
    if (y < 100) y = 2000 + y; // 2 dígitos → 20xx
    const m = SP_MONTHS[mName] || SP_MONTHS[mName.slice(0,3)];
    if (!y || !m || !d) return { date: null, usedKey, raw };
    return { date: new Date(y, m - 1, d), usedKey, raw };
  }

  // Caso 2: separadores numéricos conocidos (/, -, .)
  const sep = s.includes('/') ? '/' : (s.includes('-') ? '-' : (s.includes('.') ? '.' : null));
  if (!sep) return { date: null, usedKey, raw };

  const parts = s.split(sep).map(p => p.trim());
  if (parts.length !== 3) return { date: null, usedKey, raw };

  let a = parts[0], b = parts[1], c = parts[2];

  // Detecta DMY si el primer bloque es día (1–2 dígitos) y el último es año (2–4)
  const isDMY = /^\d{1,2}$/.test(a) && /^\d{2,4}$/.test(c);

  let y, m, d;
  if (isDMY) { d = +a; m = +b; y = +c; }
  else       { y = +a; m = +b; d = +c; }

  if (y < 100) y = 2000 + y;
  if (!y || !m || !d) return { date: null, usedKey, raw };

  return { date: new Date(y, m - 1, d), usedKey, raw };
};


  /* ============ Rango útil y posición inicial ============ */
  const { minDate, maxDate } = useMemo(() => {
    let minD = null, maxD = null;
    for (const it of dataSource) {
      const { date: d } = getRowDate(it);
      if (!d) continue;
      if (!minD || d < minD) minD = d;
      if (!maxD || d > maxD) maxD = d;
    }
    return { minDate: minD, maxDate: maxD };
  }, [dataSource]);

   // Año ISO a mostrar: usa fecha de filtros si viene, si no, deduce desde los datos o el año actual.
  const isoYear = useMemo(() => {
    if (initialFromFilters?.fechaInicio) {
      const d = new Date(initialFromFilters.fechaInicio);
      d.setDate(d.getDate() + 3 - ((d.getDay() + 6) % 7));
      return d.getFullYear();
    }
    if (minDate) {
      const d = new Date(minDate);
      d.setDate(d.getDate() + 3 - ((d.getDay() + 6) % 7));
      return d.getFullYear();
    }
    return new Date().getFullYear();
  }, [initialFromFilters, minDate]);

  const { trueTotalEmpleados, employeeBreakdown } = useMemo(() => {
    const employees = new Map(); // rut -> negocio
    for (const row of dataSource) {
      const rut = row.rut ?? row.RUT_COMPLETO_TRABAJADOR;
      if (!rut || employees.has(rut)) continue;

      const { date: d } = getRowDate(row);
      if (!d) continue;

      const dayOfWeek = d.getDay(); // Domingo = 0, Lunes = 1, ..., Sábado = 6
      if (dayOfWeek === 0 || dayOfWeek === 6) continue;

      const progEntrada = row.horario_progr_entrada ?? row.horario_programado_entrada ?? row.hora_prog_entrada;
      if (excluirLibres && isLibre(progEntrada)) continue;

      const negocio = row.negocio ?? row['Nivel 1'] ?? 'Sin Negocio';
      employees.set(rut, negocio);
    }

    const breakdownCounter = {};
    for (const negocio of employees.values()) {
      breakdownCounter[negocio] = (breakdownCounter[negocio] || 0) + 1;
    }

    const sortedBreakdown = Object.entries(breakdownCounter).sort(([, countA], [, countB]) => countB - countA);
    
    return {
      trueTotalEmpleados: employees.size,
      employeeBreakdown: sortedBreakdown,
    };
  }, [dataSource, excluirLibres]);

  /* ============ Índice diario de registros (para agregación rápida) ============ */
  const dailyIndex = useMemo(() => {
    const m = new Map();
    let skipNoDate = 0, skipOrg = 0, skipLibre = 0, skipPresent = 0, added = 0;

    for (const it of dataSource || []) {
      const { date: d } = getRowDate(it);
      if (!d) { skipNoDate++; continue; }

      // filtros opcionales por organización
      const vNeg = normTxt(it.negocio ?? it['Nivel 1'] ?? it.nivel1 ?? it.Nivel1 ?? it.Nivel_1);
 const vUni = normTxt(it.unidadProd ?? it.unidad_productiva ?? it.UnidadProd ?? it.unidad_productiva_nombre);
 const vCec = normTxt(it.codCentroCosto ?? it.cod_centro_costo ?? it.CentroCosto ?? it.centro_costo ?? it.ceco);

 if (!IGNORE_ORG_FILTERS) {
   if (negocio && normTxt(negocio) !== vNeg) { skipOrg++; continue; }
   if (unidadProd && normTxt(unidadProd) !== vUni) { skipOrg++; continue; }
   if (ceco && normTxt(ceco) !== vCec) { skipOrg++; continue; }
 }

      // excluir LIBRE/FESTIVO (acepta alias)
      const progEntrada = it.horario_progr_entrada ?? it.horario_programado_entrada ?? it.hora_prog_entrada;
      if (!IGNORE_LIBRE && excluirLibres && isLibre(progEntrada)) { skipLibre++; continue; }

      // minutos tarde (acepta alias)
      const minutosTarde = Number(
        it.minutos_tarde_entrada ?? it.minutos_tarde ?? it.MinutosTarde ?? it.minTarde ?? 0
      );

      const realEntrada = it.horario_real_entrada ?? it.hora_real_entrada ?? it.horaRealEntrada ?? it.marca_entrada ?? it.marcacion_entrada;
      const present = (realEntrada && realEntrada !== '' && realEntrada !== 'N/A');
      const workerKey = `${it.rut ?? ''}|${it.nombre ?? ''}`;

      const key = fmtISO(d);
      if (!m.has(key)) {
        m.set(key, {
          n: 0, // llegadas reales
          lateCount: 0,
          scheduled: 0, // llegadas programadas
          detail: [],
          presentWorkers: new Set(),
          scheduledWorkers: new Set(),
        });
      }
      const cell = m.get(key);

      // Contar trabajadores programados (únicos por día)
      if (!isLibre(progEntrada)) {
        if (!cell.scheduledWorkers.has(workerKey)) {
          cell.scheduledWorkers.add(workerKey);
        }
      }

      // Contar trabajadores presentes (únicos por día)
      if (present) {
        if (!cell.presentWorkers.has(workerKey)) {
          cell.presentWorkers.add(workerKey);
        }
        if (minutosTarde > 0) {
          cell.lateCount += 1;
          cell.detail.push({
            rut: it.rut,
            nombre: it.nombre,
            fecha: key,
            horaProg: progEntrada,
            horaReal: realEntrada,
            minutosTarde,
          });
        }
      }

      added++;
    }

    for (const [, c] of m.entries()) {
      c.n = c.presentWorkers.size;
      c.scheduled = c.scheduledWorkers.size;
      // Métrica definitiva: % de atrasos sobre la plantilla de días laborales
      c.latePct = trueTotalEmpleados > 0 ? (c.lateCount / trueTotalEmpleados) * 100 : 0;
      c.attendancePct = c.scheduled > 0 ? (c.n / c.scheduled) * 100 : 0;
    }

    return m;
  }, [dataSource, negocio, unidadProd, ceco, excluirLibres]);

  /* ============ Construir la grilla 4×7 ============ */
     /* ============ Construir la grilla 52×5 (Semana × Día) ============ */
  const weeks = useMemo(() => {
    const arr = [];
    let currentMonday = startOfISOYear(isoYear); // lunes de la semana 1
    for (let w = 1; w <= 52; w++) {
      const row = [];
      for (let d = 0; d < 5; d++) { // L-V
        const day = addDays(currentMonday, d);
        const k = fmtISO(day);
        const v = dailyIndex.get(k);
        row.push({
          weekNumber: w,
          date: day,
          n: v?.n ?? 0,
          lateCount: v?.lateCount ?? 0,
          scheduled: v?.scheduled ?? 0,
          attendancePct: v?.attendancePct ?? 0,
          latePct: v?.latePct ?? 0,
          detail: v?.detail ?? [],
        });
      }
      arr.push(row);
      currentMonday = addWeeks(currentMonday, 1);
    }
    return arr;
  }, [dailyIndex, isoYear]);

  /* ============ Colores (degradado azul continuo) y leyenda ============ */
  // Mapea 0–10% de atrasos al rango 0–1; >10% se satura en el azul más intenso.
  const getLateColor = (pct) => {
    const t = Math.max(0, Math.min(1, (pct || 0) / 10)); // Escala de 0% a 10% de atrasos sobre el total
    // Interpolación sencilla entre #e8f0ff (muy claro) y #0b5bd3 (intenso)
    const lerp = (a, b, k) => Math.round(a + (b - a) * k);
    const c0 = { r: 232, g: 240, b: 255 }; // #e8f0ff
    const c1 = { r: 11,  g: 91,  b: 211 }; // #0b5bd3
    const r = lerp(c0.r, c1.r, t);
    const g = lerp(c0.g, c1.g, t);
    const b = lerp(c0.b, c1.b, t);
    const bg = `rgb(${r}, ${g}, ${b})`;
    // Texto oscuro en fondos claros, claro en fondos intensos
    const luminance = (0.2126*(r/255) + 0.7152*(g/255) + 0.0722*(b/255));
    const fg = luminance > 0.6 ? '#111827' : '#ffffff';
    return { bg, fg };
  };

   const Legend = () => (
    <div className="mt-2 mb-3 text-xs">
      <div className="flex items-center gap-2">
        <span>Menos atrasos</span>
        <div className="h-3 w-48 rounded"
             style={{ background: 'linear-gradient(to right, #e8f0ff, #0b5bd3)' }} />
        <span>Más atrasos</span>
      </div>
      <div className="text-[10px] text-gray-500 mt-1">Escala de color basada en el % de atrasos sobre la plantilla total.</div>
    </div>
  );

    const fmtHeaderRange = () => {
      const yearStart = startOfISOYear(isoYear);
      const yearEnd = endOfISOYear(isoYear);
      return `${fmtISO(yearStart)} → ${fmtISO(yearEnd)}`;
    };
  /* ============ Render ============ */

   const dayLabels = ['Lunes','Martes','Miércoles','Jueves','Viernes'];

  /* ========= Ajuste automático para encajar 52 columnas sin scroll ========= */
  // Calcula el ancho de celda (cuadrada) según el ancho del contenedor.
  // Deja un margen fijo para la columna de "Día" y paddings.
  const containerRef = useRef(null);
  const [cellSize, setCellSize] = useState(16); // px, valor por defecto
  const [rotateHeaders, setRotateHeaders] = useState(false);
  const [headerHeight, setHeaderHeight] = useState(20);
  const [showBreakdown, setShowBreakdown] = useState(false);

  useEffect(() => {
    if (!containerRef.current) return;
    const el = containerRef.current;
    const ro = new ResizeObserver(() => {
      const total = el.clientWidth || 0;
      const yLabelCol = 72;        // ancho reservado para la etiqueta "Día"
      const padding = 24;          // margen interno aprox.
      const available = Math.max(0, total - yLabelCol - padding);
      // 52 columnas, sumamos 2px por bordes/espacios
      const ideal = Math.floor(available / 52);
      // límite inferior para que siga siendo clickable/legible
      const clamped = Math.max(12, Math.min(22, ideal));
      setCellSize(clamped);
      const shouldRotate = clamped <= 18; // si hay poco espacio, rotamos
      setRotateHeaders(shouldRotate);
      setHeaderHeight(shouldRotate ? clamped + 10 : 20);
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
    // Fechas que aparecen en el dataset (haya o no presencia real)
  // Sirve para pintar en GRIS los días sin marcas válidas (feriados/libres/vacaciones/excluidos).
  const datesWithAny = useMemo(() => {
    const s = new Set();
    for (const it of dataSource || []) {
      const { date: d } = getRowDate(it);
      if (!d) continue;
      s.add(fmtISO(d));
    }
    return s;
  }, [dataSource]);

  return (
     <div className="bg-white rounded-xl shadow p-4 relative">
      {/* Modal de Desglose */}
      {showBreakdown && (
        <div className="absolute inset-0 bg-white bg-opacity-95 z-10 flex flex-col p-4 rounded-xl border shadow-lg">
          <div className="flex items-center justify-between mb-2">
            <h4 className="font-bold text-gray-800">Desglose de Plantilla (L-V)</h4>
            <button 
              onClick={() => setShowBreakdown(false)}
              className="text-gray-500 hover:text-gray-800 text-xl"
            >
              &times;
            </button>
          </div>
          <div className="overflow-y-auto text-sm">
            <table className="w-full text-left">
              <thead>
                <tr className="border-b">
                  <th className="py-1 font-semibold">Negocio</th>
                  <th className="py-1 font-semibold text-right">Empleados</th>
                </tr>
              </thead>
              <tbody>
                {employeeBreakdown.map(([negocio, count]) => (
                  <tr key={negocio} className="border-b border-gray-200">
                    <td className="py-1">{negocio}</td>
                    <td className="py-1 text-right font-mono">{count}</td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr className="font-bold border-t-2 border-gray-300">
                  <td className="py-1 pt-2">Total Calculado</td>
                  <td className="py-1 pt-2 text-right font-mono">
                    {trueTotalEmpleados}
                  </td>
                </tr>
              </tfoot>
            </table>
          </div>
          <div className="text-xs text-gray-600 mt-3 p-2 bg-gray-100 rounded">
            <strong>Nota:</strong> Este total solo considera empleados con registros en días laborales (Lunes a Viernes), excluyendo días libres o festivos.
          </div>
        </div>
      )}

      <div className="flex items-center justify-between mb-2">
        <div className="flex items-center gap-2">
          <h3 className="font-semibold text-sm">{title}</h3>
          <button 
            onClick={() => setShowBreakdown(true)}
            className="text-gray-400 hover:text-blue-600"
            title="Ver desglose de la plantilla por negocio"
          >
            <FiInfo />
          </button>
        </div>
        <div className="text-xs text-gray-500">{fmtHeaderRange()}</div>
      </div>

           {/* Contenedor calcula tamaño y mostramos SOLO el cuerpo (encabezados van ABAJO) */}
      <div ref={containerRef} className="overflow-hidden">
        <table className="border-collapse w-full">
          <tbody>
            {dayLabels.map((dia, dIdx) => (
              <tr key={dia}>
                <td className="pr-2 py-1 text-xs w-[72px]">{dia}</td>
                {weeks.map((week, wIdx) => {
                  const cell = week[dIdx];
                  
                    // Gris si el día no tiene ninguna marca válida (n===0) o si esa fecha ni aparece en el dataset
                 const k = fmtISO(cell.date);
                 const isGrey = cell.n === 0 || !datesWithAny.has(k); // Gris si no hubo llegadas reales
                 const { bg, fg } = isGrey
                   ? { bg: '#e5e7eb', fg: '#6b7280' } // gris Tailwind: bg-gray-200 / text-gray-500
                   : getLateColor(cell.latePct);
                  return (
                    <td
                      key={wIdx}
                     className="text-[10px] text-center align-middle rounded-[2px]"
                     style={{
                       backgroundColor: bg,
                       color: fg,
                       width: cellSize,
                       minWidth: cellSize,
                       height: cellSize
                     }}
                      title={`${isGrey ? 'Día sin llegadas registradas · ' : ''}% Atrasos s/ Total: ${cell.latePct.toFixed(2)}% · Atrasos=${cell.lateCount} · Plantilla=${trueTotalEmpleados} · ${fmtISO(cell.date)}`}
                    >
                      {cell.lateCount}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {/* Encabezados de SEMANAS ABAJO para que el usuario los vea en la base del eje X */}
      <div className="mt-1">
        <table className="border-collapse w-full">
          <tbody>
            <tr>
              <td className="text-xs text-left pr-2 py-1 w-[72px] text-gray-500">Semanas</td>
              {Array.from({ length: 52 }, (_, i) => (
                <td
                  key={i}
                  className="px-0 text-[10px] text-center align-top"
                  style={{ width: cellSize, minWidth: cellSize, height: headerHeight }}
                  title={`Semana ${i + 1}`}
                >
                  <div
                    style={{
                      display: 'inline-block',
                      transform: rotateHeaders ? 'rotate(-90deg)' : 'none',
                      transformOrigin: 'center',
                      whiteSpace: 'nowrap',
                      lineHeight: 1
                    }}
                  >
                    {rotateHeaders ? `S${i + 1}` : `${i + 1}`}
                  </div>
                </td>
              ))}
            </tr>
          </tbody>
        </table>
      </div>
      <Legend />
      <div className="text-[10px] text-gray-500 mt-1">
        Encabezado numérico: <strong>Sn</strong> = <strong>Semana n</strong>.
        <span className="ml-3 inline-flex items-center gap-1">
          <span className="inline-block w-3 h-3 rounded-sm" style={{ background:'#e5e7eb' }} />
          Gris: día sin marcas válidas (feriados, vacaciones o excluidos por horario).
        </span>
      </div>
    </div>
  );
}
