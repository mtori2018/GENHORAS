const path = require('path'); // Importar el módulo path
const oracledb = require('oracledb');
const { normalize } = require(path.join(__dirname, '../../utils/normalize'));
const { getConnection } = require('../../config/db'); // Importar getConnection

// --- Helpers SQL para castear horas de forma segura ---
// Convierte: "12:30[:45]" -> 12.5h / 12.5125h
//            "12,5" o "12.5" -> 12.5h
//            cualquier otro texto -> 0
const toHoursExpr = (col) => `
  CASE
    WHEN REGEXP_LIKE(TRIM(TO_CHAR(${col})), '^\\d{1,2}:\\d{2}(:\\d{2})?$') THEN -- Formato HH:MM:SS o HH:MM
      NVL(TO_NUMBER(REGEXP_SUBSTR(TRIM(TO_CHAR(${col})), '^\\d{1,2}')), 0)
      + NVL(TO_NUMBER(REGEXP_SUBSTR(TRIM(TO_CHAR(${col})), ':(\\d{2})', 1, 1, NULL, 1)), 0) / 60
      + NVL(TO_NUMBER(REGEXP_SUBSTR(TRIM(TO_CHAR(${col})), ':(\\d{2})', 1, 2, NULL, 1)), 0) / 3600
    WHEN REGEXP_LIKE(TRIM(TO_CHAR(${col})), '^[+-]?(\\d+\\.\\d*|\\.\\d+)$') THEN -- Número decimal con punto (asumimos horas)
      TO_NUMBER(TRIM(TO_CHAR(${col})))
    WHEN REGEXP_LIKE(TRIM(TO_CHAR(${col})), '^[+-]?(\\d+,\\d*|,\\d+)$') THEN -- Número decimal con coma (asumimos horas)
      TO_NUMBER(
        REPLACE(TRIM(TO_CHAR(${col})), ',', '.'),
        '999999999999D999999999999',
        'NLS_NUMERIC_CHARACTERS=.,'
      )
    WHEN REGEXP_LIKE(TRIM(TO_CHAR(${col})), '^\\d+$') THEN -- Número entero (asumimos minutos, convertir a horas)
      TO_NUMBER(TRIM(TO_CHAR(${col}))) / 60
    ELSE 0
  END
`;
const sumHours = (col) => `SUM(${toHoursExpr(col)})`;

// Para columnas que ya están en HORAS (…_H_H)
const toHoursExprHH = (col) => `
  CASE
    WHEN REGEXP_LIKE(TRIM(TO_CHAR(${col})), '^\\d{1,2}:\\d{2}(:\\d{2})?$') THEN
      NVL(TO_NUMBER(REGEXP_SUBSTR(TRIM(TO_CHAR(${col})), '^\\d{1,2}')), 0)
      + NVL(TO_NUMBER(REGEXP_SUBSTR(TRIM(TO_CHAR(${col})), ':(\\d{2})', 1, 1, NULL, 1)), 0) / 60
      + NVL(TO_NUMBER(REGEXP_SUBSTR(TRIM(TO_CHAR(${col})), ':(\\d{2})', 1, 2, NULL, 1)), 0) / 3600
    WHEN REGEXP_LIKE(TRIM(TO_CHAR(${col})), '^[+-]?(\\d+([.,]\\d*)?|[.,]\\d+)$') THEN
      TO_NUMBER(REPLACE(TRIM(TO_CHAR(${col})), ',', '.'),
                '999999999999D999999999999','NLS_NUMERIC_CHARACTERS=.,')
    ELSE 0
  END
`;
const sumHoursHH = (col) => `SUM(${toHoursExprHH(col)})`;

// Convierte a MINUTOS (para campos de permanencia):
// - Si existe formato hh:mm[:ss] -> lo pasa a minutos
// - Si viene número -> lo toma como minutos (no divide)
// - Este helper NO convierte a horas.
const toMinutesExpr = (col) => `
  CASE
    WHEN REGEXP_LIKE(TRIM(TO_CHAR(${col})), '^\\d{1,2}:\\d{2}(:\\d{2})?$') THEN
      NVL(TO_NUMBER(REGEXP_SUBSTR(TRIM(TO_CHAR(${col})), '^\\d{1,2}')), 0) * 60
      + NVL(TO_NUMBER(REGEXP_SUBSTR(TRIM(TO_CHAR(${col})), ':(\\d{2})', 1, 1, NULL, 1)), 0)
      + NVL(TO_NUMBER(REGEXP_SUBSTR(TRIM(TO_CHAR(${col})), ':(\\d{2})', 1, 2, NULL, 1)), 0) / 60
    WHEN REGEXP_LIKE(TRIM(TO_CHAR(${col})), '^[+-]?(\\d+([.,]\\d*)?|[.,]\\d+)$') THEN
      TO_NUMBER(
        REPLACE(TRIM(TO_CHAR(${col})), ',', '.'),
        '999999999999D999999999999',
        'NLS_NUMERIC_CHARACTERS=.,'
      )
    ELSE 0
  END
`;
const sumMinutes = (col) => `SUM(${toMinutesExpr(col)})`;

