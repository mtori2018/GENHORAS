const express = require('express');
const router = express.Router();
const oracledb = require('oracledb');
const { getConnection } = require('../config/db');
const myCache = require('../utils/cache');
const centrosDeCostoData = require('../utils/centrosDeCosto');
const { toMinutes, normDia, diaDesdeFecha } = require('../utils/dataProcessing');

router.get('/impacto-atraso-semana', async (req, res) => {
    const { fechaInicio, fechaFin, negocio, unidadProd, tipoCeco, codCentroCosto } = req.query;
    let connection;

    if (!fechaInicio || !fechaFin) {
        return res.status(400).json({ error: 'Los parámetros "fechaInicio" y "fechaFin" son requeridos.' });
    }

    const cacheKey = `impacto-atraso-semana-v3-${JSON.stringify(req.query)}`;
    const cachedData = myCache.get(cacheKey);
    if (cachedData) {
        return res.json(cachedData);
    }

    try {
        let whereClauses = [`"FECHA_ANALISIS_PLA_FECHA" BETWEEN TO_DATE(:fechaInicio, 'YYYY-MM-DD') AND TO_DATE(:fechaFin, 'YYYY-MM-DD')`];
        let bindParams = { fechaInicio, fechaFin };

        // Lógica de filtrado de centros de costo (sin cambios)
        let allowedCecoCodes = [];
        if (codCentroCosto) {
            allowedCecoCodes = [codCentroCosto];
        } else {
            Object.keys(centrosDeCostoData).forEach(codigo => {
                const centro = centrosDeCostoData[codigo];
                let incluir = true;
                if (negocio) {
                    if (negocio.toLowerCase() === 'otros') {
                        if (centro["Nivel 1"]) incluir = false;
                    } else {
                        if (!centro["Nivel 1"]?.toLowerCase().includes(negocio.toLowerCase())) incluir = false;
                    }
                }
                if (unidadProd && !centro["UnidadProd"]?.toLowerCase().includes(unidadProd.toLowerCase())) incluir = false;
                if (tipoCeco && !centro["TipoCeco"]?.toLowerCase().includes(tipoCeco.toLowerCase())) incluir = false;
                if (incluir) allowedCecoCodes.push(codigo);
            });
        }

        if (allowedCecoCodes.length > 0) {
            const cecoBinds = allowedCecoCodes.map((code, index) => {
                const bindName = `ceco${index}`;
                bindParams[bindName] = code;
                return `:${bindName}`;
            });
            whereClauses.push(`"COD_CENTRO_COSTO" IN (${cecoBinds.join(', ')})`);
        }

        const sqlQuery = `
            SELECT
                "RUT_COMPLETO_TRABAJADOR",
                "FECHA_ANALISIS_PLA_FECHA",
                "DIA_SEMANA",
                "HORARIO_PROGR_ENTRADA",
                "HORARIO_PROGR_SALIDA",
                "HORARIO_REAL_ENTRADA",
                "HORARIO_REAL_SALIDA"
            FROM ${process.env.DB_SCHEMA}."INFO_GENHORAS"
            WHERE ${whereClauses.join(' AND ')}
            AND "HORARIO_PROGR_ENTRADA" IS NOT NULL
            AND "HORARIO_PROGR_SALIDA" IS NOT NULL
        `;

        connection = await getConnection();
        const result = await connection.execute(sqlQuery, bindParams, { outFormat: oracledb.OUT_FORMAT_OBJECT });

        const DIAS = ["Lunes", "Martes", "Miércoles", "Jueves", "Viernes"];
        const acc = Object.fromEntries(DIAS.map(d => [d, { impactoAtrasoMin: 0, compensadoAntesMin: 0, compensadoDespuesMin: 0 }]));

        // Paso 1: Agrupar por trabajador y día para consolidar la jornada
        const jornadas = new Map();
        for (const r of result.rows) {
            const key = `${r.RUT_COMPLETO_TRABAJADOR}|${r.FECHA_ANALISIS_PLA_FECHA.toISOString().split('T')[0]}`;
            
            const realEntradaMin = toMinutes(r.HORARIO_REAL_ENTRADA);
            const realSalidaMin = toMinutes(r.HORARIO_REAL_SALIDA);

            if (!jornadas.has(key)) {
                let dia = normDia(r.DIA_SEMANA);
                if (!dia && r.FECHA_ANALISIS_PLA_FECHA) {
                    dia = diaDesdeFecha(r.FECHA_ANALISIS_PLA_FECHA);
                }

                jornadas.set(key, {
                    dia: dia,
                    progEntradaMin: toMinutes(r.HORARIO_PROGR_ENTRADA),
                    progSalidaMin: toMinutes(r.HORARIO_PROGR_SALIDA),
                    primeraEntrada: realEntradaMin,
                    ultimaSalida: realSalidaMin,
                });
            } else {
                const jornada = jornadas.get(key);
                if (realEntradaMin !== null && (jornada.primeraEntrada === null || realEntradaMin < jornada.primeraEntrada)) {
                    jornada.primeraEntrada = realEntradaMin;
                }
                if (realSalidaMin !== null && (jornada.ultimaSalida === null || realSalidaMin > jornada.ultimaSalida)) {
                    jornada.ultimaSalida = realSalidaMin;
                }
            }
        }

        // Paso 2: Calcular el impacto basado en las jornadas consolidadas
        for (const jornada of jornadas.values()) {
            const { dia, progEntradaMin, progSalidaMin, primeraEntrada, ultimaSalida } = jornada;

            if (!dia || !DIAS.includes(dia) || progEntradaMin === null || progSalidaMin === null) {
                continue;
            }

            // 1. Cálculo del Impacto por Atraso
            if (primeraEntrada !== null && primeraEntrada > progEntradaMin) {
                acc[dia].impactoAtrasoMin += (primeraEntrada - progEntradaMin);
            }

            // 2. Cálculo del Tiempo Compensado Antes
            if (primeraEntrada !== null && primeraEntrada < progEntradaMin) {
                acc[dia].compensadoAntesMin += (progEntradaMin - primeraEntrada);
            }

            // 3. Cálculo del Tiempo Compensado Después
            if (ultimaSalida !== null && ultimaSalida > progSalidaMin) {
                acc[dia].compensadoDespuesMin += (ultimaSalida - progSalidaMin);
            }
        }

        const responseData = DIAS.map(d => ({
            dia: d,
            impactoAtrasoMin: Math.round(acc[d].impactoAtrasoMin),
            compensadoAntesMin: Math.round(acc[d].compensadoAntesMin),
            compensadoDespuesMin: Math.round(acc[d].compensadoDespuesMin),
        }));

        myCache.set(cacheKey, responseData);
        res.json(responseData);

    } catch (err) {
        console.error("❌ Error en /api/impacto-atraso-semana (v3):", err.message);
        res.status(500).json({
            error: "Error al obtener datos de impacto de atraso semanal.",
            details: err.message,
        });
    } finally {
        if (connection) {
            try { await connection.close(); } catch (e) { console.error(e); }
        }
    }
});

module.exports = router;