const express = require('express');
const router = express.Router();
const oracledb = require('oracledb');
const { getConnection } = require('../config/db');
const centrosDeCostoData = require('../utils/centrosDeCosto');
const { processRowWithNulls } = require('../utils/dataProcessing');

router.get('/dashboard-data', async (req, res) => {
    const { fechaInicio, fechaFin, negocio, unidadProd, tipoCeco, codCentroCosto } = req.query;
    let connection;

    if (!fechaInicio || !fechaFin) {
        return res.status(400).json({
            error: 'Los parámetros "fechaInicio" y "fechaFin" son requeridos para el dashboard.'
        });
    }

    try {
        const limitNum = 1000;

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

        const sqlQuery = `
            SELECT * FROM (
                SELECT *
                FROM ${process.env.DB_SCHEMA}."INFO_GENHORAS"
                WHERE ${whereClauses.join(' AND ')}
                ORDER BY "FECHA_ANALISIS_PLA_FECHA" DESC
            )
            WHERE ROWNUM <= :limitNum
        `;

        connection = await getConnection();
        const result = await connection.execute(sqlQuery, bindParams, { outFormat: oracledb.OUT_FORMAT_OBJECT });

        const processedRows = result.rows.map(processRowWithNulls);

        const totalRegistros = processedRows.length;
        const registrosConAusencia = processedRows.filter(row =>
            row.CONT_DIA_AUSENCIA && parseFloat(row.CONT_DIA_AUSENCIA) > 0
        ).length;
        const registrosConHE = processedRows.filter(row =>
            row.TOTAL_HE_H_H && parseFloat(row.TOTAL_HE_H_H) > 0
        ).length;
        const registrosConAtraso = processedRows.filter(row =>
            row.DIA_CON_ATRASO && parseFloat(row.DIA_CON_ATRASO) > 0
        ).length;

        const tasaAusentismo = totalRegistros > 0 ? ((registrosConAusencia / totalRegistros) * 100).toFixed(1) : '0.0';
        const tasaHE = totalRegistros > 0 ? ((registrosConHE / totalRegistros) * 100).toFixed(1) : '0.0';
        const tasaAtrasos = totalRegistros > 0 ? ((registrosConAtraso / totalRegistros) * 100).toFixed(1) : '0.0';

        const dashboardData = {
            kpis: [
                { title: 'Tasa de Ausentismo', value: `${tasaAusentismo}%`, color: 'text-red-500' },
                { title: 'Registros con Horas Extra', value: `${tasaHE}%`, color: 'text-orange-500' },
                { title: 'Tasa de Atrasos', value: `${tasaAtrasos}%`, color: 'text-yellow-500'},
                { title: 'Total Registros', value: totalRegistros, color: 'text-blue-500' }
            ],
            chartData: [],
            performancePorCentroCosto: [],
            topLatecomers: [],
            absenceReasons: [
                { name: 'Ausencias', value: registrosConAusencia },
                { name: 'Atrasos', value: registrosConAtraso },
                { name: 'Horas Extra', value: registrosConHE }
            ],
            alerts: [
                {
                    type: 'Información',
                    text: `Datos del período ${fechaInicio} a ${fechaFin} - ${totalRegistros} registros procesados`,
                    ruts: []
                }
            ],
            managementActions: []
        };

        res.json(dashboardData);

    } catch (err) {
        console.error("❌ Error en /api/dashboard-data:", err.message);
        res.status(500).json({
            error: "Error al generar dashboard.",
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