const express = require('express');
const router = express.Router();
const oracledb = require('oracledb');
const { getConnection } = require('../config/db');
const myCache = require('../utils/cache');
const centrosDeCostoData = require('../utils/centrosDeCosto');
const { timeToMinutes, minutesToTime } = require('../utils/dataProcessing');
const { toMinutesExpr } = require('../src/repositories/genhoras.repo'); // Importar toMinutesExpr
const { calculatePuntualidadKPI } = require('../utils/puntualidadCalculator'); // Mover importación aquí
const {
    buildPieChartData,
    buildCentroCostoStats,
    buildAreaStats,
    buildNegocioStats,
} = require('../utils/puntualidadAggregator');

// Esta es la función refactorizada
async function getPuntualidadData(filters) {
    const { fetchGenHoras } = require('../src/repositories/genhoras.repo');

    const selectCols = `
        "FECHA_ANALISIS_PLA_FECHA" AS "FECHA",
        "RUT_COMPLETO_TRABAJADOR" AS "RUT",
        "NOMBRE_COMPLETO" AS "NOMBRE_COMPLETO",
        "HORARIO_PROGR_ENTRADA",
        "HORARIO_PROGR_SALIDA",
        "HORARIO_REAL_ENTRADA",
        "HORARIO_REAL_SALIDA",
        CASE 
            WHEN "HORARIO_PROGR_ENTRADA" IS NOT NULL THEN (${toMinutesExpr('"HORARIO_REAL_ENTRADA"')} - ${toMinutesExpr('"HORARIO_PROGR_ENTRADA"')})
            ELSE 0 
        END AS "MINUTOS_TARDE_ENTRADA",
        "COD_CENTRO_COSTO" AS "CENTRO_COSTO",
        "AREA",
        "NOMBRE_EMPRESA" AS "NEGOCIO",
        "JUSTIFICACION_NOMBRE" AS "PERMISO"
    `;

    try {
        const rawData = await fetchGenHoras(filters, { selectCols });
        
        // Mapear los datos para calcular LLEGO_TEMPRANO_ENTRADA
        const processedData = rawData.map(item => {
            const newItem = {};
            for (const key in item) {
                newItem[key.toLowerCase()] = item[key];
            }

            // Formateo robusto y definitivo de la fecha
            if (newItem.fecha) {
                // Convertir a objeto Date si es necesario y obtener solo la parte de la fecha
                const dateObject = new Date(newItem.fecha);
                const year = dateObject.getUTCFullYear();
                const month = String(dateObject.getUTCMonth() + 1).padStart(2, '0');
                const day = String(dateObject.getUTCDate()).padStart(2, '0');
                newItem.fecha = `${year}-${month}-${day}`;
            }

            // Asignar el negocio correcto basado en el centro de costo
            const centroCostoInfo = centrosDeCostoData[newItem.centro_costo];
            if (centroCostoInfo && centroCostoInfo['Nivel 1']) {
                newItem.negocio = centroCostoInfo['Nivel 1'];
            } else {
                newItem.negocio = 'Sin Negocio'; // Valor por defecto si no se encuentra
            }

            return {
                ...newItem,
                nombre: newItem.nombre_completo, // Asegurar que 'nombre' tenga el valor de 'nombre_completo'
                llego_temprano_entrada: newItem.minutos_tarde_entrada < 0,
            };
        });

        return processedData;
    } catch (error) {
        console.error("Error en getPuntualidadData:", error.message, error.stack);
        throw error; // Propagar el error para que el endpoint lo maneje
    }
}

router.get('/puntualidad-agregada', async (req, res) => {
    try {
        const processedRows = await getPuntualidadData(req.query);
        const agregados = {
            pieChartData: buildPieChartData(processedRows, {}),
            centroCostoData: buildCentroCostoStats(processedRows),
            areaData: buildAreaStats(processedRows),
            negocioData: buildNegocioStats(processedRows),
        };
        res.json(agregados);
    } catch (err) {
        console.error("Error en /puntualidad-agregada:", err.message, err.stack);
        res.status(500).json({ error: "Error al obtener datos agregados." });
    }
});

router.get('/analisis-puntualidad', async (req, res) => {
    const { fechaInicio, fechaFin } = req.query;
    if (!fechaInicio || !fechaFin) {
        return res.status(400).json({ error: 'Fechas son requeridas' });
    }

    const cacheKey = `analisis-puntualidad-${JSON.stringify(req.query)}`;
    const cachedData = myCache.get(cacheKey);
    if (cachedData) {
        return res.json(cachedData);
    }

    try {
        const processedRows = await getPuntualidadData(req.query);
        const totalRegistros = Array.isArray(processedRows) ? processedRows.length : 0;
        const registrosConHorarios = Array.isArray(processedRows) ? processedRows.filter(item => item.HORARIO_PROGR_ENTRADA && item.HORARIO_REAL_ENTRADA).length : 0;
        
        const estadisticas = {
            puntualidad_registros: {
                llegaron_temprano: processedRows.filter(item => item.LLEGO_TEMPRANO_ENTRADA).length,
                llegaron_puntuales: processedRows.filter(item => !item.LLEGO_TEMPRANO_ENTRADA && item.MINUTOS_TARDE_ENTRADA === 0 && item.HORARIO_PROGR_ENTRADA && item.HORARIO_REAL_ENTRADA).length,
                llegaron_tarde: processedRows.filter(item => item.MINUTOS_TARDE_ENTRADA > 0 && item.PERMISO === null).length,
            },
        };

        const { puntualidad, totalRegistrosPuntualidad } = calculatePuntualidadKPI({ estadisticas, registros_con_horarios: registrosConHorarios });

        const responseData = {
            periodo: { fechaInicio, fechaFin },
            total_registros: totalRegistros,
            registros_con_horarios: registrosConHorarios,
            puntualidad_kpi: puntualidad,
            total_registros_puntualidad_kpi: totalRegistrosPuntualidad,
            estadisticas: estadisticas,
            datos: processedRows,
        };

        myCache.set(cacheKey, responseData);
        res.json(responseData);
    } catch (err) {
        console.error("❌ Error en /api/analisis-puntualidad:", err.message, err.stack);
        res.status(500).json({ error: "Error al obtener análisis de puntualidad." });
    }
});


module.exports = router;
