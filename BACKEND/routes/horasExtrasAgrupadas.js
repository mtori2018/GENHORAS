const express = require('express');
const router = express.Router();
const oracledb = require('oracledb');
const { getConnection } = require('../config/db');
const cache = require('../utils/cache');
const centrosDeCostoData = require('../utils/centrosDeCosto');

// Función para convertir valores a horas decimales (reutilizada)
const valueToDecimalHours = (value) => {
    if (value === null || value === undefined) {
        return 0;
    }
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
    const cacheKey = `horas-extras-agrupadas-v2-${fechaInicio}-${fechaFin}-${negocio || 'all'}`;

    if (cache.has(cacheKey)) {
        return res.json(cache.get(cacheKey));
    }

    if (!fechaInicio || !fechaFin) {
        return res.status(400).json({ error: 'Los parámetros "fechaInicio" y "fechaFin" son requeridos.' });
    }

    let connection;

    try {
        let whereClauses = [
            `"FECHA_ANALISIS_PLA_FECHA" BETWEEN TO_DATE(:fechaInicio, 'YYYY-MM-DD') AND TO_DATE(:fechaFin, 'YYYY-MM-DD')`,
            `"HORA_MIN_PERMANENCIA_AUTORIZADA" IS NOT NULL`
        ];
        let bindParams = { fechaInicio, fechaFin };

        // Lógica de filtrado por negocio/centro de costo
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
            whereClauses.push(`"COD_CENTRO_COSTO" IN (${cecoBinds.join(', ')})`);
        } else {
            return res.json({ groupedData: [], totalRecords: 0 });
        }

        const sqlQuery = `
            SELECT
                CASE
                    WHEN "HORARIO_PROGR_ENTRADA" = 'LIBRE' THEN 'Libre'
                    WHEN "HORARIO_PROGR_ENTRADA" = 'FESTIVO' THEN 'Festivo'
                    ELSE 'Laboral'
                END AS TIPO_DIA,
                "HORA_MIN_PERMANENCIA_AUTORIZADA"
            FROM ${process.env.DB_SCHEMA}."INFO_GENHORAS"
            WHERE ${whereClauses.join(' AND ')}
        `;
        
        connection = await getConnection();
        const result = await connection.execute(sqlQuery, bindParams, { outFormat: oracledb.OUT_FORMAT_OBJECT });

        const agrupado = result.rows.reduce((acc, row) => {
            const tipoDia = row.TIPO_DIA;
            const horasDecimal = valueToDecimalHours(row.HORA_MIN_PERMANENCIA_AUTORIZADA);

            if (!acc[tipoDia]) {
                acc[tipoDia] = 0;
            }
            acc[tipoDia] += horasDecimal;

            return acc;
        }, {});

        const groupedData = Object.keys(agrupado).map(key => ({
            tipo_dia: key,
            total_horas: parseFloat(agrupado[key].toFixed(2))
        }));

        const responseData = {
            groupedData: groupedData,
            totalRecords: result.rows.length
        };

        cache.set(cacheKey, responseData);
        res.json(responseData);

    } catch (error) {
        console.error("❌ Error en /api/horas-extras-agrupadas:", error.message);
        res.status(500).json({
            error: 'Error al obtener los datos de horas extras agrupadas.',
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
