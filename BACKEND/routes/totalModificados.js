const express = require('express');
const router = express.Router();
const oracledb = require('oracledb');
const { getConnection } = require('../config/db');
const myCache = require('../utils/cache');
const centrosDeCostoData = require('../utils/centrosDeCosto');

router.get('/total-modificados', async (req, res) => {
    const { fechaInicio, fechaFin, negocio, unidadProd, codCentroCosto } = req.query;
    let connection;

    if (!fechaInicio || !fechaFin) {
        return res.status(400).json({
            error: 'Los parámetros "fechaInicio" y "fechaFin" son requeridos.'
        });
    }

    const cacheKey = `total-modificados-${JSON.stringify(req.query)}`;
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

        // Condition for modified records
        whereClauses.push(`("HORARIO_REAL_ENTRADA" LIKE '@%' OR "HORARIO_REAL_SALIDA" LIKE '@%')`);

        const sqlQuery = `
            SELECT
                COUNT(*) AS TOTAL_MODIFICADOS
            FROM ${process.env.DB_SCHEMA}."INFO_GENHORAS"
            WHERE ${whereClauses.join(' AND ')}
        `;
 
        connection = await getConnection();
        const result = await connection.execute(sqlQuery, bindParams, { outFormat: oracledb.OUT_FORMAT_OBJECT });

        const total = result.rows[0]?.TOTAL_MODIFICADOS || 0;
        const responseData = {
            modificados: total
        };

        myCache.set(cacheKey, responseData);
        res.json(responseData);

    } catch (err) {
        console.error("❌ Error en /api/total-modificados:", err.message);
        res.status(500).json({
            error: "Error al obtener el total de registros modificados.",
            details: err.message
        });
    } finally {
        if (connection) {
            try { await connection.close(); } catch (e) { console.error(e); }
        }
    }
});

module.exports = router;
