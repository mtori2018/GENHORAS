const express = require('express');
const router = express.Router();
const oracledb = require('oracledb');
const { getConnection } = require('../config/db');
const centrosDeCostoData = require('../utils/centrosDeCosto');

// Función para convertir 'HH:MI' a horas decimales
const timeToDecimal = (timeStr) => {
    if (!timeStr || typeof timeStr !== 'string' || !timeStr.includes(':')) {
        return 0;
    }
    const [hours, minutes] = timeStr.split(':').map(Number);
    return (hours || 0) + (minutes || 0) / 60;
};

router.get('/', async (req, res) => {
    let connection;
    try {
        connection = await getConnection();
        const today = new Date();
        const currentYear = today.getFullYear();
        const previousYear = currentYear - 1;

        const { negocio, unidadProd, codCentroCosto } = req.query;

        // Rango de fechas para el año actual (hasta el mes anterior)
        const fechaInicioActualStr = `${currentYear}-01-01`;
        const fechaFinActual = new Date(currentYear, today.getMonth(), 0);
        const fechaFinActualStr = fechaFinActual.toISOString().split('T')[0];

        // Rango de fechas para el año anterior (mismos meses que el actual)
        const fechaInicioAnteriorStr = `${previousYear}-01-01`;
        const fechaFinAnteriorStr = new Date(previousYear, fechaFinActual.getMonth() + 1, 0).toISOString().split('T')[0];

        const fetchDataForYear = async (year, startDate, endDate, negocioFilter, unidadProdFilter, codCentroCostoFilter) => {
            let whereClauses = [
                `"FECHA_ANALISIS_PLA_FECHA" BETWEEN TO_DATE(:fechaInicio, 'YYYY-MM-DD') AND TO_DATE(:fechaFin, 'YYYY-MM-DD')`,
                `"HORA_MIN_PERMANENCIA_AUTORIZADA" IS NOT NULL`,
                `"AN_O" = :year`,
                `"RUT_COMPLETO_TRABAJADOR" IS NOT NULL`
            ];
            let bindParams = { year: year, fechaInicio: startDate, fechaFin: endDate };

            let cecosToFilter = [];
            if (codCentroCostoFilter) {
                cecosToFilter = [codCentroCostoFilter];
            } else if (unidadProdFilter) {
                cecosToFilter = Object.values(centrosDeCostoData)
                    .filter(item => item['UnidadProd'] === unidadProdFilter && (!negocioFilter || item['Nivel 1'] === negocioFilter))
                    .map(item => String(item.CentroCosto));
            } else if (negocioFilter) {
                cecosToFilter = Object.values(centrosDeCostoData)
                    .filter(item => item['Nivel 1'] === negocioFilter)
                    .map(item => String(item.CentroCosto));
            } else { // Si no hay filtros específicos de negocio, unidad o ceco (es decir, "Todos los negocios")
                // Incluir todos los centros de costo que tienen un "Nivel 1" definido
                cecosToFilter = Object.values(centrosDeCostoData)
                    .filter(item => item['Nivel 1']) // Solo los que tienen Nivel 1
                    .map(item => String(item.CentroCosto));
            }

            if (cecosToFilter.length > 0) {
                const cecoBinds = cecosToFilter.map((code, index) => {
                    const bindName = `ceco${index}`;
                    bindParams[bindName] = code;
                    return `:${bindName}`;
                });
                whereClauses.push(`"COD_CENTRO_COSTO" IN (${cecoBinds.join(', ')})`);
            } else if (negocioFilter || unidadProdFilter) {
                // Si se especificó un negocio o unidad productiva, pero no se encontraron CECOs,
                // entonces no se deben mostrar datos.
                whereClauses.push(`1 = 0`);
            }

            const sqlQuery = `
                SELECT
                    TO_CHAR("FECHA_ANALISIS_PLA_FECHA", 'MM') AS mes,
                    SUM(
                        TO_NUMBER(SUBSTR("HORA_MIN_PERMANENCIA_AUTORIZADA", 1, 2)) + 
                        (TO_NUMBER(SUBSTR("HORA_MIN_PERMANENCIA_AUTORIZADA", 4, 2)) / 60)
                    ) AS total_horas
                FROM ${process.env.DB_SCHEMA}."INFO_GENHORAS"
                WHERE ${whereClauses.join(' AND ')}
                GROUP BY TO_CHAR("FECHA_ANALISIS_PLA_FECHA", 'MM')
                ORDER BY mes
            `;
            
            const result = await connection.execute(sqlQuery, bindParams, { outFormat: oracledb.OUT_FORMAT_OBJECT });

            return result.rows.map(row => ({
                mes: row.MES,
                total_horas: parseFloat(row.TOTAL_HORAS.toFixed(1))
            }));
        };

        const [currentYearData, previousYearData] = await Promise.all([
            fetchDataForYear(currentYear, fechaInicioActualStr, fechaFinActualStr, negocio, unidadProd, codCentroCosto),
            fetchDataForYear(previousYear, fechaInicioAnteriorStr, fechaFinAnteriorStr, negocio, unidadProd, codCentroCosto)
        ]);

        res.json({ currentYear: currentYearData, previousYear: previousYearData });

    } catch (error) {
        console.error("Error en /api/horas-autorizadas-por-mes:", error.message);
        res.status(500).json({
            error: 'Error al obtener las horas autorizadas por mes.',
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
