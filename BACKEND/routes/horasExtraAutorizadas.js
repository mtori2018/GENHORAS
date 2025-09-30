const path = require('path');
const express = require('express');
const router = express.Router();
const oracledb = require('oracledb');
const { getConnection } = require('../config/db');
const centrosDeCostoData = require('../utils/centrosDeCosto');
const { timeToMinutes, minutesToTime } = require('../utils/dataProcessing');
const { getPermanenciaAutorizadaTotal } = require(path.join(__dirname, '../src/services/permanenciaAutorizada.service.js'));
const { getHorasExtrasKeyInfo } = require(path.join(__dirname, '../src/services/horasExtrasKeyInfo.service.js')); // Nuevo servicio
const { toHoursExpr } = require(path.join(__dirname, '../src/repositories/genhoras.repo.js'));
const diasEspeciales = require('../utils/diasEspeciales.json'); // Cargar el JSON de días especiales

router.get('/horas-extra-autorizadas', async (req, res) => {
    const { fechaInicio, fechaFin, rutTrabajador, negocio, unidadProd, tipoCeco, codCentroCosto, turno } = req.query;
    let connection;

    if (!fechaInicio || !fechaFin) {
        return res.status(400).json({
            error: 'Los parámetros "fechaInicio" y "fechaFin" son requeridos.'
        });
    }

    try {
        let whereClauses = [
            `"FECHA_ANALISIS_PLA_FECHA" BETWEEN TO_DATE(:fechaInicio, 'YYYY-MM-DD') AND TO_DATE(:fechaFin, 'YYYY-MM-DD')`,
            `"HORA_MIN_PERMANENCIA_AUTORIZADA" IS NOT NULL`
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

        if (rutTrabajador) {
            whereClauses.push(`"RUT_COMPLETO_TRABAJADOR" = :rutTrabajador`);
            bindParams.rutTrabajador = rutTrabajador;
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
            SELECT
                "RUT_COMPLETO_TRABAJADOR",
                "NOMBRE_COMPLETO",
                TO_CHAR("FECHA_ANALISIS_PLA_FECHA", 'YYYY-MM-DD') AS FECHA,
                ${toHoursExpr('"HORA_MIN_PERMANENCIA_AUTORIZADA"')} AS HORASEXTRAS,
                "AREA",
                "COD_CENTRO_COSTO"
            FROM ${process.env.DB_SCHEMA}."INFO_GENHORAS"
            WHERE ${whereClauses.join(' AND ')}
            ORDER BY "FECHA_ANALISIS_PLA_FECHA", "NOMBRE_COMPLETO"
        `;

        connection = await getConnection();
        const result = await connection.execute(sqlQuery, bindParams, { outFormat: oracledb.OUT_FORMAT_OBJECT });

        const processedRows = result.rows.map(row => {
            const cecoKey = String(row.COD_CENTRO_COSTO);
            const cecoInfo = centrosDeCostoData[cecoKey];
            return {
                rut: row.RUT_COMPLETO_TRABAJADOR,
                nombre: row.NOMBRE_COMPLETO,
                fecha: row.FECHA,
                horasExtras: row.HORASEXTRAS,
                negocio: cecoInfo ? cecoInfo['Nivel 1'] : (row.AREA || 'Sin Negocio'),
                unidadProductiva: cecoInfo ? cecoInfo.UnidadProd : (row.AREA || 'Sin Unidad Productiva'),
                centroCosto: cecoInfo ? cecoInfo.CentroCosto : (row.COD_CENTRO_COSTO || 'Sin Centro de Costo')
            };
        });

        res.json(processedRows);

    } catch (err) {
        console.error("❌ Error en /api/horas-extras-trabajadores-autorizados:", err.message);
        res.status(500).json({
            error: "Error al obtener el detalle de trabajadores con horas extras autorizadas.",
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
