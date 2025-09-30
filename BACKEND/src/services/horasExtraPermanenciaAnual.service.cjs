const { getConnection } = require('../../config/db.js');
const oracledb = require('oracledb');
const path = require('path');
const { sumHoursHH, sumHoursQlik, buildSql } = require('../repositories/genhoras.repo.js'); // Importar funciones necesarias
const centrosDeCostoData = require(path.resolve(__dirname, '../../utils/centrosDeCosto'));
const { normalize } = require(path.resolve(__dirname, '../../utils/normalize'));

const getHorasExtraPermanenciaAnual = async (fechaInicio, fechaFin, negocio, cecos, incluirFinesDeSemana) => {
  let connection;
  try {
    connection = await getConnection();

    const dynamicWhereClauses = [
      `T1."FECHA_ANALISIS_PLA_FECHA" BETWEEN TO_DATE(:fechaInicio, 'YYYY-MM-DD') AND TO_DATE(:fechaFin, 'YYYY-MM-DD')`,
    ];

    const binds = {
      fechaInicio: fechaInicio,
      fechaFin: fechaFin,
    };

    if (cecos && cecos.length > 0) {
      const cecoBinds = cecos.map((_, i) => `:ceco${i}`);
      dynamicWhereClauses.push(`T1."COD_CENTRO_COSTO" IN (${cecoBinds.join(', ')})`);
      cecos.forEach((ceco, i) => {
        binds[`ceco${i}`] = ceco;
      });
    } else if (negocio) {
      // Si no llegan CECOs y hay "Negocio" (Nivel 1 del JSON), derivar CECOs por ese Nivel 1
      const esTodos = ['TODOS','TODAS','TODOS LOS NEGOCIOS','TODAS LAS AREAS','TODAS LAS ÁREAS']
        .includes(normalize(negocio));
      if (!esTodos) {
        const cecosNivel1 = Object.values(centrosDeCostoData)
          .filter(x => normalize(x['Nivel 1']) === normalize(negocio))
          .map(x => String(x.CentroCosto));
        if (cecosNivel1.length > 0) {
          const cecoBinds = cecosNivel1.map((_, i) => `:ceco${i}`);
          dynamicWhereClauses.push(`T1."COD_CENTRO_COSTO" IN (${cecoBinds.join(', ')})`);
          cecosNivel1.forEach((ceco, i) => { binds[`ceco${i}`] = ceco; });
        }
        // Si por alguna razón no hay CECOs mapeados, no agregamos filtro adicional (queda total)
      }
    }

    const selectCols = `
      TO_CHAR(T1."FECHA_ANALISIS_PLA_FECHA", 'YYYY-MM') AS ANIO_MES,
      ${sumHoursHH('T1."TOTAL_HE_H_H"')} AS HE_H,
      ${sumHoursQlik('T1."HORA_MIN_PERMANENCIA_AUTORIZADA"')} AS PERMANENCIA_H
    `;

    const groupBy = `TO_CHAR(T1."FECHA_ANALISIS_PLA_FECHA", 'YYYY-MM')`;
    const orderBy = `ANIO_MES`;

    const query = buildSql({
      selectCols,
      groupBy,
      orderBy,
      excludeWeekend: !incluirFinesDeSemana,
      whereClauses: dynamicWhereClauses,
      useCalendarJoin: true, // Intentar con JOIN al calendario primero
    });

    let result;
    try {
      result = await connection.execute(query, binds, { outFormat: oracledb.OUT_FORMAT_OBJECT });
    } catch (e) {
      // Si falla por tabla de calendario inexistente (ORA-00942), reintenta sin JOIN
      if (e && e.errorNum === 942 && !incluirFinesDeSemana) {
        const retryQuery = buildSql({
          selectCols,
          groupBy,
          orderBy,
          excludeWeekend: true,
          whereClauses: dynamicWhereClauses,
          useCalendarJoin: false, // Reintentar sin JOIN al calendario
        });
        result = await connection.execute(retryQuery, binds, { outFormat: oracledb.OUT_FORMAT_OBJECT });
      } else {
        throw e;
      }
    }
    return result.rows;
  } catch (err) {
    console.error('Error en getHorasExtraPermanenciaAnual:', err);
    throw err;
  } finally {
    if (connection) {
      try {
        await connection.close();
      } catch (err) {
        console.error('Error al cerrar la conexión de Oracle:', err);
      }
    }
  }
};

module.exports = {
  getHorasExtraPermanenciaAnual,
};