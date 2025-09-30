const express = require('express');
const router = express.Router();
const oracledb = require('oracledb');
const { getConnection } = require('../config/db');
const centrosDeCostoData = require('../utils/centrosDeCosto');

router.get('/employees', async (req, res) => {
    console.log('DEBUG: Ruta /api/employees alcanzada.'); // Nuevo log para confirmar que la ruta se está llamando
    const {
        fechaInicio,
        fechaFin,
        negocio,
        unidadProd,
        unidad,
        tipoCeco,
        codCentroCosto,
        centroCosto,
        comportamiento,
        turno
    } = req.query;

    const finalUnidadProd = unidadProd || unidad;
    const finalCentroCosto = codCentroCosto || centroCosto;
    let connection;

    if (!fechaInicio || !fechaFin) {
        return res.status(400).json({
            error: 'Los parámetros "fechaInicio" y "fechaFin" son requeridos para obtener empleados.'
        });
    }

    try {
        let whereClauses = [
            `"FECHA_ANALISIS_PLA_FECHA" BETWEEN TO_DATE(:fechaInicio, 'YYYY-MM-DD') AND TO_DATE(:fechaFin, 'YYYY-MM-DD')`
        ];
        let bindParams = { fechaInicio, fechaFin };

        let allowedCecoCodes = [];
        if (finalCentroCosto) {
            allowedCecoCodes = [finalCentroCosto];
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
                if (finalUnidadProd && !centro["UnidadProd"]?.toLowerCase().includes(finalUnidadProd.toLowerCase())) {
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

        console.log('DEBUG: req.query:', req.query);
        console.log('DEBUG: finalUnidadProd:', finalUnidadProd);
        console.log('DEBUG: finalCentroCosto:', finalCentroCosto);
        console.log('DEBUG: allowedCecoCodes:', allowedCecoCodes);


        if (allowedCecoCodes.length > 0) {
            const cecoBinds = allowedCecoCodes.map((code, index) => {
                const bindName = `ceco${index}`;
                bindParams[bindName] = code;
                return `:${bindName}`;
            });
            whereClauses.push(`"COD_CENTRO_COSTO" IN (${cecoBinds.join(', ')})`);
        } else if (negocio || finalUnidadProd || tipoCeco || finalCentroCosto) {
            // Si se aplicaron filtros de negocio/unidad/ceco y no se encontraron códigos de centro de costo,
            // significa que no hay resultados para esos filtros.
            // En este caso, forzamos una condición que no devolverá resultados.
            whereClauses.push(`1 = 0`);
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
            SELECT DISTINCT "RUT_COMPLETO_TRABAJADOR", "NOMBRE_COMPLETO", "COD_CENTRO_COSTO"
            FROM ${process.env.DB_SCHEMA}."INFO_GENHORAS"
            WHERE ${whereClauses.join(' AND ')}
            AND "RUT_COMPLETO_TRABAJADOR" IS NOT NULL
            AND "NOMBRE_COMPLETO" IS NOT NULL
            ORDER BY "NOMBRE_COMPLETO"
        `;

        console.log('DEBUG: SQL Query:', sqlQuery);
        console.log('DEBUG: Bind Params:', bindParams);

        connection = await getConnection();
        const result = await connection.execute(sqlQuery, bindParams, { outFormat: oracledb.OUT_FORMAT_OBJECT });

        let mappedEmployees = result.rows.map(row => ({
            RUT_COMPLETO_TRABAJADOR: row.RUT_COMPLETO_TRABAJADOR,
            NOMBRE_COMPLETO: row.NOMBRE_COMPLETO,
            COD_CENTRO_COSTO: row.COD_CENTRO_COSTO || null,
            rut: row.RUT_COMPLETO_TRABAJADOR,
            nombre: row.NOMBRE_COMPLETO,
            centro_costo: row.COD_CENTRO_COSTO || null
        }));

        if (comportamiento) {

            let comportamientoQuery = '';

            if (comportamiento === 'tarde') {
                comportamientoQuery = `
                    SELECT DISTINCT "RUT_COMPLETO_TRABAJADOR", "NOMBRE_COMPLETO"
                    FROM (
                        SELECT
                            "RUT_COMPLETO_TRABAJADOR",
                            "NOMBRE_COMPLETO",
                            SUM(CASE WHEN "LLEGO_TEMPRANO_ENTRADA" = 1 THEN 1 ELSE 0 END) as llegadas_tempranas,
                            SUM(CASE WHEN "MINUTOS_TARDE_ENTRADA" > 0 THEN 1 ELSE 0 END) as llegadas_tardias,
                            SUM(CASE WHEN "LLEGO_TEMPRANO_ENTRADA" = 0 AND "MINUTOS_TARDE_ENTRADA" = 0 AND "HORARIO_PROGR_ENTRADA" IS NOT NULL AND "HORARIO_REAL_ENTRADA" IS NOT NULL THEN 1 ELSE 0 END) as llegadas_puntuales,
                            COUNT(*) as total_registros
                        FROM ${process.env.DB_SCHEMA}."INFO_GENHORAS"
                        WHERE ${whereClauses.join(' AND ')}
                        AND "HORARIO_PROGR_ENTRADA" IS NOT NULL
                        AND "HORARIO_REAL_ENTRADA" IS NOT NULL
                        AND ("DIA_LIBRE" = 0 OR "DIA_LIBRE" IS NULL)
                        GROUP BY "RUT_COMPLETO_TRABAJADOR", "NOMBRE_COMPLETO"
                        HAVING COUNT(*) > 0
                    )
                    WHERE llegadas_tardias >= llegadas_tempranas
                    AND llegadas_tardias >= llegadas_puntuales
                    AND llegadas_tardias > 0
                `;
            } else if (comportamiento === 'temprano') {
                comportamientoQuery = `
                    SELECT DISTINCT "RUT_COMPLETO_TRABAJADOR", "NOMBRE_COMPLETO"
                    FROM (
                        SELECT
                            "RUT_COMPLETO_TRABAJADOR",
                            "NOMBRE_COMPLETO",
                            SUM(CASE WHEN "LLEGO_TEMPRANO_ENTRADA" = 1 THEN 1 ELSE 0 END) as llegadas_tempranas,
                            SUM(CASE WHEN "MINUTOS_TARDE_ENTRADA" > 0 THEN 1 ELSE 0 END) as llegadas_tardias,
                            SUM(CASE WHEN "LLEGO_TEMPRANO_ENTRADA" = 0 AND "MINUTOS_TARDE_ENTRADA" = 0 AND "HORARIO_PROGR_ENTRADA" IS NOT NULL AND "HORARIO_REAL_ENTRADA" IS NOT NULL THEN 1 ELSE 0 END) as llegadas_puntuales
                        FROM ${process.env.DB_SCHEMA}."INFO_GENHORAS"
                        WHERE ${whereClauses.join(' AND ')}
                        AND "HORARIO_PROGR_ENTRADA" IS NOT NULL
                        AND "HORARIO_REAL_ENTRADA" IS NOT NULL
                        AND ("DIA_LIBRE" = 0 OR "DIA_LIBRE" IS NULL)
                        GROUP BY "RUT_COMPLETO_TRABAJADOR", "NOMBRE_COMPLETO"
                        HAVING COUNT(*) > 0
                    )
                    WHERE llegadas_tempranas >= llegadas_tardias
                    AND llegadas_tempranas >= llegadas_puntuales
                    AND llegadas_tempranas > 0
                `;
            } else if (comportamiento === 'puntual') {
                comportamientoQuery = `
                    SELECT DISTINCT "RUT_COMPLETO_TRABAJADOR", "NOMBRE_COMPLETO"
                    FROM (
                        SELECT
                            "RUT_COMPLETO_TRABAJADOR",
                            "NOMBRE_COMPLETO",
                            SUM(CASE WHEN "LLEGO_TEMPRANO_ENTRADA" = 1 THEN 1 ELSE 0 END) as llegadas_tempranas,
                            SUM(CASE WHEN "MINUTOS_TARDE_ENTRADA" > 0 THEN 1 ELSE 0 END) as llegadas_tardias,
                            SUM(CASE WHEN "LLEGO_TEMPRANO_ENTRADA" = 0 AND "MINUTOS_TARDE_ENTRADA" = 0 AND "HORARIO_PROGR_ENTRADA" IS NOT NULL AND "HORARIO_REAL_ENTRADA" IS NOT NULL THEN 1 ELSE 0 END) as llegadas_puntuales
                        FROM ${process.env.DB_SCHEMA}."INFO_GENHORAS"
                        WHERE ${whereClauses.join(' AND ')}
                        AND "HORARIO_PROGR_ENTRADA" IS NOT NULL
                        AND "HORARIO_REAL_ENTRADA" IS NOT NULL
                        AND ("DIA_LIBRE" = 0 OR "DIA_LIBRE" IS NULL)
                        GROUP BY "RUT_COMPLETO_TRABAJADOR", "NOMBRE_COMPLETO"
                        HAVING COUNT(*) > 0
                    )
                    WHERE llegadas_puntuales >= llegadas_tempranas
                    AND llegadas_puntuales >= llegadas_tardias
                    AND llegadas_puntuales > 0
                `;
            }

            if (comportamientoQuery) {
                const comportamientoResult = await connection.execute(comportamientoQuery, bindParams, { outFormat: oracledb.OUT_FORMAT_OBJECT });

                const rutsValidos = new Set(comportamientoResult.rows.map(t => t.RUT_COMPLETO_TRABAJADOR));
                mappedEmployees = mappedEmployees.filter(emp => rutsValidos.has(emp.RUT_COMPLETO_TRABAJADOR));
            }
        }

        res.json(mappedEmployees);

    } catch (err) {
        console.error("❌ Error en /api/employees:", err.message);
        res.status(500).json({
            error: "Error al obtener empleados.",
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