// features/puntualidad/analysis/analyzeWorkerData.js
export default function analyzeWorkerData(workerData = [], configTardios = {}) {
  if (!Array.isArray(workerData) || workerData.length === 0) return null;

  const cfg = {
    tipo: configTardios?.tipo || "porcentaje",
    porcentaje_minimo: Number(configTardios?.porcentaje_minimo ?? 20),
    umbral_tardios_mes: Number(configTardios?.umbral_tardios_mes ?? 4),
  };

  const esTrabajadorTardio = (diasTarde, totalDiasLaborales) => {
    if (cfg.tipo === "umbral_mensual") return diasTarde >= cfg.umbral_tardios_mes;
    const p = totalDiasLaborales > 0 ? (diasTarde / totalDiasLaborales) * 100 : 0;
    return p >= cfg.porcentaje_minimo;
  };

  const convertirDiaCompleto = (abrev) => {
    const map = {
      LU: "LUNES", MA: "MARTES", MI: "MIÉRCOLES", JU: "JUEVES",
      VI: "VIERNES", SA: "SÁBADO", DO: "DOMINGO",
      LUNES: "LUNES", MARTES: "MARTES", MIERCOLES: "MIÉRCOLES", "MIÉRCOLES": "MIÉRCOLES",
      JUEVES: "JUEVES", VIERNES: "VIERNES", SABADO: "SÁBADO", "SÁBADO": "SÁBADO", DOMINGO: "DOMINGO",
    };
    const key = (abrev || "").toString().toUpperCase().trim();
    return map[key] || key;
  };

  const worker = workerData[0];

  // Clasificación de días
  const diasLaborales = [];
  const diasExtras = [];
  const diasLibres = [];
  const diasAusentes = [];
  const diasFeriados = [];

  workerData.forEach((day) => {
    // Detectar feriado por campos comunes
    const esFeriadoPorCampos =
      day.es_feriado === true || day.es_feriado === 1 || day.es_feriado === "1" ||
      day.CONT_DIA_FESTIVO === "1" || day.CONT_DIA_FESTIVO === 1 ||
      day.CONT_DIA_FERIADO_LEGAL === "1" || day.CONT_DIA_FERIADO_LEGAL === 1 ||
      (day.observaciones && day.observaciones.toLowerCase().includes("feriado")) ||
      (day.tipo_dia && day.tipo_dia.toLowerCase().includes("feriado")) ||
      (day.JUSTIFICACION_TIPO && day.JUSTIFICACION_TIPO.toLowerCase().includes("feriado")) ||
      (day.JUSTIFICACION_NOMBRE && day.JUSTIFICACION_NOMBRE.toLowerCase().includes("feriado"));

    // (Opcional) feriados por fechas conocidas – puedes ajustar o quitar
    const esFeriadoPorFecha = false;

    const esFeriado = esFeriadoPorCampos || esFeriadoPorFecha;
    if (esFeriado) { diasFeriados.push(day); return; }

    const esLibre =
      day.horario_progr_entrada === "LIBRE" ||
      day.horario_progr_entrada === "libre" ||
      (day.horario_progr_entrada && String(day.horario_progr_entrada).toLowerCase().includes("libre"));

    const tieneHorarioProgramado =
      day.horario_progr_entrada && day.horario_progr_salida &&
      day.horario_progr_entrada !== "" && day.horario_progr_salida !== "" &&
      day.horario_progr_entrada !== "N/A" && day.horario_progr_salida !== "N/A";

    const trabajoReal =
      day.horario_real_entrada && day.horario_real_salida &&
      day.horario_real_entrada !== "" && day.horario_real_salida !== "" &&
      day.horario_real_entrada !== "N/A" && day.horario_real_salida !== "N/A";

    if (esLibre) {
      if (trabajoReal) diasExtras.push(day); else diasLibres.push(day);
    } else if (tieneHorarioProgramado) {
      if (trabajoReal) diasLaborales.push(day); else diasAusentes.push(day);
    }
  });

  // Conteos de puntualidad (solo días laborales)
  const diasTempranos = diasLaborales.filter(d => d.llego_temprano_entrada).length;
  const diasPuntuales = diasLaborales.filter(d =>
    !d.llego_temprano_entrada && d.minutos_tarde_entrada === 0 && d.horario_real_entrada
  ).length;
  const diasTarde = diasLaborales.filter(d => d.minutos_tarde_entrada > 0).length;
  const totalDiasExtras = diasExtras.length;

  // Retrasos (minutos)
  const retrasos = diasLaborales.filter(d => d.minutos_tarde_entrada > 0).map(d => d.minutos_tarde_entrada);
  const totalMinutosTarde = retrasos.reduce((a, b) => a + b, 0);
  const promedioMinutosTarde = retrasos.length ? totalMinutosTarde / retrasos.length : 0;
  const peorRetraso = retrasos.length ? Math.max(...retrasos) : 0;

  // Llegadas tempranas (minutos en negativo/absoluto)
  const llegadasTempranas = diasLaborales
    .filter(d => d.llego_temprano_entrada)
    .map(d => Math.abs(d.minutos_tarde_entrada || 0));
  const promedioMinutosTemprano = llegadasTempranas.length
    ? llegadasTempranas.reduce((a, b) => a + b, 0) / llegadasTempranas.length
    : 0;

  // Por día de la semana (incluye extras/feriados/ausentes para contexto)
  const porDiaSemana = {};
  [...diasLaborales, ...diasExtras, ...diasFeriados, ...diasAusentes].forEach((day) => {
    const dia = convertirDiaCompleto(day.dia_semana);
    porDiaSemana[dia] ||= { total: 0, temprano: 0, puntual: 0, tarde: 0, extra: 0, feriado: 0, ausente: 0 };
    porDiaSemana[dia].total++;

    if (diasFeriados.includes(day)) porDiaSemana[dia].feriado++;
    else if (diasAusentes.includes(day)) porDiaSemana[dia].ausente++;
    else if (diasExtras.includes(day)) porDiaSemana[dia].extra++;
    else if (diasLaborales.includes(day)) {
      if (day.llego_temprano_entrada) porDiaSemana[dia].temprano++;
      else if (day.minutos_tarde_entrada > 0) porDiaSemana[dia].tarde++;
      else if (day.horario_real_entrada) porDiaSemana[dia].puntual++;
    }
  });

  // Tendencia (segunda mitad - primera mitad en días tardíos)
  const ordenados = [...diasLaborales].sort((a, b) => new Date(a.fecha) - new Date(b.fecha));
  const mitad = Math.floor(ordenados.length / 2);
  const t1 = ordenados.slice(0, mitad).filter(d => d.minutos_tarde_entrada > 0).length;
  const t2 = ordenados.slice(mitad).filter(d => d.minutos_tarde_entrada > 0).length;
  const tendencia = t2 - t1;

  // Historial diario para gráfico (laborales + extras)
  const historialDiario = [...diasLaborales, ...diasExtras]
    .sort((a, b) => new Date(a.fecha) - new Date(b.fecha))
    .map(day => {
      const esExtra = diasExtras.includes(day);
      let estado = "puntual";
      let minutos = 0;

      if (esExtra) {
        estado = "extra";
      } else if (day.llego_temprano_entrada) {
        estado = "temprano";
        minutos = -(Math.abs(day.minutos_tarde_entrada || 0));
      } else if (day.minutos_tarde_entrada > 0) {
        estado = "tarde";
        minutos = day.minutos_tarde_entrada;
      }

      return {
        fecha: day.fecha,
        estado,
        minutos,
        diaSemana: day.dia_semana,
        esExtra,
        horarioProgramado: { entrada: day.horario_progr_entrada || "-", salida: day.horario_progr_salida || "-" },
        horarioReal: { entrada: day.horario_real_entrada || "-", salida: day.horario_real_salida || "-" },
      };
    });

  // Porcentajes
  const pctPuntualidad = diasLaborales.length
    ? ((diasTempranos + diasPuntuales) / diasLaborales.length * 100).toFixed(1)
    : 0;

  const pctTarde = (cfg.tipo === "umbral_mensual")
    ? (esTrabajadorTardio(diasTarde, diasLaborales.length)
        ? `${diasTarde}/${cfg.umbral_tardios_mes}+ (Tardío)`
        : `${diasTarde}/${cfg.umbral_tardios_mes}+ (OK)`)
    : (diasLaborales.length ? (diasTarde / diasLaborales.length * 100).toFixed(1) : 0);

  return {
    // Identificación
    nombre: worker.nombre,
    rut: worker.rut,
    centroCosto: worker.centro_costo,

    // Totales
    totalDias: diasLaborales.length,
    totalDiasCompletos: workerData.length,
    totalDiasProgramados: diasLaborales.length + diasAusentes.length,

    // Conteos
    diasTempranos,
    diasPuntuales,
    diasTarde,
    diasExtras: totalDiasExtras,
    diasAusentes: diasAusentes.length,
    diasFeriados: diasFeriados.length,

    // KPIs individuales
    porcentajePuntualidad: pctPuntualidad,
    porcentajeTarde: pctTarde,
    totalMinutosTarde,
    promedioMinutosTarde: Number.isFinite(promedioMinutosTarde) ? promedioMinutosTarde.toFixed(1) : "0.0",
    peorRetraso,
    promedioMinutosTemprano: Number.isFinite(promedioMinutosTemprano) ? promedioMinutosTemprano.toFixed(1) : "0.0",

    // Distribuciones y tendencia
    porDiaSemana,
    tendencia,
    tendenciaTexto: tendencia > 0 ? "Empeorando" : tendencia < 0 ? "Mejorando" : "Estable",

    // Serie para gráfico
    historialDiario,
  };
}
