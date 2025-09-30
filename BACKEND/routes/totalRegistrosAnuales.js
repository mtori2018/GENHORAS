const express = require('express');
const router = express.Router();
const oracledb = require('oracledb');
const { getConnection } = require('../config/db');

router.get('/', async (req, res) => {
    let connection;
    try {
        const today = new Date();
        const year = today.getFullYear();
        const fechaInicio = new Date(year, 0, 1).toISOString().split('T')[0];
        const fechaFin = today.toISOString().split('T')[0];

        const sqlQuery = `
            SELECT COUNT(DISTINCT "RUT_COMPLETO_TRABAJADOR") AS total
            FROM ${process.env.DB_SCHEMA}."INFO_GENHORAS"
            WHERE "FECHA_ANALISIS_PLA_FECHA" BETWEEN TO_DATE(:fechaInicio, 'YYYY-MM-DD') AND TO_DATE(:fechaFin, 'YYYY-MM-DD')
        `;
        
        const bindParams = { fechaInicio, fechaFin };

        connection = await getConnection();
        const result = await connection.execute(sqlQuery, bindParams, { outFormat: oracledb.OUT_FORMAT_OBJECT });

        const total = result.rows.length > 0 ? result.rows[0].TOTAL : 0;

        res.json({ total });

    } catch (error) {
        console.error("Error en /api/total-registros-anuales:", error.message);
        res.status(500).json({
            error: 'Error al obtener el total de registros anuales.',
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
