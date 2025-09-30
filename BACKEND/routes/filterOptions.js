const express = require('express');
const router = express.Router();
const centrosDeCostoData = require('../utils/centrosDeCosto');

router.get('/filter-options', (req, res) => {
    try {
        const negociosSet = new Set();
        const unidadProdSet = new Set();
        const tipocecoSet = new Set();
        const centrosDeCosto = [];

        Object.keys(centrosDeCostoData).forEach(codigo => {
            const centro = centrosDeCostoData[codigo];

            if (centro['Nivel 1']) negociosSet.add(centro['Nivel 1']);
            if (centro['UnidadProd']) unidadProdSet.add(centro['UnidadProd']);
            if (centro['TipoCeco']) tipocecoSet.add(centro['TipoCeco']);

            centrosDeCosto.push({
                codigo: centro.CentroCosto,
                descripcion: centro['Descripcion Ceco'],
                negocio: centro['Nivel 1'],
                unidad: centro['Unidad'],
                unidadProd: centro['UnidadProd'],
                tipoCeco: centro['TipoCeco']
            });
        });

        res.json({
            negocios: Array.from(negociosSet).sort(),
            unidadProd: Array.from(unidadProdSet).sort(),
            tipoCeco: Array.from(tipocecoSet).sort(),
            centrosDeCosto: centrosDeCosto.sort((a, b) => a.codigo - b.codigo),
            fullMap: centrosDeCostoData
        });
    } catch (err) {
        console.error("❌ Error al cargar filtros:", err.message);
        res.status(500).json({ error: "No se pudo procesar el archivo de configuración de filtros." });
    }
});

module.exports = router;