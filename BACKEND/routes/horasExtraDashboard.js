const path = require('path');
const express = require('express');
const router = express.Router();
const {
  getPermanenciaAutorizadaTotal,
  getPermanenciaAutorizadaPorNegocio,
} = require(path.join(__dirname, '../src/services/permanenciaAutorizada.service'));
const { getHorasExtraPermanenciaAnual } = require(path.join(__dirname, '../src/services/horasExtraPermanenciaAnual.service.cjs'));

// Parsear "YYYY-MM-DD" o "DD-MM-YYYY" como fecha LOCAL (00:00)
function parseDateLocal(str) {
  if (!str) return null;
  const parts = String(str).split('-').map(Number);
  let y, m, d;
  if (parts[0] > 31) {         // YYYY-MM-DD
    [y, m, d] = parts;
  } else {                     // DD-MM-YYYY
    [d, m, y] = parts;
  }
  return new Date(y, m - 1, d); // local time
}


// Parsear "YYYY-MM-DD" o "DD-MM-YYYY" como fecha LOCAL (00:00)
function parseDateLocal(str) {
  if (!str) return null;
  const parts = String(str).split('-').map(Number);
  let y, m, d;
  if (parts[0] > 31) {         // YYYY-MM-DD
    [y, m, d] = parts;
  } else {                     // DD-MM-YYYY
    [d, m, y] = parts;
  }
  return new Date(y, m - 1, d); // local time
}

const fmt = (d) =>
  [d.getFullYear(), String(d.getMonth() + 1).padStart(2, '0'), String(d.getDate()).padStart(2, '0')].join('-');

// Utilidad para armar el dataset de la torta
function buildPieData(porNegocio, topN = 8, includeOthers = true) {
  // porNegocio: [{ name, value }, ...]
  const sorted = [...porNegocio].sort(
    (a, b) => b.value - a.value
  );

  const total = sorted.reduce((s, x) => s + (x.value || 0), 0);

  let head = sorted.slice(0, topN);
  if (includeOthers && sorted.length > topN) {
    const tailSum = sorted
      .slice(topN)
      .reduce((s, x) => s + (x.value || 0), 0);
    if (tailSum > 0) head = [...head, { name: "Materias Primas", value: tailSum }];
  }

  const withPct = head.map((x) => ({
    name: x.name,
    value: x.value,
    porcentaje: total > 0 ? parseFloat((x.value / total).toFixed(3)) : 0, // Redondear a 3 decimales para precisión
  }));

  // Ajustar para que la suma de porcentajes sea 100%
  const sumPct = withPct.reduce((s, x) => s + x.porcentaje, 0);
  if (sumPct !== 1 && withPct.length > 0) {
    const diff = 1 - sumPct;
    // Encontrar el elemento con el mayor porcentaje para ajustar
    let maxPctItem = withPct[0];
    for (let i = 1; i < withPct.length; i++) {
      if (withPct[i].porcentaje > maxPctItem.porcentaje) {
        maxPctItem = withPct[i];
      }
    }
    maxPctItem.porcentaje = parseFloat((maxPctItem.porcentaje + diff).toFixed(3));
  }

  return { total, data: withPct };
}

