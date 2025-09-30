const express = require('express');
const router = express.Router();
const { getConnection } = require('../config/db'); // Importar getConnection en lugar de db

// GET /api/permisos-detalle
// Obtiene el detalle de permisos para un trabajador específico
router.get('/', async (req, res) => {
  const { fechaInicio, fechaFin, rut } = req.query;

  if (!fechaInicio || !fechaFin || !rut) {
    return res.status(400).json({ error: 'Los parámetros fechaInicio, fechaFin y rut son obligatorios.' });
  }

  let connection;
  try {
    connection = await getConnection();
    console.log('Parámetros recibidos en /api/permisos-detalle:', { fechaInicio, fechaFin, rut });
    const query = `
      SELECT
        FECHA_ANALISIS_PLA_FECHA AS FECHA,
        JUSTIFICACION_NOMBRE AS MOTIVO,
        JUSTIFICACION_JORNADA AS JORNADA
      FROM
        ${process.env.DB_SCHEMA}."INFO_GENHORAS"
      WHERE
        "RUT_COMPLETO_TRABAJADOR" = :rut AND
        "FECHA_ANALISIS_PLA_FECHA" >= TO_DATE(:fechaInicio, 'YYYY-MM-DD') AND
        "FECHA_ANALISIS_PLA_FECHA" <= TO_DATE(:fechaFin, 'YYYY-MM-DD') AND
        "JUSTIFICACION_TIPO" LIKE '%Permiso%'
      ORDER BY
        "FECHA_ANALISIS_PLA_FECHA"
    `;
    
    const params = {
      rut,
      fechaInicio,
      fechaFin
    };

    const result = await connection.execute(query, params);
    res.json(result.rows);
  } catch (error) {
    console.error('Error detallado al obtener permisos:', error);
    res.status(500).json({
      error: 'Error interno del servidor al obtener detalle de permisos.',
      dbError: error.message
    });
  } finally {
    if (connection) {
      try {
        await connection.close();
      } catch (err) {
        console.error('Error al cerrar la conexión:', err);
      }
    }
  }
});

module.exports = router;