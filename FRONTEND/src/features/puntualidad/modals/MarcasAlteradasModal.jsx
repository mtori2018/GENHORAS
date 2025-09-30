import React, { useMemo, useEffect, useState } from "react"
import { FiX, FiAlertTriangle, FiUsers, FiChevronDown, FiChevronLeft, FiChevronRight } from "react-icons/fi";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  Cell,
} from "recharts";

export default function MarcasAlteradasModal({ isOpen, onClose, data }) {
  if (!isOpen) return null;

  const {
    soloEntrada = 0,
    soloSalida = 0,
    // preferimos listas completas; caemos a top* si vinieran con esos nombres
    soloEntradaRegistros = [],
    soloSalidaRegistros = [],
    topSoloEntrada = [],
    topSoloSalida = [],
  } = data || {};

  const startsWithAt = (v) => (v == null ? false : String(v).trim().startsWith("@"));

  // Normaliza filas → {id, nombre, fecha, entrada, salida, estado}
  const normalize = (rows = []) =>
    (Array.isArray(rows) ? rows : []).map((r, i) => ({
      id:
        r.userId ||
        r.rut ||
        r.RUT ||
        `${r.nombre || r.NOMBRE_COMPLETO || "—"}#${i}`,
      nombre: r.nombre || r.NOMBRE_COMPLETO || "—",
      fecha: r.fecha || r.FECHA || r.dia || r.DIA || "—",
      entrada:
        r.entrada ||
        r.HORARIO_REAL_ENTRADA ||
        r.HORA_REAL_ENTRADA ||
        r.ENTRADA ||
        "—",
      salida:
        r.salida ||
        r.HORARIO_REAL_SALIDA ||
        r.HORA_REAL_SALIDA ||
        r.SALIDA ||
        "—",
      estado: r.estado_dia || "—",
      // Campos adicionales para info del trabajador
      centro_costo: r.centro_costo ?? r.DESC_CENTRO_COSTO ?? null,
      area: r.area ?? r.AREA ?? null,
      gerencia: r.gerencia ?? r.GERENCIA ?? null,
      jerarquia: r.jerarquia ?? r.JERARQUIA ?? null,
      negocio: r.negocio ?? r.NEGOCIO ?? null,
      unidad: r.unidad ?? r.UNIDAD ?? null,
    }));

  // SOLO_SALIDA = entrada ajustada (@)
  // Listas AJUSTADAS que alimentan gráficos/tablas principales
 const entradaAjustadaRows = useMemo(
   () => normalize((data?.rowsEntradaAjustada || data?.topSoloSalida || []).slice()),
   [data]
 );
 const salidaAjustadaRows = useMemo(
   () => normalize((data?.rowsSalidaAjustada  || data?.topSoloEntrada || []).slice()),
   [data]
 );

 // Pendientes (NO regularizados): solo se muestran en su sección, no en gráficos
 const pendFaltaEntradaRows = useMemo(
   () => normalize((data?.pendientesFaltaEntrada || []).slice()),
   [data]
 );
 const pendFaltaSalidaRows = useMemo(
   () => normalize((data?.pendientesFaltaSalida  || []).slice()),
   [data]
 );

 const total = entradaAjustadaRows.length + salidaAjustadaRows.length;
 const totalPersonas = useMemo(() => {
   const nombres = new Set();
   entradaAjustadaRows.forEach(r => nombres.add(r.nombre));
   salidaAjustadaRows.forEach(r => nombres.add(r.nombre));
   return nombres.size;
 }, [entradaAjustadaRows, salidaAjustadaRows]);


  // Build top (cuenta TODAS las ocurrencias)
 const buildTop = (rows) => {
  const m = new Map();
  for (const r of rows) {
    const key = String(r.nombre || "—").trim().toUpperCase();
    if (!m.has(key)) {
      // Guardamos el registro completo la primera vez
      m.set(key, { ...r, count: 1 });
    } else {
      // Si ya existe, actualizamos la info y el contador
      const existing = m.get(key);
      existing.count += 1;
      // Sobrescribir campos si el nuevo registro los tiene y el guardado no
      for (const prop of ['centro_costo', 'area', 'gerencia', 'jerarquia', 'negocio', 'unidad']) {
        if (r[prop] && !existing[prop]) {
          existing[prop] = r[prop];
        }
      }
    }
  }
  // Ordenar por contador descendente y tomar los 10 primeros
  const asc = Array.from(m.values()).sort((a, b) => a.count - b.count);
  return asc.slice(Math.max(0, asc.length - 10));
};

  // Izq: Entrada alterada (proviene de SOLO_SALIDA)
  const topEntradaAlterada = useMemo(() => buildTop(entradaAjustadaRows), [entradaAjustadaRows]);
 const topSalidaAlterada  = useMemo(() => buildTop(salidaAjustadaRows),  [salidaAjustadaRows]);

const TOP_LABEL_MAX = 24;

const shorten = (s) =>
  (s || "—").length > TOP_LABEL_MAX
    ? (s || "—").slice(0, TOP_LABEL_MAX - 1) + "…"
    : (s || "—");

// transformamos a [{ nombreKey, nombre, count }]
const toChartData = (items) => {
  const arr = items.map((d) => ({
    // Mantenemos todos los datos del trabajador que vienen de buildTop
    ...d,
    nombreKey: String(d.nombre || "—").trim().toUpperCase(),
    nombre: (d.nombre || "—").trim(),
    count: d.count,
  }));
  // mapa para formatear ticks
  const labelMap = Object.fromEntries(arr.map((d) => [d.nombreKey, shorten(d.nombre)]));
  // mapa para tooltip con nombre completo
  const fullMap = Object.fromEntries(arr.map((d) => [d.nombreKey, d.nombre]));
  return { arr, labelMap, fullMap };
};

const { arr: dataEntrada, labelMap: labelsEntrada, fullMap: fullEntrada } =
  useMemo(() => toChartData(topEntradaAlterada), [topEntradaAlterada]);
const { arr: dataSalida, labelMap: labelsSalida, fullMap: fullSalida } =
  useMemo(() => toChartData(topSalidaAlterada), [topSalidaAlterada]);

// --- Lógica para el gráfico de Ambas Marcas ---
const buildTopAmbasMarcas = (entradas, salidas) => {
  const nombresEntrada = new Set(entradas.map(r => String(r.nombre || "—").trim().toUpperCase()));
  const nombresSalida = new Set(salidas.map(r => String(r.nombre || "—").trim().toUpperCase()));
  
  const nombresComunes = [...nombresEntrada].filter(nombre => nombresSalida.has(nombre));
  
  const m = new Map();
  [...entradas, ...salidas].forEach(r => {
    const key = String(r.nombre || "—").trim().toUpperCase();
    if (nombresComunes.includes(key)) {
      if (!m.has(key)) {
        m.set(key, { ...r, count: 0 });
      }
      m.get(key).count += 1;
    }
  });

  const asc = Array.from(m.values()).sort((a, b) => a.count - b.count);
  return asc.slice(Math.max(0, asc.length - 10));
};

const topAmbasMarcas = useMemo(() => buildTopAmbasMarcas(entradaAjustadaRows, salidaAjustadaRows), [entradaAjustadaRows, salidaAjustadaRows]);
const { arr: dataAmbas, labelMap: labelsAmbas, fullMap: fullAmbas } =
  useMemo(() => toChartData(topAmbasMarcas), [topAmbasMarcas]);

 // --- Lógica para la tabla detallada con paginación ---
 const allAdjustedRows = useMemo(() => {
    const combined = [...entradaAjustadaRows, ...salidaAjustadaRows];
    // Ordenar por fecha descendente, luego por nombre
    return combined.sort((a, b) => {
      const dateComp = String(b.fecha || "").localeCompare(String(a.fecha || ""));
      if (dateComp !== 0) return dateComp;
      return String(a.nombre || "").localeCompare(String(b.nombre || ""));
    });
  }, [entradaAjustadaRows, salidaAjustadaRows]);

  const [currentPage, setCurrentPage] = useState(1);
  const ITEMS_PER_PAGE = 20;
  const totalPages = Math.ceil(allAdjustedRows.length / ITEMS_PER_PAGE);

  const paginatedRows = useMemo(() => {
    const startIndex = (currentPage - 1) * ITEMS_PER_PAGE;
    const endIndex = startIndex + ITEMS_PER_PAGE;
    return allAdjustedRows.slice(startIndex, endIndex);
  }, [allAdjustedRows, currentPage]);

  const goToNextPage = () => {
    setCurrentPage((prev) => Math.min(prev + 1, totalPages));
  };

  const goToPreviousPage = () => {
    setCurrentPage((prev) => Math.max(prev - 1, 1));
  };

  // Estado para controlar la visibilidad de la sección de pendientes
  const [isPendientesOpen, setIsPendientesOpen] = useState(true);


  const HourCell = ({ entrada, salida }) => (
    <div className="flex flex-col leading-tight">
      <span className={startsWithAt(entrada) ? "text-red-600 font-semibold" : ""}>
        Entrada: {entrada}
      </span>
      <span className={startsWithAt(salida) ? "text-red-600 font-semibold" : ""}>
        Salida: {salida}
      </span>
    </div>
  );
  // clave estable para agrupar
  const keyFrom = (s) => String(s || "—").trim().toUpperCase();

  // índice: nombreKey -> array de filas normalizadas
  const buildIndex = (rows = []) => {
    const m = new Map();
    for (const r of rows) {
      const k = keyFrom(r.nombre);
      const arr = m.get(k) || [];
      arr.push(r);
      m.set(k, arr);
    }
    return m;
  };

  const idxEntrada = useMemo(() => buildIndex(entradaAjustadaRows), [entradaAjustadaRows]);
  const idxSalida  = useMemo(() => buildIndex(salidaAjustadaRows),  [salidaAjustadaRows]);
  const idxAmbas = useMemo(() => buildIndex([...entradaAjustadaRows, ...salidaAjustadaRows]), [entradaAjustadaRows, salidaAjustadaRows]);
 
   // detalle interactivo (mini-modal)
   const [detail, setDetail] = useState(null);
  const [selectedWorkerInfo, setSelectedWorkerInfo] = useState(null);

  const openDetail = (kind, workerData) => {
    const nombreKey = String(workerData.nombre || "—").trim().toUpperCase();
    let rows = [];
    if (kind === 'entrada') {
      rows = idxEntrada.get(nombreKey) || [];
    } else if (kind === 'salida') {
      rows = idxSalida.get(nombreKey) || [];
    } else if (kind === 'ambas') {
      rows = idxAmbas.get(nombreKey) || [];
    }
    // Usamos el objeto completo del trabajador que viene del gráfico
    setSelectedWorkerInfo(workerData);
    setDetail({ kind, nombreKey, displayName: workerData.nombre, rows });
  };
  const closeDetail = () => {
    setDetail(null);
    setSelectedWorkerInfo(null); // Limpiar al cerrar el detalle
  };
    // --- Responsive helpers (para los CHARTS) ---
  const useMediaQuery = (query) => {
    const [matches, setMatches] = useState(false);
    useEffect(() => {
      if (typeof window === "undefined" || !window.matchMedia) return;
      const mql = window.matchMedia(query);
      setMatches(mql.matches);
      const handler = (e) => setMatches(e.matches);
      if (mql.addEventListener) mql.addEventListener("change", handler);
      else mql.addListener(handler);
      return () => {
        if (mql.removeEventListener) mql.removeEventListener("change", handler);
        else mql.removeListener(handler);
      };
    }, [query]);
    return matches;
  };
  // Breakpoints y medidas para los charts
  const isLg = useMediaQuery("(min-width: 1024px)");
  const axisWidth = isLg ? 220 : 140; // ancho del eje Y (nombres)
  const barSize   = isLg ? 18  : 14;  // grosor de las barras
  const leftMarg  = isLg ? -50  : 8;   // margen izquierdo del chart

  // Altura dinámica de charts según cantidad de barras
   const rowH   = isLg ? 34 : 30;      // ↑ más alto cada barra
  const baseH  = isLg ? 70 : 60;      // ↑ más aire para ejes/leyenda
  const minH   = isLg ? 400 : 300;    // Altura reducida para gráficos más compactos
  const chartHEntrada = Math.max(minH, baseH + (dataEntrada?.length || 0) * rowH);
  const chartHSalida  = Math.max(minH, baseH + (dataSalida?.length  || 0) * rowH);
  const Table = ({ title, subtitle, rows }) => {
  // Agrupar por trabajador (clave estable: nombre en mayúsculas). Si tienes userId en tus filas,
  // puedes usarlo aquí para mayor precisión: const key = r.userId ?? normalize(nombre)
  const groups = useMemo(() => {
    const map = new Map();
    for (const r of rows || []) {
      const key = String(r.nombre || "—").trim().toUpperCase();
      const g = map.get(key) || { key, nombre: (r.nombre || "—").trim(), items: [] };
      g.items.push(r);
      map.set(key, g);
    }
    // orden: más registros primero
    return Array.from(map.values()).sort(
      (a, b) => b.items.length - a.items.length || a.nombre.localeCompare(b.nombre)
    );
  }, [rows]);

  // estado de apertura por grupo
  const [open, setOpen] = React.useState({});
  const toggle = (key) => setOpen((s) => ({ ...s, [key]: !s[key] }));
  
  return (
    <div className="card-rosen p-4">
      {/* Header */}
      <div className="flex items-center justify-between mb-3">
        <div>
          <h3 className="text-lg font-semibold text-rosen-gray">{title}</h3>
          <p className="text-xs text-rosen-gray-500">{subtitle}</p>
        </div>
        <div className="text-2xl text-amber-500">
          <FiAlertTriangle />
        </div>
      </div>

      {/* Lista agrupada */}
      {(!groups || groups.length === 0) ? (
        <div className="text-center text-gray-500 py-6 border rounded-lg">
          Sin registros.
        </div>
      ) : (
        <div className="border rounded-lg divide-y max-h-[400px] overflow-y-auto">
          {groups.map((g) => {
            const isOpen = !!open[g.key];
            // orden interno por fecha desc (ajusta si tu fecha no es YYYY-MM-DD)
            const items = [...g.items].sort((a, b) =>
              String(b.fecha || "").localeCompare(String(a.fecha || ""))
            );

            return (
              <div key={g.key} className="bg-white">
                {/* Fila cabecera del trabajador */}
                <button
                  type="button"
                  onClick={() => toggle(g.key)}
                  className="w-full flex items-center justify-between px-3 py-2 hover:bg-gray-50"
                >
                  <div className="flex items-center gap-2">
                    <span className="font-medium text-rosen-gray-700">{g.nombre}</span>
                    <span className="text-xs bg-gray-100 text-gray-700 rounded-full px-2 py-0.5">
                      {g.items.length} reg.
                    </span>
                  </div>
                  <FiChevronDown
                    className={`transition-transform duration-150 ${isOpen ? "rotate-180" : ""}`}
                  />
                </button>

                {/* Detalle expandible: fechas y horas */}
                {isOpen && (
                  <div className="px-3 pb-3">
                    <div className="overflow-auto border border-gray-200 rounded-lg">
                      <table className="min-w-full text-sm">
                        <thead className="bg-gray-50">
                          <tr className="text-left text-rosen-gray-600">
                            <th className="px-3 py-2">Fecha</th>
                            <th className="px-3 py-2">Hora</th>
                          </tr>
                        </thead>
                        <tbody>
                          {items.map((r, idx) => (
                            <tr
                              key={r.id || `${g.key}-${idx}`}
                              className={idx % 2 === 0 ? "bg-white" : "bg-gray-50"}
                            >
                              <td className="px-3 py-2">{r.fecha || "—"}</td>
                              <td className="px-3 py-2">
                                <HourCell entrada={r.entrada} salida={r.salida} />
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

    return (
    <div className="modal-rosen-overlay">
      <div className="modal-rosen">
        {/* Header */}
        <div className="bg-purple-600 text-white p-6 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <FiAlertTriangle className="text-2xl" />
            <div>
              <h2 className="rosen-title-3 rosen-medium text-white font-inter">Marcas Alteradas</h2>
              <p className="text-white text-sm font-inter flex items-center gap-2">
                Detalle de trabajadores con marcas ajustadas
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="text-white hover:text-rosen-gray-60 transition-colors"
          >
            <FiX className="text-2xl" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6 overflow-y-auto max-h-[calc(95vh-120px)]">
          {/* Resumen */}
          <div className="mb-6 card-rosen p-4 flex items-center justify-around text-center">
            <div className="flex items-center gap-2">
              <FiUsers className="text-xl text-rosen-gray" />
              <div>
                <div className="font-bold text-lg">{total}</div>
                <div className="text-xs text-rosen-gray-600">Total Registros ajustes</div>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <FiUsers className="text-xl text-rosen-gray" />
              <div>
                <div className="font-bold text-lg">{totalPersonas}</div>
                <div className="text-xs text-rosen-gray-600">Total Personas</div>
              </div>
            </div>
            <div>
              <div className="font-bold text-lg">{soloSalida}</div>
              <div className="text-xs text-rosen-gray-600">Registros solo salida</div>
            </div>
            <div>
              <div className="font-bold text-lg">{soloEntrada}</div>
              <div className="text-xs text-rosen-gray-600">Registros solo entrada</div>
            </div>
          </div>
          {/* Gráficos horizontales lado a lado */}
          {/* Charts (izquierda) + Pendientes (derecha con scroll) */}
          <div className="grid grid-cols-1 gap-8 mb-8">

            {/* GRÁFICOS */}
             <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 min-w-0">
             <div className="card-rosen p-4 min-w-0 overflow-hidden lg:col-span-2">
               <h3 className="text-lg font-semibold text-rosen-gray mb-2">Top 10 – Ajustes en Ambas Marcas</h3>
               <p className="text-xs text-rosen-gray-500 mb-3">
                 Trabajadores con ajustes tanto en entradas como en salidas.
               </p>
               <div style={{ height: chartHEntrada }} className="overflow-visible">
                 <ResponsiveContainer width="100%" height="100%">
                   <BarChart
                     data={dataAmbas}
                     layout="vertical"
                     margin={{ top: 6, right: 16, bottom: 16, left: leftMarg }}
                   >
                     <CartesianGrid strokeDasharray="3 3" />
                     <XAxis type="number" allowDecimals={false} tickMargin={8} />
                     <YAxis
                       dataKey="nombreKey"
                       type="category"
                       width={axisWidth}
                       tickMargin={6}
                       tick={{ fontSize: 12 }}
                       tickFormatter={(key) => labelsAmbas[key] || key}
                       reversed
                       interval={0}
                     />
                     <Tooltip
                       formatter={(v) => [v, "Total Ajustes"]}
                       labelFormatter={(key) => fullAmbas[key] || key}
                     />
                     <Legend />
                     <Bar dataKey="count" name="Total Ajustes" fill="#8b5cf6">
                       {dataAmbas.map((d, i) => (
                         <Cell
                           key={`a-${i}`}
                           cursor="pointer"
                           onClick={() => openDetail("ambas", d)}
                         />
                       ))}
                     </Bar>
                   </BarChart>
                 </ResponsiveContainer>
               </div>
             </div>
              {/* Izq: Entrada alterada */}
              <div className="card-rosen p-4 min-w-0 overflow-hidden">
                <h3 className="text-lg font-semibold text-rosen-gray mb-2">Top 10 – Entrada alterada</h3>
                <p className="text-xs text-rosen-gray-500 mb-3">
                  Casos donde se ajustó la <strong>ENTRADA</strong> (registros de <em>solo salida</em>).
                </p>
                <div style={{ height: chartHEntrada }} className="overflow-visible">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart
                      data={dataEntrada}
                      layout="vertical"
                      barCategoryGap="18%"
                      margin={{ top: 6, right: 16, bottom: 16, left: leftMarg }}
                    >
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis type="number" allowDecimals={false} tickMargin={8} />
                      <YAxis
                        dataKey="nombreKey"
                        type="category"
                        width={axisWidth}
                        tickMargin={6}
                        tick={{ fontSize: 12 }}
                        tickFormatter={(key) => labelsEntrada[key] || key}
                        reversed
                        interval={0}
                      />
                      <Tooltip
                        formatter={(v) => [v, "Ajustes"]}
                        labelFormatter={(key) => fullEntrada[key] || key}
                      />
                      <Legend />
                      <Bar dataKey="count" name="Ajustes de entrada" barSize={barSize} fill="#16a34a" stroke="#15803d">
                        {dataEntrada.map((d, i) => (
                          <Cell
                            key={`e-${i}`}
                            cursor="pointer"
                            onClick={() => openDetail("entrada", d)}
                          />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>

              {/* Der: Salida alterada */}
              <div className="card-rosen p-4 min-w-0 overflow-hidden">
                <h3 className="text-lg font-semibold text-rosen-gray mb-2">Top 10 – Salida alterada</h3>
                <p className="text-xs text-rosen-gray-500 mb-3">
                  Casos donde se ajustó la <strong>SALIDA</strong> (registros de <em>solo entrada</em>).
                </p>
                <div style={{ height: chartHSalida }} className="overflow-visible">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart
                      data={dataSalida}
                      layout="vertical"
                      barCategoryGap="18%"
                      margin={{ top: 6, right: 16, bottom: 16, left: leftMarg }}
                    >
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis type="number" allowDecimals={false} tickMargin={8} />
                      <YAxis
                        dataKey="nombreKey"
                        type="category"
                        width={axisWidth}
                        tickMargin={6}
                        tick={{ fontSize: 12 }}
                        tickFormatter={(key) => labelsSalida[key] || key}
                        reversed
                        interval={0}
                      />
                      <Tooltip
                        formatter={(v) => [v, "Ajustes"]}
                        labelFormatter={(key) => fullSalida[key] || key}
                      />
                      <Legend />
                      <Bar dataKey="count" name="Ajustes de salida" barSize={barSize} fill="#dc2626" stroke="#b91c1c">
                        {dataSalida.map((d, i) => (
                          <Cell
                            key={`s-${i}`}
                            cursor="pointer"
                            onClick={() => openDetail("salida", d)}
                          />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </div>

            {/* PENDIENTES DE REGULARIZACIÓN (COLAPSABLE) */}
            <div className="card-rosen p-4">
              <button
                onClick={() => setIsPendientesOpen(!isPendientesOpen)}
                className="w-full flex justify-between items-center text-left"
              >
                <div>
                  <h3 className="text-lg font-semibold text-rosen-gray">
                    Pendientes de regularización
                  </h3>
                  <p className="text-xs text-rosen-gray-500">
                    Casos aún sin ajuste (sin @). No se incluyen en los gráficos.
                  </p>
                </div>
                <FiChevronDown
                  className={`text-2xl text-rosen-gray-500 transition-transform duration-200 ${
                    isPendientesOpen ? "rotate-180" : ""
                  }`}
                />
              </button>

              <div
                className={`transition-all duration-300 ease-in-out overflow-hidden ${
                  isPendientesOpen ? "max-h-[2000px] mt-4" : "max-h-0"
                }`}
              >
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <Table
                    title="Falta ENTRADA"
                    subtitle="Marcaron salida pero aún no tienen entrada registrada"
                    rows={pendFaltaEntradaRows}
                  />
                  <Table
                    title="Falta SALIDA"
                    subtitle="Marcaron entrada pero aún no tienen salida registrada"
                    rows={pendFaltaSalidaRows}
                  />
                </div>
              </div>
            </div>
          </div>
  
          {/* TABLA DETALLADA DE TODAS LAS MARCAS ALTERADAS */}
          <div className="card-rosen p-4 mt-8">
            <h3 className="text-lg font-semibold text-rosen-gray mb-4">
              Detalle de Todas las Marcas Alteradas
            </h3>
            <div className="overflow-x-auto">
              <table className="min-w-full text-sm">
                <thead className="bg-gray-100">
                  <tr className="text-left text-rosen-gray-700">
                    <th className="px-3 py-2 font-medium">Nombre</th>
                    <th className="px-3 py-2 font-medium">Fecha</th>
                    <th className="px-3 py-2 font-medium">Entrada</th>
                    <th className="px-3 py-2 font-medium">Salida</th>
                  </tr>
                </thead>
                <tbody>
                  {paginatedRows.map((r, index) => (
                    <tr key={`${r.id}-${r.fecha}-${index}`} className="border-b hover:bg-gray-50">
                      <td className="px-3 py-2">{r.nombre}</td>
                      <td className="px-3 py-2">{r.fecha}</td>
                      <td className={`px-3 py-2 ${startsWithAt(r.entrada) ? "text-red-600 font-semibold" : ""}`}>
                        {r.entrada}
                      </td>
                      <td className={`px-3 py-2 ${startsWithAt(r.salida) ? "text-red-600 font-semibold" : ""}`}>
                        {r.salida}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {/* Paginación */}
            {totalPages > 1 && (
              <div className="flex items-center justify-between mt-4 text-sm">
                <button
                  onClick={goToPreviousPage}
                  disabled={currentPage === 1}
                  className="flex items-center gap-1 px-3 py-1 rounded-md bg-gray-100 hover:bg-gray-200 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <FiChevronLeft />
                  Anterior
                </button>
                <span>
                  Página <strong>{currentPage}</strong> de <strong>{totalPages}</strong>
                </span>
                <button
                  onClick={goToNextPage}
                  disabled={currentPage === totalPages}
                  className="flex items-center gap-1 px-3 py-1 rounded-md bg-gray-100 hover:bg-gray-200 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  Siguiente
                  <FiChevronRight />
                </button>
              </div>
            )}
          </div>
  
          {/* Mini-modal de detalle por trabajador */}
          {detail && (
            <div className="fixed inset-0 z-[10000] bg-black/40 flex items-center justify-center">
              <div
                className="relative bg-white rounded-2xl shadow-2xl w-[95vw] max-w-2xl max-h-[85vh] overflow-hidden flex flex-col"
                onClick={(e) => e.stopPropagation()}
              >
                <button
                  onClick={() => setDetail(null)}
                  aria-label="Cerrar"
                  className="absolute top-2 right-2 z-20 h-9 w-9 grid place-items-center rounded-full bg-white/90 hover:bg-white shadow"
                >
                  ✕
                </button>
                <div className="sticky top-0 z-10 bg-white/95 backdrop-blur border-b px-5 py-3 pr-12 flex items-center justify-between">
  <div>
    <h4 className="font-semibold text-base">
      {detail?.displayName ?? "Detalle"}
    </h4>
  </div>
</div>
                <div className="flex-1 overflow-y-auto px-5 py-4">
                  {/* Información del trabajador */}
                  {selectedWorkerInfo ? (
                    <div className="mb-4 p-3 bg-gray-50 border rounded-lg">
                      <h5 className="text-sm font-semibold mb-2 text-gray-700">Información del Trabajador</h5>
                      <div className="grid grid-cols-2 gap-x-4 gap-y-1 text-xs">
                        {selectedWorkerInfo.centro_costo && (
                          <div><span className="text-gray-500">• Centro:</span> <span className="font-medium text-gray-800">{selectedWorkerInfo.centro_costo}</span></div>
                        )}
                        {selectedWorkerInfo.area && selectedWorkerInfo.area !== 'No especificado' && (
                          <div><span className="text-gray-500">• Área:</span> <span className="font-medium text-gray-800">{selectedWorkerInfo.area}</span></div>
                        )}
                        {selectedWorkerInfo.gerencia && selectedWorkerInfo.gerencia !== 'No especificado' && (
                          <div><span className="text-gray-500">• Gerencia:</span> <span className="font-medium text-gray-800">{selectedWorkerInfo.gerencia}</span></div>
                        )}
                        {selectedWorkerInfo.jerarquia && selectedWorkerInfo.jerarquia !== 'No especificado' && (
                          <div><span className="text-gray-500">• Jerarquía:</span> <span className="font-medium text-gray-800">{selectedWorkerInfo.jerarquia}</span></div>
                        )}
                        {selectedWorkerInfo.negocio && selectedWorkerInfo.negocio !== 'No especificado' && (
                          <div><span className="text-gray-500">• Negocio:</span> <span className="font-medium text-gray-800">{selectedWorkerInfo.negocio}</span></div>
                        )}
                        {selectedWorkerInfo.unidad && selectedWorkerInfo.unidad !== 'No especificado' && (
                          <div><span className="text-gray-500">• Unidad:</span> <span className="font-medium text-gray-800">{selectedWorkerInfo.unidad}</span></div>
                        )}
                      </div>
                    </div>
                  ) : null}

                  {/* Lista de registros */}
                  {!(detail?.rows?.length) ? (
                    <div className="text-center text-gray-500 py-6">Sin registros.</div>
                  ) : (
                    <ul className="divide-y">
                      {Object.entries(
                        (detail.rows).reduce((acc, d) => {
                          const fecha = d.fecha ?? d.dia ?? "—";
                          if (!acc[fecha]) {
                            acc[fecha] = { entrada: null, salida: null };
                          }
                          if (String(d.entrada).startsWith('@')) acc[fecha].entrada = d.entrada;
                          if (String(d.salida).startsWith('@')) acc[fecha].salida = d.salida;
                          return acc;
                        }, {})
                      ).map(([fecha, marcas], index) => (
                        <li key={`${fecha}-${index}`} className="py-3 text-sm flex items-start justify-between gap-4">
                          <span className="tabular-nums">{fecha}</span>
                          <div className="ml-auto text-right space-y-1">
                            {marcas.entrada && <div>Entrada: {marcas.entrada}</div>}
                            {marcas.salida  && <div className="text-red-600 font-medium">Salida: {marcas.salida}</div>}
                          </div>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </div>
            </div>
          )}
          </div>
        </div>
      </div>
    
  );
}
