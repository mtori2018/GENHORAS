const express = require('express');
const router = express.Router();

router.get('/indicators-data', async (req, res) => {
    const { fechaInicio, fechaFin, negocio, unidadProd, tipoCeco, codCentroCosto } = req.query;

    if (!fechaInicio || !fechaFin) {
        return res.status(400).json({
            error: 'Los parámetros "fechaInicio" y "fechaFin" son requeridos para indicadores.'
        });
    }

    try {

        res.json([]);

    } catch (err) {
        console.error("❌ Error en /api/indicators-data:", err.message);
        res.status(500).json({
            error: "Error al obtener indicadores.",
            details: err.message,
            periodo: `${fechaInicio} a ${fechaFin}`
        });
    }
});

module.exports = router;