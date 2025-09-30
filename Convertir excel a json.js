// convertir.js

const XLSX = require('xlsx');
const fs = require('fs');

// --- Configuración ---
const RUTA_EXCEL = "Maestro_Indicadores_Produccion_Planta.xlsx";     // Reemplaza con el nombre de tu archivo Excel
const NOMBRE_HOJA = 'Maestro_Cecos';                     // Reemplaza con el nombre de la hoja dentro del Excel
const COLUMNA_LLAVE = 'CentroCosto';             // La columna que se usará como llave principal en el JSON
const RUTA_SALIDA_JSON = './lookup_centro_costo.json'; // Nombre del archivo JSON que se creará

try {
    // 1. Leer el archivo Excel
    const workbook = XLSX.readFile(RUTA_EXCEL);
    const sheet = workbook.Sheets[NOMBRE_HOJA];

    if (!sheet) {
        throw new Error(`No se encontró la hoja "${NOMBRE_HOJA}" en el archivo.`);
    }

    // 2. Convertir la hoja a un array de objetos JSON
    const dataArray = XLSX.utils.sheet_to_json(sheet);

    // 3. Transformar el array al formato { "llave": { datos... } }
    const dataJson = dataArray.reduce((obj, row) => {
        const key = row[COLUMNA_LLAVE];
        if (key) {
            obj[key] = row;
        }
        return obj;
    }, {});

    // 4. Escribir el objeto en un nuevo archivo JSON
    fs.writeFileSync(RUTA_SALIDA_JSON, JSON.stringify(dataJson, null, 2));

    console.log(`✅ ¡Éxito! El archivo ${RUTA_EXCEL} ha sido convertido a ${RUTA_SALIDA_JSON}`);

} catch (error) {
    console.error('❌ ERROR al convertir el archivo:', error.message);
}