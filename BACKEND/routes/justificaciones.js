const express = require('express');
const router = express.Router();
const oracledb = require('oracledb');
const { getConnection } = require('../config/db');
const myCache = require('../utils/cache');
const centrosDeCostoData = require('../utils/centrosDeCosto');

router.get('/justificaciones', async (req, res) => {
    const { fechaInicio, fechaFin, negocio, unidadProd, tipoCeco, codCentroCosto, nombre, rut, turno } = req.query;
    let connection;

    if (!fechaInicio || !fechaFin) {
        return res.status(400).json({
            error: 'Los parámetros "fechaInicio" y "fechaFin" son requeridos.'
        });
    }

    const cacheKey = `justificaciones-${JSON.stringify(req.query)}`;
    const cachedData = myCache.get(cacheKey);
    if (cachedData) {
        return res.json(cachedData);
    }

    try {
        connection = await getConnection();
        let whereClauses = [`"FECHA_ANALISIS_PLA_FECHA" BETWEEN TO_DATE(:fechaInicio, 'YYYY-MM-DD') AND TO_DATE(:fechaFin, 'YYYY-MM-DD')`];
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

        if (rut) {
            whereClauses.push(`"RUT_COMPLETO_TRABAJADOR" = :rut`);
            bindParams.rut = rut;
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

        const query = `
            SELECT
                JUSTIFICACION_NOMBRE,
                COUNT(*) as count,
                RTRIM(XMLAGG(XMLELEMENT(E,
                    RUT_COMPLETO_TRABAJADOR || '::' ||
                    NOMBRE_COMPLETO || '::' ||
                    TO_CHAR(FECHA_ANALISIS_PLA_FECHA, 'YYYY-MM-DD') || '::' ||
                    NVL(HORARIO_PROGR_ENTRADA, ' ') || '::' ||
                    NVL(HORARIO_REAL_ENTRADA, ' ') || '::' ||
                    NVL(HORARIO_PROGR_SALIDA, ' ') || '::' ||
                    NVL(HORARIO_REAL_SALIDA, ' ') || '::' ||
                    NVL(HORA_MIN_JUSTIFICADAS, ' ') || '::' ||
                    NVL(JUSTIFICACION_TIPO, ' ')
                || '; ') ORDER BY FECHA_ANALISIS_PLA_FECHA).EXTRACT('//text()').GETCLOBVAL(), '; ') as details
            FROM ${process.env.DB_SCHEMA}."INFO_GENHORAS"
            WHERE JUSTIFICACION_NOMBRE IS NOT NULL AND ${whereClauses.join(' AND ')}
            GROUP BY JUSTIFICACION_NOMBRE
            ORDER BY count DESC
        `;

        const result = await connection.execute(query, bindParams, { outFormat: oracledb.OUT_FORMAT_OBJECT, fetchInfo: { "DETAILS": { type: oracledb.STRING } } });
        
        const responseData = result.rows.map(row => {
            const detailsString = row.DETAILS || '';
            return {
                nombre: row.JUSTIFICACION_NOMBRE,
                cantidad: row.COUNT,
                detalles: detailsString.split('; ').map(detail => {
                    const parts = detail.split('::');
                    return {
                        rut: parts[0],
                        nombre: parts[1],
                        fecha: parts[2],
                        horario_progr_entrada: parts[3] ? parts[3].trim() : null,
                        horario_real_entrada: parts[4] ? parts[4].trim() : null,
                        horario_progr_salida: parts[5] ? parts[5].trim() : null,
                        horario_real_salida: parts[6] ? parts[6].trim() : null,
                        hora_min_justificadas: parts[7] ? parts[7].trim() : null,
                        justificacion_tipo: parts[8] ? parts[8].trim() : null,
                    };
                })
            };
        });

        myCache.set(cacheKey, responseData);
        res.json(responseData);

    } catch (err) {
        console.error("❌ Error en /api/justificaciones:", err.message);
        res.status(500).json({
            error: "Error al obtener datos de justificaciones.",
            details: err.message
        });
    } finally {
        if (connection) {
            try {
                await connection.close();
            } catch (e) {
                console.error(e);
            }
        }
    }
});

module.exports = router;