// Atajos de selección
const COLS_RESUMEN_DIARIO = `
  "FECHA_ANALISIS_PLA_FECHA" AS "FECHA",
  "AREA",
  "COD_CENTRO_COSTO",
  "RUT",
  "NOMBRE_COMPLETO",
  "HE_SIN_AUTORIZAR_H_H",
  "TOTAL_HE_H_H",
  "TOTAL_HORAS_JUSTIFICADAS",
  "HORAS_PROG_TRABAJO",
  "DIA_SEMANA"
`;

const COLS_AUTORIZADAS = `
  "FECHA_ANALISIS_PLA_FECHA" AS "FECHA", "RUT", "NOMBRE_COMPLETO", "AREA", "COD_CENTRO_COSTO",
  "TOTAL_HE_H_H", "HE_SIN_AUTORIZAR_H_H",
  "HORA_MIN_PERMANENCIA_AUTORIZADA", "HORA_MIN_PERMANENCIA_AUTORIZADA_SALDO",
  "TOTAL_HORAS_JUSTIFICADAS", "HORAS_PROG_TRABAJO", "DIA_SEMANA"
`;

const COLS_HORAS_EXTRA = `
  "FECHA_ANALISIS_PLA_FECHA" AS "FECHA", "RUT", "NOMBRE_COMPLETO", "AREA", "COD_CENTRO_COSTO",
  "TOTAL_HE_H_H", "HE_SIN_AUTORIZAR_H_H", "TOTAL_HORAS_JUSTIFICADAS", "HORAS_PROG_TRABAJO",
  "DIA_SEMANA"
`;

const COLS_SCATTER = `
  "FECHA_ANALISIS_PLA_FECHA" AS "FECHA",
  "AREA",
  "COD_CENTRO_COSTO",
  "RUT",
  "NOMBRE_COMPLETO",
  "TOTAL_HE_H_H",
  "HE_SIN_AUTORIZAR_H_H"
`;

const COLS_TOP_NEGOCIOS_SQL = `
  "COD_CENTRO_COSTO",
  ${sumHoursHH('"TOTAL_HE_H_H"')} AS "TOTAL_HE_H_H_SUM"
`;

// ¡Ojo! Sumar con conversión segura para evitar ORA-01722.
const COLS_DISTRIB = `
  "AREA",
  ${sumHoursHH('"TOTAL_HE_H_H"')}                AS total_he,
  ${sumHoursHH('"HE_SIN_AUTORIZAR_H_H"')}        AS he_no_aut,
  ${sumHours('"TOTAL_HORAS_JUSTIFICADAS"')}    AS horas_just,
  ${sumHours('"HORAS_PROG_TRABAJO"')}          AS horas_prog
`;

const CALENDAR_TABLE = process.env.CALENDAR_TABLE || `${process.env.DB_SCHEMA}.CALENDARIO`;
const CALENDAR_WEEKEND_COL = process.env.CALENDAR_WEEKEND_COL || 'IS_FIN_DE_SEMANA';
function buildSql({ selectCols, groupBy, orderBy, excludeWeekend, whereClauses = [], useCalendarJoin = true }) {
  const finalWhere = [...whereClauses];
  let fromClause = `FROM ${process.env.DB_SCHEMA}.INFO_GENHORAS T1`; // Alias T1 para la tabla principal

  if (excludeWeekend && useCalendarJoin) {
    fromClause += `
      LEFT JOIN ${CALENDAR_TABLE} CAL ON TRUNC(T1."FECHA_ANALISIS_PLA_FECHA") = CAL.FECHA
    `;
    finalWhere.push(`NVL(CAL.${CALENDAR_WEEKEND_COL},0) = 0`);
  } else if (excludeWeekend) {
    finalWhere.push(
      `TO_CHAR(T1."FECHA_ANALISIS_PLA_FECHA",'DY','NLS_DATE_LANGUAGE=ENGLISH') NOT IN ('SAT','SUN')`
    );
  }
  // si aplicas Negocio/CECOs, aquí agregas los IN dinámicos

  return `
    SELECT
      ${selectCols}
    ${fromClause}
    ${finalWhere.length > 0 ? `WHERE ${finalWhere.join('\n      AND ')}` : ''}
    ${groupBy ? `GROUP BY ${groupBy}` : ''}
    ${orderBy ? `ORDER BY ${orderBy}` : ''}
  `;
}

