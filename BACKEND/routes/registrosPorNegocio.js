const express = require('express');
const router = express.Router();
const oracledb = require('oracledb');
const { getConnection } = require('../config/db');
const cache = require('../utils/cache');
const centrosDeCostoData = require('../utils/centrosDeCosto');

router.get('/', async (req, res) => {
    const { fechaInicio, fechaFin, negocio } = req.query;
    const cacheKey = `registros-por-negocio-v1-${fechaInicio}-${fechaFin}-${negocio || 'all'}`;

    if (cache.has(cacheKey)) {
        return res.json(cache.get(cacheKey));
    }

    if (!fechaInicio || !fechaFin) {
        return res.status(400).json({ error: 'Los parámetros "fechaInicio" y "fechaFin" son requeridos.' });
    }

    let connection;

    try {
        let whereClauses = [
            `T1."FECHA_ANALISIS_PLA_FECHA" BETWEEN TO_DATE(:fechaInicio, 'YYYY-MM-DD') AND TO_DATE(:fechaFin, 'YYYY-MM-DD')`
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
                COUNT(*) AS TOTAL_REGISTROS
            FROM ${process.env.DB_SCHEMA}."INFO_GENHORAS" T1
            WHERE ${whereClauses.join(' AND ')}
            GROUP BY ${negocioCaseStatement}
            ORDER BY TOTAL_REGISTROS DESC
        `;

        connection = await getConnection();
        const result = await connection.execute(sqlQuery, bindParams, { outFormat: oracledb.OUT_FORMAT_OBJECT });

        const responseData = result.rows.map(row => ({
            negocio: row.NEGOCIO,
            total_registros: row.TOTAL_REGISTROS || 0,
        }));

        cache.set(cacheKey, responseData);
        res.json(responseData);

    } catch (error) {
        console.error("❌ Error en /api/registros-por-negocio:", error.message);
        res.status(500).json({
            error: 'Error al obtener los datos de registros por negocio.',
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
