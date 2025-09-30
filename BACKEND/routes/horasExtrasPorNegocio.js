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
    const { fechaInicio, fechaFin } = req.query;
    
    if (!fechaInicio || !fechaFin) {
        return res.status(400).json({ error: 'Los parámetros "fechaInicio" y "fechaFin" son requeridos.' });
    }

    const cacheKey = `horas-extras-por-negocio-v1-${fechaInicio}-${fechaFin}`;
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

        // Lógica para filtrar solo los centros de costo que pertenecen a un negocio
        const allowedCecoCodes = Object.keys(centrosDeCostoData).filter(codigo => centrosDeCostoData[codigo]["Nivel 1"]);
        
        if (allowedCecoCodes.length > 0) {
            const cecoBinds = allowedCecoCodes.map((code, index) => {
                const bindName = `ceco${index}`;
                bindParams[bindName] = code;
                return `:${bindName}`;
            });
            whereClauses.push(`"COD_CENTRO_COSTO" IN (${cecoBinds.join(', ')})`);
        } else {
            return res.json([]); // No hay negocios definidos, no devolver nada
        }

        const sqlQuery = `
            SELECT
                "COD_CENTRO_COSTO",
                "HORA_MIN_PERMANENCIA_AUTORIZADA"
            FROM ${process.env.DB_SCHEMA}."INFO_GENHORAS"
            WHERE ${whereClauses.join(' AND ')}
        `;
        
        connection = await getConnection();
        const result = await connection.execute(sqlQuery, bindParams, { outFormat: oracledb.OUT_FORMAT_OBJECT });

        const negocioTotals = result.rows.reduce((acc, row) => {
            const cecoInfo = centrosDeCostoData[row.COD_CENTRO_COSTO] || {};
            const negocioName = cecoInfo['Nivel 1'] || 'Otros';
            const horas = valueToDecimalHours(row.HORA_MIN_PERMANENCIA_AUTORIZADA);
            
            if (!acc[negocioName]) {
                acc[negocioName] = 0;
            }
            acc[negocioName] += horas;
            return acc;
        }, {});

        const responseData = Object.entries(negocioTotals).map(([negocio, total]) => ({
            name: negocio,
            value: parseFloat(total.toFixed(2))
        })).sort((a, b) => b.value - a.value);

        cache.set(cacheKey, responseData);
        res.json(responseData);

    } catch (error) {
        console.error("❌ Error en /api/horas-extras-por-negocio:", error.message);
        res.status(500).json({ error: 'Error al obtener datos de horas extras por negocio.', details: error.message });
    } finally {
        if (connection) {
            try { await connection.close(); } catch (e) { console.error(e); }
        }
    }
});

module.exports = router;
