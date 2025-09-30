const fs = require('fs');
const path = require('path');

let centrosDeCostoData = {};

try {
    const centrosCostosPath = path.join(__dirname, '../centro_costos.json');
    const centrosCostosRaw = fs.readFileSync(centrosCostosPath, 'utf8');
    centrosDeCostoData = JSON.parse(centrosCostosRaw);
} catch (error) {
    console.error('❌ Error al cargar centro_costos.json:', error.message);
    centrosDeCostoData = {}; // Continuar con objeto vacío
}

module.exports = centrosDeCostoData;