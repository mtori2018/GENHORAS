const express = require('express');
const router = express.Router();
const oracledb = require('oracledb');
const { getConnection } = require('../config/db');
const myCache = require('../utils/cache');
const centrosDeCostoData = require('../utils/centrosDeCosto');

router.get('/planta3-data', async (req, res) => {
    const { fechaInicio, fechaFin, negocio, unidadProd, codCentroCosto } = req.query;
    let connection;

    if (!fechaInicio || !fechaFin) {
        return res.status(400).json({
            error: 'Los parámetros "fechaInicio" y "fechaFin" son requeridos.'
        });
    }

    const cacheKey = `planta3-data-${JSON.stringify(req.query)}`;
    const cachedData = myCache.get(cacheKey);
    if (cachedData) {
        return res.json(cachedData);
    }

    try {
        let whereClauses = [
            `"FECHA_ANALISIS_PLA_FECHA" BETWEEN TO_DATE(:fechaInicio, 'YYYY-MM-DD') AND TO_DATE(:fechaFin, 'YYYY-MM-DD')`
        ];
        let bindParams = { fechaInicio, fechaFin };

        let allowedCecoCodes = [];
        if (codCentroCosto) {
            allowedCecoCodes = [codCentroCosto];
        } else {
            Object.keys(centrosDeCostoData).forEach(codigo => {
                const centro = centrosDeCostoData[codigo];
                let incluir = true;
                if (negocio && !centro["Nivel 1"]?.toLowerCase().includes(negocio.toLowerCase())) {
                    incluir = false;
                }
                if (unidadProd && !centro["UnidadProd"]?.toLowerCase().includes(unidadProd.toLowerCase())) {
                    incluir = false;
                }
                if (incluir) {
                    allowedCecoCodes.push(codigo);
                }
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
                COUNT(DISTINCT "RUT_COMPLETO_TRABAJADOR") AS NUM_PERSONAS,
                COUNT(DISTINCT CASE WHEN "MINUTOS_ATRASO" > 0 THEN "RUT_COMPLETO_TRABAJADOR" END) AS NUM_PERSONAS_ATRASADAS,
                SUM(CASE 
                    WHEN "HORA_MIN_PERMANENCIA_AUTORIZADA" IS NOT NULL THEN 
                        CASE 
                            WHEN INSTR("HORA_MIN_PERMANENCIA_AUTORIZADA", ':') > 0 THEN
                                (TO_NUMBER(SUBSTR("HORA_MIN_PERMANENCIA_AUTORIZADA", 1, INSTR("HORA_MIN_PERMANENCIA_AUTORIZADA", ':') - 1)) * 60) + 
                                TO_NUMBER(SUBSTR("HORA_MIN_PERMANENCIA_AUTORIZADA", INSTR("HORA_MIN_PERMANENCIA_AUTORIZADA", ':') + 1))
                            ELSE 
                                TO_NUMBER(REPLACE("HORA_MIN_PERMANENCIA_AUTORIZADA", ',', '.')) * 60
                        END
                    ELSE 0 
                END) / 60 AS HH_EE_AUTO,
                COUNT(CASE WHEN "HORARIO_REAL_ENTRADA" LIKE '@%' THEN 1 END) AS TOTAL_MARCAS_MODIFICADAS,
                COUNT(CASE WHEN "HORARIO_PROGR_ENTRADA" IS NULL THEN 1 END) AS NUM_EVENTOS_NO_PAREADOS
            FROM ${process.env.DB_SCHEMA}."INFO_GENHORAS"
            WHERE ${whereClauses.join(' AND ')}
        `;
 
        connection = await getConnection();
        const result = await connection.execute(sqlQuery, bindParams, { outFormat: oracledb.OUT_FORMAT_OBJECT });

        const data = result.rows[0] || {};
        const responseData = {
            numPersonas: data.NUM_PERSONAS || 0,
            numPersonasAtrasadas: data.NUM_PERSONAS_ATRASADAS || 0,
            hhEeAuto: parseFloat(data.HH_EE_AUTO || 0).toFixed(2),
            totalMarcasModificadas: data.TOTAL_MARCAS_MODIFICADAS || 0,
            numEventosNoPareados: data.NUM_EVENTOS_NO_PAREADOS || 0
        };

        myCache.set(cacheKey, responseData);
        res.json(responseData);

    } catch (err) {
        console.error("❌ Error en /api/planta3-data:", err.message);
        res.status(500).json({
            error: "Error al obtener datos para Planta 3.",
            details: err.message
        });
    } finally {
        if (connection) {
            try { await connection.close(); } catch (e) { console.error(e); }
        }
    }
});

module.exports = router;