async function fetchGenHoras(filters, options = {}) {
  let connection;
  try {
    connection = await getConnection();

    const {
      fechaInicio,
      fechaFin,
      negocio,
      unidadProd,
      tipoCeco,
      codCentroCosto, // <-- Añadir codCentroCosto
      turno,          // <-- Añadir turno
      cecos,
      incluirFinesDeSemana,
      rut,
      nombre
    } = filters;

    const {
      selectCols, // Ahora se espera selectCols en lugar de select
      groupBy,
      orderBy,
      whereExtras = ''
    } = options;

    const iniDate = new Date(`${fechaInicio}T00:00:00${process.env.TZ_OFFSET || '-03:00'}`);
    const finDate = new Date(`${fechaFin}T00:00:00${process.env.TZ_OFFSET || '-03:00'}`);
    finDate.setDate(finDate.getDate() + 1);


    const binds = {
      fechaInicioBind: { val: iniDate, type: oracledb.DATE },
      fechaFinBind: { val: finDate, type: oracledb.DATE },
    };

    const dynamicWhereClauses = [
      `"FECHA_ANALISIS_PLA_FECHA" >= :fechaInicioBind`,
      `"FECHA_ANALISIS_PLA_FECHA" <  :fechaFinBind`,
    ];

    if (rut) {
      dynamicWhereClauses.push(`"RUT_COMPLETO_TRABAJADOR" = :rut`);
      binds.rut = rut;
    } else if (nombre) {
      dynamicWhereClauses.push(`UPPER("NOMBRE_COMPLETO") LIKE '%' || UPPER(:nombre) || '%'`);
      binds.nombre = nombre;
    } else if (codCentroCosto) {
        // Si se proporciona un codCentroCosto específico, tiene prioridad.
        dynamicWhereClauses.push(`"COD_CENTRO_COSTO" = :codCentroCosto`);
        binds.codCentroCosto = codCentroCosto;
    } else {
      // Lógica existente si no hay búsqueda por RUT, nombre o codCentroCosto específico.
      const negocioNorm = negocio ? normalize(negocio) : '';
      const esTodos = ['TODOS','TODAS','TODOS LOS NEGOCIOS','TODAS LAS AREAS','TODAS LAS ÁREAS'].includes(negocioNorm);

      if (!cecos || cecos.length === 0) {
        const centrosDeCostoData = require(path.join(__dirname, '../../utils/centrosDeCosto'));
        const filteredCecos = Object.values(centrosDeCostoData).filter(centro => {
          let match = true;
          if (negocio && !esTodos) {
            if (negocioNorm === 'OTROS') {
              if (centro["Nivel 1"]) match = false;
            } else {
              if (!normalize(centro["Nivel 1"])?.includes(negocioNorm)) match = false;
            }
          }
          if (match && unidadProd) {
            const unidadProdNorm = normalize(unidadProd);
            if (unidadProdNorm !== 'todos' && normalize(centro.UnidadProd) !== unidadProdNorm) {
              match = false;
            }
          }
          if (match && tipoCeco) {
            if (normalize(centro.TipoCeco) !== normalize(tipoCeco)) match = false;
          }
          return match;
        }).map(centro => centro.CentroCosto);

        if (filteredCecos.length > 0) {
          const cecoBinds = filteredCecos.map((_, i) => `:ceco${i + 1}`);
          dynamicWhereClauses.push(`"COD_CENTRO_COSTO" IN (${cecoBinds.join(', ')})`);
          filteredCecos.forEach((ceco, i) => {
            binds[`ceco${i + 1}`] = ceco;
          });
        }
      } else {
        const cecoBinds = cecos.map((_, i) => `:ceco${i + 1}`);
        dynamicWhereClauses.push(`"COD_CENTRO_COSTO" IN (${cecoBinds.join(', ')})`);
        cecos.forEach((ceco, i) => {
          binds[`ceco${i + 1}`] = ceco;
        });
      }
    }

    // Añadir filtro de turno si se especifica y no es 'todos'
    if (turno && turno !== 'todos') {
      // No hay una columna "TURNO", así que se deriva de la hora de entrada programada.
      // Diurno: entre 06:00 y 13:59. Nocturno/Vespertino: 14:00 en adelante o antes de las 06:00.
      if (turno === 'diurno') {
        dynamicWhereClauses.push(`SUBSTR("HORARIO_PROGR_ENTRADA", 1, 2) >= '06' AND SUBSTR("HORARIO_PROGR_ENTRADA", 1, 2) < '14'`);
      } else if (turno === 'nocturno') {
        dynamicWhereClauses.push(`(SUBSTR("HORARIO_PROGR_ENTRADA", 1, 2) >= '14' OR SUBSTR("HORARIO_PROGR_ENTRADA", 1, 2) < '06')`);
      }
    }

    if (whereExtras && whereExtras.trim() !== '') {
      dynamicWhereClauses.push(whereExtras);
    }

    let query = buildSql({
      selectCols,
      groupBy,
      orderBy,
      excludeWeekend: !incluirFinesDeSemana,
      whereClauses: dynamicWhereClauses,
      useCalendarJoin: true,
    });

    let result;
    try {
      result = await connection.execute(query, binds, {
        outFormat: oracledb.OUT_FORMAT_OBJECT,
        fetchArraySize: 1000,
      });
    } catch (e) {
      // Si falla por tabla de calendario inexistente (ORA-00942), reintenta sin JOIN
      if (e && e.errorNum === 942 && !incluirFinesDeSemana) {
        const retryQuery = buildSql({
          selectCols,
          groupBy,
          orderBy,
          excludeWeekend: true,
          whereClauses: dynamicWhereClauses,
          useCalendarJoin: false,
        });
        result = await connection.execute(retryQuery, binds, {
          outFormat: oracledb.OUT_FORMAT_OBJECT,
          fetchArraySize: 1000,
        });
      } else {
        throw e;
      }
    }
    return result.rows;
  } catch (err) {
    console.error('Error al obtener GenHoras:', err);
    throw err;
  } finally {
    if (connection) {
      try {
        await connection.close();
      } catch (err) {
        console.error('Error al cerrar la conexión:', err);
      }
    }
  }
}

