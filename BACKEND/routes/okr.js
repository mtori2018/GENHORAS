const express = require('express');
const router = express.Router();
const fs = require('fs/promises');
const path = require('path');

const okrFilePath = path.join(__dirname, '../okr.json');

// GET /api/okr - Obtener los datos actuales de OKR
router.get('/', async (req, res) => {
  try {
    const data = await fs.readFile(okrFilePath, 'utf-8');
    res.json(JSON.parse(data));
  } catch (error) {
    console.error('Error al leer el archivo OKR:', error);
    res.status(500).json({ message: 'Error interno del servidor' });
  }
});

// POST /api/okr - Actualizar los datos de OKR y guardar en el historial
router.post('/', async (req, res) => {
  try {
    const newOkrData = req.body;

    // Leer el archivo actual
    const fileContent = await fs.readFile(okrFilePath, 'utf-8');
    const okrData = JSON.parse(fileContent);

    // Guardar el estado anterior en el historial
    const historyEntry = {
      timestamp: new Date().toISOString(),
      data: okrData.current,
    };
    okrData.history.push(historyEntry);

    // Actualizar el estado actual
    okrData.current = newOkrData;

    // Escribir los cambios en el archivo
    await fs.writeFile(okrFilePath, JSON.stringify(okrData, null, 2));

    res.status(200).json({ message: 'Datos OKR actualizados correctamente' });
  } catch (error) {
    console.error('Error al escribir en el archivo OKR:', error);
    res.status(500).json({ message: 'Error interno del servidor' });
  }
});

// DELETE /api/okr/history/:timestamp - Borrar una entrada específica del historial
router.delete('/history/:timestamp', async (req, res) => {
  try {
    const { timestamp } = req.params;

    // Leer el archivo actual
    const fileContent = await fs.readFile(okrFilePath, 'utf-8');
    const okrData = JSON.parse(fileContent);

    // Filtrar el historial para eliminar la entrada con el timestamp coincidente
    const initialLength = okrData.history.length;
    okrData.history = okrData.history.filter(entry => entry.timestamp !== timestamp);

    if (okrData.history.length === initialLength) {
      return res.status(404).json({ message: 'No se encontró la entrada del historial' });
    }

    // Escribir los cambios en el archivo
    await fs.writeFile(okrFilePath, JSON.stringify(okrData, null, 2));

    res.status(200).json({ message: 'Entrada del historial borrada correctamente' });
  } catch (error) {
    console.error('Error al borrar la entrada del historial OKR:', error);
    res.status(500).json({ message: 'Error interno del servidor' });
  }
});

module.exports = router;
