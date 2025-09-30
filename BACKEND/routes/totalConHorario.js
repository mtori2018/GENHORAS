const express = require('express');
const router = express.Router();
const oracledb = require('oracledb');
const { getConnection } = require('../config/db');
const myCache = require('../utils/cache');
const centrosDeCostoData = require('../utils/centrosDeCosto');

router.get('/total-con-horario', async (req, res) => {
    const { negocio, fechaInicio, fechaFin } = req.query;
    let connection;

    const cacheKey = `total-con-horario-${JSON.stringify(req.query)}`;
    const cachedData = myCache.get(cacheKey);
    if (cachedData) {
        return res.json(cachedData);
    }

    try {
        if (!fechaInicio || !fechaFin) {
            return res.status(400).json({ error: 'Los parámetros "fechaInicio" y "fechaFin" son requeridos.' });
        }

        let whereClauses = [
            `T1."FECHA_ANALISIS_PLA_FECHA" BETWEEN TO_DATE(:fechaInicio, 'YYYY-MM-DD') AND TO_DATE(:fechaFin, 'YYYY-MM-DD')`,
            `T1."HORARIO_PROGR_ENTRADA" IS NOT NULL`,
            `LOWER(T1."HORARIO_PROGR_ENTRADA") NOT IN ('libre', 'festivo')`,
            `T1."RUT_COMPLETO_TRABAJADOR" IS NOT NULL`,
            `T1."NOMBRE_COMPLETO" IS NOT NULL`
        ];
        let bindParams = { fechaInicio, fechaFin };
        let sqlQuery;
        let responseData;
 
        connection = await getConnection();

        if (negocio) {
            let allowedCecoCodes = [];
            Object.keys(centrosDeCostoData).forEach(codigo => {
                const centro = centrosDeCostoData[codigo];
                if (centro["Nivel 1"]?.toLowerCase().includes(negocio.toLowerCase())) {
                    allowedCecoCodes.push(codigo);
                }
            });

            if (allowedCecoCodes.length > 0) {
                const cecoBinds = allowedCecoCodes.map((code, index) => {
                    const bindName = `ceco${index}`;
                    bindParams[bindName] = code;
                    return `:${bindName}`;
                });
                whereClauses.push(`T1."COD_CENTRO_COSTO" IN (${cecoBinds.join(', ')})`);
            }

            sqlQuery = `
                SELECT
                    COUNT(*) AS total_horarios_validos,
                    COUNT(CASE
                        WHEN T1."HORARIO_REAL_ENTRADA" IS NOT NULL
                        AND SUBSTR(T1."HORARIO_REAL_ENTRADA", 1, 1) != '@'
                        AND T1."HORARIO_REAL_ENTRADA" <= T1."HORARIO_PROGR_ENTRADA"
                        THEN 1
                    END) AS total_puntuales
                FROM ${process.env.DB_SCHEMA}."INFO_GENHORAS" T1
                WHERE ${whereClauses.join(' AND ')}
            `;
            
            const result = await connection.execute(sqlQuery, bindParams, { outFormat: oracledb.OUT_FORMAT_OBJECT });
            const data = result.rows[0] || {};
            responseData = {
                breakdown: null,
                totals: {
                    total_horarios_validos: data.TOTAL_HORARIOS_VALIDOS || 0,
                    total_puntuales: data.TOTAL_PUNTUALES || 0
                }
            };

        } else {
            // Optimización: Agrupar centros de costo por negocio en Node.js
            const negocios = {};
            Object.keys(centrosDeCostoData).forEach(codigo => {
                const centro = centrosDeCostoData[codigo];
                const nombreNegocio = centro["Nivel 1"];
                if (nombreNegocio) {
                    if (!negocios[nombreNegocio]) {
                        negocios[nombreNegocio] = [];
                    }
                    negocios[nombreNegocio].push(codigo);
                }
            });

            const breakdown = [];
            let total_horarios_validos = 0;
            let total_puntuales = 0;

            // Ejecutar una consulta rápida por cada negocio
            for (const nombreNegocio in negocios) {
                const allowedCecoCodes = negocios[nombreNegocio];
                
                let singleNegocioWhere = [...whereClauses];
                let singleNegocioBinds = { ...bindParams };

                if (allowedCecoCodes.length > 0) {
                    const cecoBinds = allowedCecoCodes.map((code, index) => {
                        const bindName = `ceco${index}`;
                        singleNegocioBinds[bindName] = code;
                        return `:${bindName}`;
                    });
                    singleNegocioWhere.push(`T1."COD_CENTRO_COSTO" IN (${cecoBinds.join(', ')})`);
                }

                const singleQuery = `
                    SELECT
                        COUNT(*) AS total_horarios_validos,
                        COUNT(CASE
                            WHEN T1."HORARIO_REAL_ENTRADA" IS NOT NULL
                            AND SUBSTR(T1."HORARIO_REAL_ENTRADA", 1, 1) != '@'
                            AND T1."HORARIO_REAL_ENTRADA" <= T1."HORARIO_PROGR_ENTRADA"
                            THEN 1
                        END) AS total_puntuales
                    FROM ${process.env.DB_SCHEMA}."INFO_GENHORAS" T1
                    WHERE ${singleNegocioWhere.join(' AND ')}
                `;

                const result = await connection.execute(singleQuery, singleNegocioBinds, { outFormat: oracledb.OUT_FORMAT_OBJECT });
                const data = result.rows[0] || {};
                
                const negocio_horarios_validos = data.TOTAL_HORARIOS_VALIDOS || 0;
                const negocio_puntuales = data.TOTAL_PUNTUALES || 0;

                if (negocio_horarios_validos > 0) {
                    breakdown.push({
                        negocio: nombreNegocio,
                        total_horarios_validos: negocio_horarios_validos,
                        total_puntuales: negocio_puntuales
                    });
                }

                total_horarios_validos += negocio_horarios_validos;
                total_puntuales += negocio_puntuales;
            }

            responseData = {
                breakdown: breakdown.sort((a, b) => a.negocio.localeCompare(b.negocio)),
                totals: {
                    total_horarios_validos,
                    total_puntuales
                }
            };
        }

        myCache.set(cacheKey, responseData);
        res.json(responseData);

    } catch (err) {
        console.error("❌ Error en /api/total-con-horario:", err.message);
        res.status(500).json({
            error: "Error al obtener el total con horario.",
            details: err.message
        });
    } finally {
        if (connection) {
            try { await connection.close(); } catch (e) { console.error(e); }
        }
    }
});

module.exports = router;
