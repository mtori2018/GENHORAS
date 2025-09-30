const express = require('express');
const router = express.Router();
const oracledb = require('oracledb');
const { getConnection } = require('../config/db');
const cache = require('../utils/cache');
const centrosDeCostoData = require('../utils/centrosDeCosto');

// Esta ruta ahora devuelve un desglose de horas por negocio
router.get('/total-registros', async (req, res) => {
    const { fechaInicio, fechaFin, negocio } = req.query;
    const cacheKey = `adherencia-desglose-negocio-v1-${fechaInicio}-${fechaFin}-${negocio || 'all'}`;

    if (cache.has(cacheKey)) {
        console.log(`⚡ Cache hit for Adherencia Desglose Negocio: ${cacheKey}`);
        return res.json(cache.get(cacheKey));
    }

    if (!fechaInicio || !fechaFin) {
        return res.status(400).json({ error: 'Los parámetros "fechaInicio" y "fechaFin" son requeridos.' });
    }

    let connection;

    try {
        let whereClauses = [
            `T1."FECHA_ANALISIS_PLA_FECHA" BETWEEN TO_DATE(:fechaInicio, 'YYYY-MM-DD') AND TO_DATE(:fechaFin, 'YYYY-MM-DD')`,
            `T1."RUT_COMPLETO_TRABAJADOR" IS NOT NULL`,
            `T1."NOMBRE_COMPLETO" IS NOT NULL`
        ];
        let bindParams = { fechaInicio, fechaFin };

        let allowedCecoCodes = [];
        if (negocio) {
            Object.keys(centrosDeCostoData).forEach(codigo => {
                const centro = centrosDeCostoData[codigo];
                if (negocio.toLowerCase() === 'otros') {
                    if (!centro["Nivel 1"]) allowedCecoCodes.push(codigo);
                } else {
                    if (centro["Nivel 1"]?.toLowerCase().includes(negocio.toLowerCase())) allowedCecoCodes.push(codigo);
                }
            });
        } else {
            allowedCecoCodes = Object.keys(centrosDeCostoData);
        }

        if (allowedCecoCodes.length > 0) {
            const cecoBinds = allowedCecoCodes.map((code, index) => {
                const bindName = `ceco${index}`;
                bindParams[bindName] = code;
                return `:${bindName}`;
            });
            whereClauses.push(`T1."COD_CENTRO_COSTO" IN (${cecoBinds.join(', ')})`);
        }

        const negocioCaseClauses = Object.entries(centrosDeCostoData)
            .filter(([, data]) => data["Nivel 1"])
            .map(([codigo, data]) => {
                const nivel1 = data["Nivel 1"].replace(/'/g, "''");
                return `WHEN T1."COD_CENTRO_COSTO" = '${codigo}' THEN '${nivel1}'`;
            });

        const negocioCaseStatement = `
            CASE
                ${negocioCaseClauses.join('\n                ')}
                ELSE 'Otros'
            END
        `;

        const sqlQuery = `
            SELECT
                ${negocioCaseStatement} AS NEGOCIO,
                SUM(
                    CASE
                        WHEN T1."HORARIO_PROGR_ENTRADA" IS NOT NULL AND T1."HORARIO_PROGR_SALIDA" IS NOT NULL AND T1."HORARIO_PROGR_ENTRADA" NOT IN ('LIBRE', 'libre', 'FESTIVO', 'festivo') AND REGEXP_LIKE(T1."HORARIO_PROGR_ENTRADA", '^[0-9]{2}:[0-9]{2}') AND REGEXP_LIKE(T1."HORARIO_PROGR_SALIDA", '^[0-9]{2}:[0-9]{2}')
                        THEN
                            CASE
                                WHEN TO_DATE(T1."HORARIO_PROGR_SALIDA", 'HH24:MI') < TO_DATE(T1."HORARIO_PROGR_ENTRADA", 'HH24:MI')
                                THEN (TO_DATE(T1."HORARIO_PROGR_SALIDA", 'HH24:MI') - TO_DATE(T1."HORARIO_PROGR_ENTRADA", 'HH24:MI') + 1) * 24
                                ELSE (TO_DATE(T1."HORARIO_PROGR_SALIDA", 'HH24:MI') - TO_DATE(T1."HORARIO_PROGR_ENTRADA", 'HH24:MI')) * 24
                            END
                        ELSE 0
                    END
                ) AS TOTAL_HORAS_PROGRAMADAS,
                SUM(
                    CASE
                        WHEN T1."HORARIO_REAL_ENTRADA" IS NOT NULL AND T1."HORARIO_REAL_SALIDA" IS NOT NULL AND INSTR(T1."HORARIO_REAL_ENTRADA", '@') = 0 AND INSTR(T1."HORARIO_REAL_SALIDA", '@') = 0 AND REGEXP_LIKE(T1."HORARIO_REAL_ENTRADA", '^[0-9]{2}:[0-9]{2}') AND REGEXP_LIKE(T1."HORARIO_REAL_SALIDA", '^[0-9]{2}:[0-9]{2}')
                        THEN
                            CASE
                                WHEN TO_DATE(T1."HORARIO_REAL_SALIDA", 'HH24:MI') < TO_DATE(T1."HORARIO_REAL_ENTRADA", 'HH24:MI')
                                THEN (TO_DATE(T1."HORARIO_REAL_SALIDA", 'HH24:MI') - TO_DATE(T1."HORARIO_REAL_ENTRADA", 'HH24:MI') + 1) * 24
                                ELSE (TO_DATE(T1."HORARIO_REAL_SALIDA", 'HH24:MI') - TO_DATE(T1."HORARIO_REAL_ENTRADA", 'HH24:MI')) * 24
                            END
                        ELSE 0
                    END
                ) AS TOTAL_HORAS_REALES
            FROM ${process.env.DB_SCHEMA}."INFO_GENHORAS" T1
            WHERE ${whereClauses.join(' AND ')}
            GROUP BY ${negocioCaseStatement}
            ORDER BY NEGOCIO
        `;

        connection = await getConnection();
        const result = await connection.execute(sqlQuery, bindParams, { outFormat: oracledb.OUT_FORMAT_OBJECT });

        const responseData = result.rows.map(row => ({
            negocio: row.NEGOCIO,
            total_horas_programadas: row.TOTAL_HORAS_PROGRAMADAS || 0,
            total_horas_reales: row.TOTAL_HORAS_REALES || 0,
        }));

        cache.set(cacheKey, responseData);
        console.log("✅ Desglose de Adherencia por Negocio calculado:", responseData);
        res.json(responseData);

    } catch (error) {
        console.error("❌ Error en /api/adherencia-kpi/total-registros (desglose):", error.message);
        res.status(500).json({
            error: 'Error al obtener los datos del KPI de adherencia.',
            details: error.message
        });
    } finally {
        if (connection) {
            try {
                await connection.close();
            } catch (e) {
                console.error("Error closing connection:", e);
            }
        }
    }
});

module.exports = router;
