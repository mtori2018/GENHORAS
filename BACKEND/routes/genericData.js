const express = require('express');
const router = express.Router();
const oracledb = require('oracledb');
const { getConnection } = require('../config/db');
const centrosDeCostoData = require('../utils/centrosDeCosto');
const { processRowWithNulls } = require('../utils/dataProcessing');

router.get('/generic-data', async (req, res) => {
    const { fechaInicio, fechaFin, negocio, unidadProd, tipoCeco, codCentroCosto, limit, nombre, turno } = req.query;
    let connection;

    if (!fechaInicio || !fechaFin) {
        return res.status(400).json({
            error: 'Los parámetros "fechaInicio" y "fechaFin" son requeridos para filtrar los datos.'
        });
    }

    try {
        const limitNum = limit ? parseInt(limit) : 1000000;

        let whereClauses = [
            `"FECHA_ANALISIS_PLA_FECHA" BETWEEN TO_DATE(:fechaInicio, 'YYYY-MM-DD') AND TO_DATE(:fechaFin, 'YYYY-MM-DD')`
        ];
        let bindParams = { fechaInicio, fechaFin, limitNum };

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
                if (tipoCeco && !centro["TipoCeco"]?.toLowerCase().includes(tipoCeco.toLowerCase())) {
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

        if (nombre) {
            whereClauses.push(`UPPER("NOMBRE_COMPLETO") LIKE UPPER('%' || :nombre || '%')`);
            bindParams.nombre = nombre;
        }

        if (turno && turno !== 'todos') {
            if (turno === 'diurno') {
                whereClauses.push(`(
                    "HORARIO_PROGR_ENTRADA" IS NOT NULL AND
                    "HORARIO_PROGR_ENTRADA" NOT IN ('LIBRE', 'libre', 'FESTIVO', 'festivo') AND
                    REGEXP_LIKE("HORARIO_PROGR_ENTRADA", '^[0-9]{2}:[0-9]{2}$') AND
                    "HORARIO_PROGR_ENTRADA" < '15:30'
                )`);

            } else if (turno === 'nocturno') {
                whereClauses.push(`(
                    "HORARIO_PROGR_ENTRADA" IS NOT NULL AND
                    "HORARIO_PROGR_ENTRADA" NOT IN ('LIBRE', 'libre', 'FESTIVO', 'festivo') AND
                    REGEXP_LIKE("HORARIO_PROGR_ENTRADA", '^[0-9]{2}:[0-9]{2}$') AND
                    "HORARIO_PROGR_ENTRADA" >= '15:30'
                )`);

            }
        }

        const sqlQuery = `
            SELECT * FROM (
                SELECT *
                FROM ${process.env.DB_SCHEMA}."INFO_GENHORAS"
                WHERE ${whereClauses.join(' AND ')}
                ORDER BY "FECHA_ANALISIS_PLA_FECHA" DESC, "RUT_COMPLETO_TRABAJADOR"
            )
            WHERE ROWNUM <= :limitNum
        `;

        connection = await getConnection();
        const result = await connection.execute(sqlQuery, bindParams, { outFormat: oracledb.OUT_FORMAT_OBJECT });

        const processedRows = result.rows.map(processRowWithNulls);

        res.json(processedRows);

    } catch (err) {
        console.error("❌ Error en /api/generic-data:", err.message);
        res.status(500).json({
            error: "Error al obtener datos genéricos.",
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