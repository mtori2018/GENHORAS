const express = require('express');
const router = express.Router();
const oracledb = require('oracledb');
const { getConnection } = require('../config/db');
const myCache = require('../utils/cache');
const centrosDeCostoData = require('../utils/centrosDeCosto');

router.get('/permisos-analysis', async (req, res) => {
    const { fechaInicio, fechaFin, negocio, unidadProd, tipoCeco, codCentroCosto, nombre, rut, turno } = req.query;
    let connection;

    if (!fechaInicio || !fechaFin) {
        return res.status(400).json({ error: 'Los parámetros "fechaInicio" y "fechaFin" son requeridos.' });
    }

    const cacheKey = `permisos-analysis-${JSON.stringify(req.query)}`;
    const cachedData = myCache.get(cacheKey);
    if (cachedData) {
        return res.json(cachedData);
    }

    try {
        connection = await getConnection();
        let whereClauses = [
            `"FECHA_ANALISIS_PLA_FECHA" BETWEEN TO_DATE(:fechaInicio, 'YYYY-MM-DD') AND TO_DATE(:fechaFin, 'YYYY-MM-DD')`,
            `"JUSTIFICACION_TIPO" LIKE '%Permiso%'`
        ];
        let bindParams = { fechaInicio, fechaFin };

        // Lógica de filtrado (copiada y adaptada de puntualidadAnalysis)
        let allowedCecoCodes = [];
        if (codCentroCosto) {
            allowedCecoCodes = [codCentroCosto];
        } else {
            Object.keys(centrosDeCostoData).forEach(codigo => {
                const centro = centrosDeCostoData[codigo];
                let incluir = true;
                if (negocio && !centro["Nivel 1"]?.toLowerCase().includes(negocio.toLowerCase())) incluir = false;
                if (unidadProd && !centro["UnidadProd"]?.toLowerCase().includes(unidadProd.toLowerCase())) incluir = false;
                if (tipoCeco && !centro["TipoCeco"]?.toLowerCase().includes(tipoCeco.toLowerCase())) incluir = false;
                if (incluir) allowedCecoCodes.push(codigo);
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
        
        if (nombre) {
            whereClauses.push(`UPPER("NOMBRE_COMPLETO") LIKE UPPER(:nombre)`);
            bindParams.nombre = `%${nombre.toUpperCase()}%`;
        }
        if (rut) {
            whereClauses.push(`"RUT_COMPLETO_TRABAJADOR" = :rut`);
            bindParams.rut = rut;
        }
        if (turno && turno !== 'todos') {
             whereClauses.push(`"TURNO" = :turno`);
             bindParams.turno = turno;
        }

        const baseQuery = `FROM ${process.env.DB_SCHEMA}."INFO_GENHORAS" WHERE ${whereClauses.join(' AND ')}`;

        // Consulta para KPIs y agregaciones principales
        const kpiQuery = `
            SELECT
                COUNT(*) AS totalPermisos,
                COUNT(DISTINCT RUT_COMPLETO_TRABAJADOR) AS trabajadoresUnicos,
                SUM(TOTAL_HORAS_JUSTIFICADAS) AS totalHorasJustificadas,
                SUM(CONT_PERMISO_CON_SUELDO) AS permisosConSueldo,
                SUM(CONT_PERMISO_SIN_SUELDO) AS permisosSinSueldo
            ${baseQuery}
        `;
        const kpiResult = await connection.execute(kpiQuery, bindParams, { outFormat: oracledb.OUT_FORMAT_OBJECT });
        const kpis = kpiResult.rows[0] || {};

        // Consulta para distribución por tipo de permiso
        const distribucionQuery = `
            SELECT JUSTIFICACION_NOMBRE as nombre, COUNT(*) as cantidad
            ${baseQuery}
            GROUP BY JUSTIFICACION_NOMBRE
            ORDER BY cantidad DESC
        `;
        const distribucionResult = await connection.execute(distribucionQuery, bindParams, { outFormat: oracledb.OUT_FORMAT_OBJECT });
        const distribucionPorTipo = distribucionResult.rows;

        // Consulta para tendencia diaria
        const tendenciaQuery = `
            SELECT TRUNC(FECHA_ANALISIS_PLA_FECHA) as fecha, COUNT(*) as cantidad
            ${baseQuery}
            GROUP BY TRUNC(FECHA_ANALISIS_PLA_FECHA)
            ORDER BY fecha ASC
        `;
        const tendenciaResult = await connection.execute(tendenciaQuery, bindParams, { outFormat: oracledb.OUT_FORMAT_OBJECT });
        const tendenciaDiaria = tendenciaResult.rows.map(r => ({ ...r, FECHA: r.FECHA.toISOString().split('T')[0] }));

        // Consulta para distribución por día de la semana
        const semanaQuery = `
            SELECT TO_CHAR(FECHA_ANALISIS_PLA_FECHA, 'DAY', 'NLS_DATE_LANGUAGE=SPANISH') as dia, COUNT(*) as cantidad
            ${baseQuery}
            GROUP BY TO_CHAR(FECHA_ANALISIS_PLA_FECHA, 'DAY', 'NLS_DATE_LANGUAGE=SPANISH')
        `;
        const semanaResult = await connection.execute(semanaQuery, bindParams, { outFormat: oracledb.OUT_FORMAT_OBJECT });
        const distribucionSemanal = semanaResult.rows;

        // Consulta para la tabla de detalles (limitada para no sobrecargar)
        const detalleQuery = `
            SELECT DISTINCT
                RUT_COMPLETO_TRABAJADOR,
                FECHA_ANALISIS_PLA_FECHA
            ${baseQuery}
        `;
        const detalleResult = await connection.execute(detalleQuery, bindParams, { outFormat: oracledb.OUT_FORMAT_OBJECT });
        const todosLosRegistros = detalleResult.rows.map(r => ({
            fecha: r.FECHA_ANALISIS_PLA_FECHA.toISOString().split('T')[0],
            rut: r.RUT_COMPLETO_TRABAJADOR
        }));

        const responseData = {
            kpis: {
                totalPermisos: kpis.TOTALPERMISOS || 0,
                trabajadoresUnicos: kpis.TRABAJADORESUNICOS || 0,
                totalHorasJustificadas: kpis.TOTALHORASJUSTIFICADAS ? kpis.TOTALHORASJUSTIFICADAS.toFixed(2) : 0,
                permisosConSueldo: kpis.PERMISOSCONSUELDO || 0,
                permisosSinSueldo: kpis.PERMISOSSINSUELDO || 0,
                promedioHorasPorPermiso: (kpis.TOTALPERMISOS > 0) ? (kpis.TOTALHORASJUSTIFICADAS / kpis.TOTALPERMISOS).toFixed(2) : 0,
            },
            graficos: {
                distribucionPorTipo,
                tendenciaDiaria,
                distribucionSemanal,
            },
            tablas: {
                todosLosRegistros,
            }
        };

        myCache.set(cacheKey, responseData);
        res.json(responseData);

    } catch (err) {
        console.error("❌ Error en /api/permisos-analysis:", err.message);
        res.status(500).json({ error: "Error al obtener análisis de permisos.", details: err.message });
    } finally {
        if (connection) {
            try { await connection.close(); } catch (e) { console.error(e); }
        }
    }
});

module.exports = router;
