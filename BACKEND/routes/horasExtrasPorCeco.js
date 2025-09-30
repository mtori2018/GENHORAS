const express = require('express');
const router = express.Router();
const oracledb = require('oracledb');
const { getConnection } = require('../config/db');
const cache = require('../utils/cache');
const centrosDeCostoData = require('../utils/centrosDeCosto');

// Función para convertir valores a horas decimales
const valueToDecimalHours = (value) => {
    if (value === null || value === undefined) return 0;
    const strValue = String(value);
    if (strValue.includes(':')) {
        const [hours, minutes] = strValue.split(':').map(Number);
        return (hours || 0) + (minutes || 0) / 60;
    }
    const numValue = parseFloat(strValue);
    if (!isNaN(numValue)) {
        return numValue < 1 ? numValue * 24 : numValue;
    }
    return 0;
};

router.get('/', async (req, res) => {
    const { fechaInicio, fechaFin, negocio } = req.query;
    
    if (!fechaInicio || !fechaFin || !negocio) {
        return res.status(400).json({ error: 'Los parámetros "fechaInicio", "fechaFin" y "negocio" son requeridos.' });
    }

    const cacheKey = `horas-extras-por-ceco-v1-${fechaInicio}-${fechaFin}-${negocio}`;
    if (cache.has(cacheKey)) {
        return res.json(cache.get(cacheKey));
    }

    let connection;
    try {
        let whereClauses = [
            `"FECHA_ANALISIS_PLA_FECHA" BETWEEN TO_DATE(:fechaInicio, 'YYYY-MM-DD') AND TO_DATE(:fechaFin, 'YYYY-MM-DD')`,
            `"HORA_MIN_PERMANENCIA_AUTORIZADA" IS NOT NULL`,
            `"RUT_COMPLETO_TRABAJADOR" IS NOT NULL`
        ];
        let bindParams = { fechaInicio, fechaFin };

        // Filtrar centros de costo por el negocio seleccionado
        const allowedCecoCodes = Object.keys(centrosDeCostoData).filter(codigo => {
            const centro = centrosDeCostoData[codigo];
            if (negocio.toLowerCase() === 'otros') {
                return !centro["Nivel 1"];
            }
            return centro["Nivel 1"]?.toLowerCase().includes(negocio.toLowerCase());
        });

        if (allowedCecoCodes.length === 0) {
            return res.json([]);
        }

        const cecoBinds = allowedCecoCodes.map((code, index) => {
            const bindName = `ceco${index}`;
            bindParams[bindName] = code;
            return `:${bindName}`;
        });
        whereClauses.push(`"COD_CENTRO_COSTO" IN (${cecoBinds.join(', ')})`);

        const sqlQuery = `
            SELECT
                "DESC_CENTRO_COSTO",
                "HORA_MIN_PERMANENCIA_AUTORIZADA"
            FROM ${process.env.DB_SCHEMA}."INFO_GENHORAS"
            WHERE ${whereClauses.join(' AND ')}
              AND "RUT_COMPLETO_TRABAJADOR" IS NOT NULL
        `;
        
        connection = await getConnection();
        const result = await connection.execute(sqlQuery, bindParams, { outFormat: oracledb.OUT_FORMAT_OBJECT });

        const cecoTotals = result.rows.reduce((acc, row) => {
            const cecoName = row.DESC_CENTRO_COSTO || 'Desconocido';
            const horas = valueToDecimalHours(row.HORA_MIN_PERMANENCIA_AUTORIZADA);
            if (!acc[cecoName]) {
                acc[cecoName] = 0;
            }
            acc[cecoName] += horas;
            return acc;
        }, {});

        const responseData = Object.entries(cecoTotals).map(([ceco, total]) => ({
            name: ceco,
            value: parseFloat(total.toFixed(2))
        })).sort((a, b) => b.value - a.value);

        cache.set(cacheKey, responseData);
        res.json(responseData);

    } catch (error) {
        console.error("❌ Error en /api/horas-extras-por-ceco:", error.message);
        res.status(500).json({ error: 'Error al obtener datos de horas extras por ceco.', details: error.message });
    } finally {
        if (connection) {
            try { await connection.close(); } catch (e) { console.error(e); }
        }
    }
});

module.exports = router;