router.get("/horas-extra/dashboard", async (req, res) => {
  try {
    const today = new Date();
    const defaultFechaInicio = new Date(today.getFullYear(), 0, 1).toISOString().split('T')[0]; // 1 de enero del año actual
    const defaultFechaFin = today.toISOString().split('T')[0]; // Hoy

    const { fechaInicio, fechaFin, negocio, unidadProd, tipoCeco } = req.query;

    // Normaliza 'cecos' desde array repetido o CSV
    const rawCecos = req.query.cecos;
    const cecos = Array.isArray(rawCecos)
      ? rawCecos
      : (rawCecos ? String(rawCecos).split(',') : []);

    const filters = {
      fechaInicio: fechaInicio || defaultFechaInicio,
      fechaFin: fechaFin || defaultFechaFin,
      negocio,
      unidadProd,
      tipoCeco,
      cecos: cecos.map(c => String(c).trim()).filter(Boolean),
      incluirFinesDeSemana: req.query.incluirFinesDeSemana === 'true',
    };

    // Calcular fechas para el mes anterior
    // Determinar el último mes completo dentro del rango de filtros
    const currentFilterEndDate = parseDateLocal(fechaFin || defaultFechaFin);
    const lastDayOfCurrentMonth = new Date(
      currentFilterEndDate.getFullYear(),
      currentFilterEndDate.getMonth() + 1,
      0
    );

    // Si la fecha de fin del filtro es el último día del mes, ese es el mes actual
    // Si no, el mes actual es el mes anterior al de la fecha de fin del filtro
    let mesActualEndDate;
    if (currentFilterEndDate.getDate() === lastDayOfCurrentMonth.getDate()) {
      mesActualEndDate = currentFilterEndDate;
    } else {
      mesActualEndDate = new Date(currentFilterEndDate.getFullYear(), currentFilterEndDate.getMonth(), 0); // Último día del mes anterior
    }
    const mesActualStartDate = new Date(mesActualEndDate.getFullYear(), mesActualEndDate.getMonth(), 1);

    // Calcular el mes previo
    const mesPrevioEndDate = new Date(mesActualStartDate);
    mesPrevioEndDate.setDate(0); // Último día del mes anterior al mesActual
    const mesPrevioStartDate = new Date(mesPrevioEndDate.getFullYear(), mesPrevioEndDate.getMonth(), 1);

    const filtersMesActual = {
      ...filters,
      fechaInicio: fmt(mesActualStartDate),
      fechaFin: fmt(mesActualEndDate),
    };

    const filtersMesPrevio = {
      ...filters,
      fechaInicio: fmt(mesPrevioStartDate),
      fechaFin: fmt(mesPrevioEndDate),
    };


    // Parámetros para la torta
    const topN = Number(req.query.topN || 8);
    const includeOthers = req.query.includeOthers !== "false"; // por defecto true

    const [{ he_aut }, { he_aut: he_aut_mes_actual }, { he_aut: he_aut_mes_previo }, permAutPorNegocio] = await Promise.all([
      getPermanenciaAutorizadaTotal(filters), // Total de horas extra para el rango de filtros actual
      getPermanenciaAutorizadaTotal(filtersMesActual), // Horas extra del mes actual para el delta
      getPermanenciaAutorizadaTotal(filtersMesPrevio), // Horas extra del mes previo para el delta
      getPermanenciaAutorizadaPorNegocio(filters),  // [{ name, value }]
    ]);

    // Calcular deltaAbs y deltaPct según las nuevas especificaciones
    const totalActual = he_aut_mes_actual;
    const totalPrevio = he_aut_mes_previo;


    let deltaAbs = 0;
    let deltaPct = null;
    let deltaLabel = '';

    if (totalPrevio > 0) {
      deltaAbs = totalActual - totalPrevio;
      deltaPct = (deltaAbs / totalPrevio) * 100;
      // Limitar el delta porcentual a un máximo de 100% de aumento o 100% de disminución
      if (deltaPct > 100) deltaPct = 100;
      if (deltaPct < -100) deltaPct = -100;
    } else if (totalActual > 0) {
      deltaAbs = totalActual;
      deltaPct = 100; // Si el mes previo fue 0 y el actual es > 0, es un aumento del 100%
    } else {
      // Ambos son 0, no hay delta
      deltaAbs = 0;
      deltaPct = 0;
    }


    // Formatear la etiqueta de comparación
    const monthNames = ["Ene", "Feb", "Mar", "Abr", "May", "Jun", "Jul", "Ago", "Sep", "Oct", "Nov", "Dic"];
    const mesActualLabel = `${monthNames[mesActualEndDate.getMonth()]}-${mesActualEndDate.getFullYear()}`;
    const mesPrevioLabel = `${monthNames[mesPrevioEndDate.getMonth()]}-${mesPrevioEndDate.getFullYear()}`;
    deltaLabel = `${mesActualLabel} vs ${mesPrevioLabel}`;

    const { total, data: pieData } = buildPieData(permAutPorNegocio, topN, includeOthers);

    // Compatibilidad con front antiguo: duplicar llaves
    // Compatibilidad con front antiguo: duplicar llaves
    // topNegociosLegacy ahora usa los datos del pie para incluir "Materias Primas"
    const topNegociosLegacy = pieData.map(x => ({
      negocio: x.name,
      permanenciaAutorizadaHoras: x.value,
      name: x.name,
      value: x.value,
    }));
    const pieItemsLegacy = pieData.map(x => ({
      negocio: x.name,
      permanenciaAutorizadaHoras: x.value,
      porcentaje: x.porcentaje,
      name: x.name,
      value: x.value,
    }));

    res.json({
      absolutos: {
        horasExtraAut: Number(he_aut.toFixed(1)), // Este es el total para el rango de filtros
        deltaMesAnterior: Number(deltaAbs.toFixed(1)),
        deltaPorcentaje: deltaPct !== null ? Number(deltaPct.toFixed(1)) : null,
        deltaLabel: deltaLabel,
      },
      meses: {
        totalActual: Number(totalActual.toFixed(1)),
        totalAnterior: Number(totalPrevio.toFixed(1)),
        mesActualNombre: mesActualLabel,
        mesAnteriorNombre: mesPrevioLabel,
      },
      // ahora sirve para ambos formatos
      topNegocios: topNegociosLegacy,
      pieData: {
        totalBase: total,
        items: pieItemsLegacy,
      },
      kpis: { heAut_pct: 0 },
    });
  } catch (err) {
    console.error("Error al obtener datos del dashboard de horas extra:", err);
    res.status(500).json({ error: "Error al obtener datos del dashboard" });
  }
});

router.get("/horas-extra/permanencia-anual", async (req, res) => {
  try {
    const today = new Date();
    const defaultFechaInicio = new Date(today.getFullYear(), 0, 1).toISOString().split('T')[0];
    const defaultFechaFin = today.toISOString().split('T')[0];

    const { fechaInicio, fechaFin, negocio } = req.query;

    const rawCecos = req.query.cecos;
    const cecos = Array.isArray(rawCecos)
      ? rawCecos
      : (rawCecos ? String(rawCecos).split(',') : []);

    const incluirFinesDeSemana = req.query.incluirFinesDeSemana === 'true';

    const data = await getHorasExtraPermanenciaAnual(
      fechaInicio || defaultFechaInicio,
      fechaFin || defaultFechaFin,
      negocio,
      cecos.map(c => String(c).trim()).filter(Boolean),
      incluirFinesDeSemana
    );

    res.json(data);
  } catch (err) {
    console.error("Error fetching horas extra y permanencia anual data:", err);
    res.status(500).json({ error: "Error al obtener datos de horas extra y permanencia anual" });
  }
});

module.exports = router;