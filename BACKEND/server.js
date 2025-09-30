// Proyecto GENHORA
// Desarrollado por: Jean Nail, Fabián Gonzalez, Matías Tori
// Todos los derechos de autor y propiedad intelectual de este proyecto pertenecen a los desarrolladores mencionados.

const path = require('path'); // Importar el módulo path
// server-clean.js - Versión depurada y optimizada
const express = require('express');
const cors = require('cors');
const oracledb = require('oracledb'); // Mantener oracledb para la verificación inicial
const { getConnection } = require('./config/db');

// Importar rutas
const filterOptionsRouter = require('./routes/filterOptions');
const genericDataRouter = require('./routes/genericData');
const dashboardDataRouter = require('./routes/dashboardData');
const indicatorsDataRouter = require('./routes/indicatorsData');
const employeesRouter = require('./routes/employees');
const behaviorAnalysisRouter = require('./routes/behaviorAnalysis');
const puntualidadAnalysisRouter = require('./routes/puntualidadAnalysis');
const horasExtraAutorizadasRouter = require('./routes/horasExtraAutorizadas');
const heatmapPuntualidadRouter = require('./routes/heatmapPuntualidad');
const allEmployeesRouter = require('./routes/allEmployees');
const impactoAtrasoSemanaRouter = require('./routes/impactoAtrasoSemana');
const totalAtrasosPorMesRouter = require('./routes/totalAtrasosPorMes'); // Nueva ruta
const planta3DataRouter = require('./routes/planta3Data'); // Nueva ruta Planta 3
const totalTrabajadoresRouter = require('./routes/totalTrabajadores'); // Nueva ruta
const totalAtrasosDiasRouter = require('./routes/totalAtrasosDias'); // Nueva ruta
const totalRegistrosRouter = require('./routes/totalRegistros'); // Nueva ruta
const totalModificadosRouter = require('./routes/totalModificados'); // Nueva ruta
const totalNoPareadosRouter = require('./routes/totalNoPareados'); // Nueva ruta
const totalConHorarioRouter = require('./routes/totalConHorario'); // Nueva ruta
const adherenciaKpi = require('./routes/adherenciaKpi');
const registrosPorNegocioRouter = require('./routes/registrosPorNegocio');
const horasExtrasAgrupadasRouter = require('./routes/horasExtrasAgrupadas');
const horasExtrasPorCecoRouter = require('./routes/horasExtrasPorCeco');
const horasExtrasPorNegocioRouter = require('./routes/horasExtrasPorNegocio');
const horasExtraDashboardRouter = require('./routes/horasExtraDashboard');
const horasAutorizadasPorMesRouter = require('./routes/horasAutorizadasPorMes');
const permisosDetalleRouter = require('./routes/permisosDetalle');
const justificacionesRouter = require('./routes/justificaciones');
const okrRouter = require('./routes/okr'); // Nueva ruta para OKR
const permisosAnalysisRouter = require('./routes/permisosAnalysis');
// const totalRegistrosAnualesRouter = require('./routes/totalRegistrosAnuales'); // Desactivado por redundancia

// Verificación del driver de OracleDB
try {
    require('oracledb'); // Solo verificar que se puede cargar, no reasignar
} catch (e) {
    console.error("❌ FATAL: No se pudo cargar el módulo 'oracledb'.");
    console.error("Asegúrate de que esté instalado ('npm install oracledb')");
    console.error("Error:", e.message);
    process.exit(1);
}

const app = express();
const PORT = process.env.PORT || 3001;

app.use(cors());
app.use(express.json());

// Rutas
app.use('/api', filterOptionsRouter);
app.use('/api', genericDataRouter);
app.use('/api', dashboardDataRouter);
app.use('/api', indicatorsDataRouter);
app.use('/api', employeesRouter);
app.use('/api', behaviorAnalysisRouter);
app.use('/api', puntualidadAnalysisRouter);
app.use('/api', horasExtraAutorizadasRouter);
app.use('/api', heatmapPuntualidadRouter);
app.use('/api', allEmployeesRouter);
app.use('/api', impactoAtrasoSemanaRouter);
app.use('/api', totalAtrasosPorMesRouter); // Usar la nueva ruta
app.use('/api', planta3DataRouter); // Usar la nueva ruta Planta 3
app.use('/api', totalTrabajadoresRouter); // Usar la nueva ruta
app.use('/api', totalAtrasosDiasRouter); // Usar la nueva ruta
app.use('/api', totalRegistrosRouter); // Usar la nueva ruta
app.use('/api', totalModificadosRouter); // Usar la nueva ruta
app.use('/api', totalNoPareadosRouter); // Usar la nueva ruta
app.use('/api', totalConHorarioRouter); // Usar la nueva ruta
app.use('/api/adherencia-kpi', adherenciaKpi);
app.use('/api/registros-por-negocio', registrosPorNegocioRouter);
app.use('/api/horas-extras-agrupadas', horasExtrasAgrupadasRouter);
app.use('/api/horas-extras-por-ceco', horasExtrasPorCecoRouter);
app.use('/api/horas-extras-por-negocio', horasExtrasPorNegocioRouter);
app.use('/api', horasExtraDashboardRouter);
app.use('/api/horas-autorizadas-por-mes', horasAutorizadasPorMesRouter);
app.use('/api/permisos-detalle', permisosDetalleRouter);
app.use('/api/justificaciones', justificacionesRouter);
app.use('/api/okr', okrRouter); // Usar la nueva ruta OKR
app.use('/api', permisosAnalysisRouter);
// app.use('/api/total-registros-anuales', totalRegistrosAnualesRouter); // Desactivado por redundancia

// Ruta de prueba de conexión
app.get('/test-conexion', async (req, res) => {
    let connection;
    try {
        connection = await getConnection();
        res.json({ status: 'Exitoso', message: 'Conexión a Oracle establecida.' });
    } catch (err) {
        console.error("❌ Error de conexión:", err.message);
        res.status(500).json({
            status: 'Fallido',
            message: 'No se pudo conectar a la base de datos.',
            error: err.message
        });
    } finally {
        if (connection) {
            try { await connection.close(); } catch (e) { console.error(e); }
        }
    }
});

// Manejo de errores de proceso
process.on('uncaughtException', (err) => {
    console.error('❌ Excepción no capturada:', err);
    process.exit(1);
});

process.on('unhandledRejection', (reason, promise) => {
    console.error('❌ Promesa rechazada no manejada:', reason);
    process.exit(1);
});

// Iniciar servidor
app.listen(PORT, 'localhost', () => { // Escucha solo en localhost por defecto
}).on('error', (err) => {
    console.error('❌ Error al iniciar servidor:', err);
    process.exit(1);
});