module.exports = {
  fetchGenHoras,
  COLS_RESUMEN_DIARIO,
  COLS_AUTORIZADAS,
  COLS_HORAS_EXTRA,
  COLS_SCATTER,
  COLS_DISTRIB,
  COLS_TOP_NEGOCIOS_SQL,
  toHoursExpr,
  sumHours,
  toHoursExprHH,
  sumHoursHH,
  toMinutesExpr,
  sumMinutes,
  buildSql,
  // === QLIK-compatible: Horas Autorizadas (HORA_MIN_PERMANENCIA_AUTORIZADA) ===
  // Devuelve HORAS decimales con la misma semántica que tu expresión de Qlik.
  qlikAutHoursExpr: (colTxt) => `
  (
    CASE
      /* 1) HORA_MIN_PERMANENCIA_AUTORIZADA: 'hh:mm:ss' -> horas */
      WHEN ${colTxt} IS NOT NULL
       AND REGEXP_LIKE(TRIM(${colTxt}), '^\\d{1,2}:\\d{2}:\\d{2}$')
      THEN
        TO_NUMBER(SUBSTR(TRIM(${colTxt}), 1, INSTR(TRIM(${colTxt}), ':')-1)) /* HH */
        + TO_NUMBER(SUBSTR(TRIM(${colTxt}), INSTR(TRIM(${colTxt}), ':')+1, 2))/60 /* MM */
        + TO_NUMBER(SUBSTR(TRIM(${colTxt}), -2))/3600 /* SS */

      /* 2) HORA_MIN_PERMANENCIA_AUTORIZADA: 'hh:mm' -> horas */
      WHEN ${colTxt} IS NOT NULL
       AND REGEXP_LIKE(TRIM(${colTxt}), '^\\d{1,2}:\\d{2}$')
      THEN
        TO_NUMBER(SUBSTR(TRIM(${colTxt}), 1, INSTR(TRIM(${colTxt}), ':')-1))
        + TO_NUMBER(SUBSTR(TRIM(${colTxt}), INSTR(TRIM(${colTxt}), ':')+1, 2))/60

      /* 3) HORA_MIN_PERMANENCIA_AUTORIZADA: número crudo = MINUTOS (decimal .) -> /60 = horas */
      WHEN ${colTxt} IS NOT NULL
       AND REGEXP_LIKE(TRIM(${colTxt}), '^\\d+(\\.\\d+)?$')
      THEN TO_NUMBER(REPLACE(TRIM(${colTxt}), ',', ''), '999999D999999', 'NLS_NUMERIC_CHARACTERS=.,')/60

      ELSE 0
    END
  )`,
  sumHoursQlik: (colTxt) => `SUM(${module.exports.qlikAutHoursExpr(colTxt)})`,
};
