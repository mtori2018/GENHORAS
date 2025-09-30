const express = require('express');
const router = express.Router();
const oracledb = require('oracledb');
const { getConnection } = require('../config/db');
const myCache = require('../utils/cache');
const centrosDeCostoData = require('../utils/centrosDeCosto');
const { timeToMinutes } = require('../utils/dataProcessing');

router.get('/total-atrasos-por-mes', async (req, res) => {
    const { fechaInicio, fechaFin, negocio, unidadProd, codCentroCosto } = req.query;
    let connection;

    if (!fechaInicio || !fechaFin) {
        return res.status(400).json({
            error: 'Los parámetros "fechaInicio" y "fechaFin" son requeridos.'
        });
    }

    const cacheKey = `total-atrasos-por-mes-${JSON.stringify(req.query)}`;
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

                if (negocio) {
                    if (negocio.toLowerCase() === 'otros') {
                        if (centro["Nivel 1"]) {
                            incluir = false;
                        }
                    } else {
                        if (!centro["Nivel 1"]?.toLowerCase().includes(negocio.toLowerCase())) {
                            incluir = false;
                        }
                    }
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

        // Excluir días libres y festivos para consistencia con el KPI
        whereClauses.push(`UPPER("HORARIO_PROGR_ENTRADA") NOT IN ('LIBRE', 'FESTIVO')`);

        // Validar que los campos de hora tengan un formato correcto antes de comparar
        whereClauses.push(`REGEXP_LIKE("HORARIO_PROGR_ENTRADA", '^([01][0-9]|2[0-3]):[0-5][0-9]$')`);
        whereClauses.push(`REGEXP_LIKE("HORARIO_REAL_ENTRADA", '^([01][0-9]|2[0-3]):[0-5][0-9]$')`);

        // Condición de atraso: la hora real de entrada es posterior a la programada.
        whereClauses.push(`"HORARIO_REAL_ENTRADA" > "HORARIO_PROGR_ENTRADA"`);

        const sqlQuery = `
            WITH CENTROS_CECO_JSON AS (
                SELECT
                    jt.COD_CECO,
                    jt.NIVEL1 AS "Nivel 1",
                    jt.UNIDADPROD AS "UnidadProd"
                FROM
                    JSON_TABLE(:centrosDeCostoJson, '$'
                        COLUMNS (
                            NESTED PATH '$.*'
                            COLUMNS (
                                COD_CECO VARCHAR2(255) PATH '$.CentroCosto',
                                NIVEL1 VARCHAR2(255) PATH '$."Nivel 1"',
                                UNIDADPROD VARCHAR2(255) PATH '$.UnidadProd'
                            )
                        )
                    ) jt
            )
            SELECT
                TO_CHAR(T1."FECHA_ANALISIS_PLA_FECHA", 'YYYY-MM') AS MES_ANIO,
                COUNT(*) AS TOTAL_ATRASOS
            FROM ${process.env.DB_SCHEMA}."INFO_GENHORAS" T1
            LEFT JOIN CENTROS_CECO_JSON CCJ ON T1."COD_CENTRO_COSTO" = CCJ.COD_CECO
            WHERE ${whereClauses.join(' AND ')}
            AND T1."RUT_COMPLETO_TRABAJADOR" IS NOT NULL
            AND T1."NOMBRE_COMPLETO" IS NOT NULL
            GROUP BY TO_CHAR(T1."FECHA_ANALISIS_PLA_FECHA", 'YYYY-MM')
            ORDER BY MES_ANIO
        `;
        bindParams.centrosDeCostoJson = JSON.stringify(centrosDeCostoData);
 
        connection = await getConnection();
        const result = await connection.execute(sqlQuery, bindParams, { outFormat: oracledb.OUT_FORMAT_OBJECT });

        const atrasosPorMes = {};
        result.rows.forEach(row => {
            atrasosPorMes[row.MES_ANIO] = row.TOTAL_ATRASOS;
        });

        myCache.set(cacheKey, atrasosPorMes);
        res.json(atrasosPorMes);

    } catch (err) {
        console.error("❌ Error en /api/total-atrasos-por-mes:", err.message);
        res.status(500).json({
            error: "Error al obtener el total de atrasos por mes.",
            details: err.message,
            periodo: `${fechaInicio} a ${fechaFin}`
        });
    } finally {
        if (connection) {
            try { await connection.close(); } catch (e) { console.error(e); }
        }
    }
});

module.exports = router;
