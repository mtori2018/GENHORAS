const express = require('express');
const router = express.Router();
const oracledb = require('oracledb');
const { getConnection } = require('../config/db');
const myCache = require('../utils/cache');
const centrosDeCostoData = require('../utils/centrosDeCosto');

router.get('/total-atrasos-dias', async (req, res) => {
    const { fechaInicio, fechaFin, negocio, unidadProd, codCentroCosto } = req.query;
    let connection;

    if (!fechaInicio || !fechaFin) {
        return res.status(400).json({
            error: 'Los parámetros "fechaInicio" y "fechaFin" son requeridos.'
        });
    }

    const cacheKey = `total-atrasos-dias-${JSON.stringify(req.query)}`;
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

        // Count records where HORA_MIN_ATRASO_REAL has a value
        whereClauses.push(`"HORA_MIN_ATRASO_REAL" IS NOT NULL`);
        whereClauses.push(`"HORA_MIN_ATRASO_REAL" != 'NA'`);

        const sqlQuery = `
            SELECT
                COUNT(*) AS TOTAL_ATRASOS_DIAS
            FROM ${process.env.DB_SCHEMA}."INFO_GENHORAS"
            WHERE ${whereClauses.join(' AND ')}
        `;
 
        connection = await getConnection();
        const result = await connection.execute(sqlQuery, bindParams, { outFormat: oracledb.OUT_FORMAT_OBJECT });

        const total = result.rows[0]?.TOTAL_ATRASOS_DIAS || 0;
        const responseData = {
            total_atrasos_dias: total
        };

        myCache.set(cacheKey, responseData);
        res.json(responseData);

    } catch (err) {
        console.error("❌ Error en /api/total-atrasos-dias:", err.message);
        res.status(500).json({
            error: "Error al obtener el total de días con atraso.",
            details: err.message
        });
    } finally {
        if (connection) {
            try { await connection.close(); } catch (e) { console.error(e); }
        }
    }
});

module.exports = router;
