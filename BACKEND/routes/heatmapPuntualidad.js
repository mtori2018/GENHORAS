const express = require('express');
const router = express.Router();
const oracledb = require('oracledb');
const { getConnection } = require('../config/db');
const myCache = require('../utils/cache');
const centrosDeCostoData = require('../utils/centrosDeCosto');
const { timeToMinutes } = require('../utils/dataProcessing');

router.get('/heatmap-puntualidad', async (req, res) => {
    const { fechaInicio, fechaFin, negocio, unidadProd, codCentroCosto } = req.query;
    let connection;

    if (!fechaInicio || !fechaFin) {
        return res.status(400).json({
            error: 'Los parámetros "fechaInicio" y "fechaFin" son requeridos para el mapa de calor.'
        });
    }

    const cacheKey = `heatmap-puntualidad-${JSON.stringify(req.query)}`;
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
            if (allowedCecoCodes.length > 999) {
                let cecoClauses = [];
                for (let i = 0; i < allowedCecoCodes.length; i += 999) {
                    const chunk = allowedCecoCodes.slice(i, i + 999);
                    const cecoBinds = chunk.map((code, index) => {
                        const bindName = `ceco${i + index}`;
                        bindParams[bindName] = code;
                        return `:${bindName}`;
                    });
                    cecoClauses.push(`"COD_CENTRO_COSTO" IN (${cecoBinds.join(', ')})`);
                }
                whereClauses.push(`(${cecoClauses.join(' OR ')})`);
            } else {
                const cecoBinds = allowedCecoCodes.map((code, index) => {
                    const bindName = `ceco${index}`;
                    bindParams[bindName] = code;
                    return `:${bindName}`;
                });
                whereClauses.push(`"COD_CENTRO_COSTO" IN (${cecoBinds.join(', ')})`);
            }
        }

        const totalEmpleadosQuery = `
            SELECT COUNT(DISTINCT "RUT_COMPLETO_TRABAJADOR") AS TOTAL_EMPLEADOS
            FROM ${process.env.DB_SCHEMA}."INFO_GENHORAS"
            WHERE ${whereClauses.join(' AND ')}
        `;

        const sqlQuery = `
            SELECT
                "FECHA_ANALISIS_PLA_FECHA",
                "HORARIO_PROGR_ENTRADA",
                "HORARIO_REAL_ENTRADA",
                "RUT_COMPLETO_TRABAJADOR",
                "NOMBRE_COMPLETO",
                "COD_CENTRO_COSTO",
                "DESC_CENTRO_COSTO"
            FROM ${process.env.DB_SCHEMA}."INFO_GENHORAS"
            WHERE ${whereClauses.join(' AND ')}
            AND "HORARIO_PROGR_ENTRADA" IS NOT NULL
            AND "HORARIO_REAL_ENTRADA" IS NOT NULL
            ORDER BY "FECHA_ANALISIS_PLA_FECHA"
        `;

        connection = await getConnection();
        
        const [totalEmpleadosResult, result] = await Promise.all([
            connection.execute(totalEmpleadosQuery, bindParams, { outFormat: oracledb.OUT_FORMAT_OBJECT }),
            connection.execute(sqlQuery, bindParams, { outFormat: oracledb.OUT_FORMAT_OBJECT })
        ]);

        const totalEmpleados = totalEmpleadosResult.rows[0]?.TOTAL_EMPLEADOS || 0;

        const processedRows = result.rows.map(row => {
            const processedRow = { ...row };
            const esModificada = processedRow.HORARIO_REAL_ENTRADA && typeof processedRow.HORARIO_REAL_ENTRADA === 'string' && processedRow.HORARIO_REAL_ENTRADA.startsWith('@');
            const horarioRealLimpio = esModificada ? processedRow.HORARIO_REAL_ENTRADA.substring(1) : processedRow.HORARIO_REAL_ENTRADA;

            const horarioProgrEntradaMin = timeToMinutes(processedRow.HORARIO_PROGR_ENTRADA);
            const horarioRealEntradaMin = timeToMinutes(horarioRealLimpio);

            if (esModificada) {
                processedRow.ESTADO_PUNTUALIDAD = 'modificada';
            } else if (horarioProgrEntradaMin !== null && horarioRealEntradaMin !== null) {
                const diferenciaEntradaMin = horarioRealEntradaMin - horarioProgrEntradaMin;

                if (diferenciaEntradaMin < 0) {
                    processedRow.ESTADO_PUNTUALIDAD = 'temprano';
                } else if (diferenciaEntradaMin > 0) {
                    processedRow.ESTADO_PUNTUALIDAD = 'tarde';
                } else {
                    processedRow.ESTADO_PUNTUALIDAD = 'puntual';
                }
                processedRow.MINUTOS_TARDE_ENTRADA = diferenciaEntradaMin > 0 ? diferenciaEntradaMin : 0;
            } else {
                processedRow.ESTADO_PUNTUALIDAD = 'sin_datos';
                processedRow.MINUTOS_TARDE_ENTRADA = 0;
            }

            if (processedRow.FECHA_ANALISIS_PLA_FECHA) {
                try {
                    const fecha = new Date(processedRow.FECHA_ANALISIS_PLA_FECHA);
                    processedRow.FECHA_FORMATEADA = fecha.toISOString().split('T')[0];
                } catch (e) {
                    processedRow.FECHA_FORMATEADA = processedRow.FECHA_ANALISIS_PLA_FECHA;
                }
            }

            const centroCostoInfo = centrosDeCostoData[processedRow.COD_CENTRO_COSTO] || {};

            return {
                fecha: processedRow.FECHA_FORMATEADA,
                estado_puntualidad: processedRow.ESTADO_PUNTUALIDAD,
                minutos_atraso: processedRow.MINUTOS_ATRASO,
                minutos_tarde_entrada: processedRow.MINUTOS_TARDE_ENTRADA,
                horario_progr_entrada: processedRow.HORARIO_PROGR_ENTRADA,
                horario_real_entrada: processedRow.HORARIO_REAL_ENTRADA,
                dia_semana: processedRow.DIA_SEMANA,
                rut: processedRow.RUT_COMPLETO_TRABAJADOR,
                nombre: processedRow.NOMBRE_COMPLETO,
                cod_centro_costo: processedRow.COD_CENTRO_COSTO,
                centro_costo: processedRow.DESC_CENTRO_COSTO,
                negocio: centroCostoInfo['Nivel 1'] || 'Sin Negocio',
                unidad_prod: centroCostoInfo['UnidadProd'] || 'Sin Unidad Productiva',
            };
        });

        const responseData = {
            periodo: { fechaInicio, fechaFin },
            datos: processedRows,
            totalEmpleados: totalEmpleados
        };

        myCache.set(cacheKey, responseData);
        res.json(responseData);

    } catch (err) {
        console.error("❌ Error en /api/heatmap-puntualidad:", err.message);
        res.status(500).json({
            error: "Error al obtener datos para el mapa de calor.",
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
