const express = require('express');
const router = express.Router();
const oracledb = require('oracledb');
const { getConnection } = require('../config/db');

router.get('/all-employees', async (req, res) => {
    let connection;
    try {
        connection = await getConnection();
        const result = await connection.execute(
            `SELECT DISTINCT "RUT_COMPLETO_TRABAJADOR" as rut, "NOMBRE_COMPLETO" as nombre FROM ${process.env.DB_SCHEMA}."INFO_GENHORAS" ORDER BY "NOMBRE_COMPLETO"`,
            [],
            { outFormat: oracledb.OUT_FORMAT_OBJECT }
        );
        res.json(result.rows);
    } catch (err) {
        console.error("❌ Error en /api/all-employees:", err.message);
        res.status(500).json({ error: "Error al obtener todos los empleados." });
    } finally {
        if (connection) {
            try { await connection.close(); } catch (e) { console.error(e); }
        }
    }
});

module.exports = router;