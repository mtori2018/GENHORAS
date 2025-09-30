// src/GraficosView/utils/buildTopPuntualesData.js

/**
 * Construye el Top 20 de trabajadores más puntuales (promedio de llegadas tempranas),
 * excluyendo anomalías (>120 min) y días libres/festivos.
 *
 * @param {Array} rawData                - dataset crudo que llega del backend
 * @param {Function} esDiaLibre          - fn(horario_progr_entrada) -> boolean
 * @param {Function} detectarAnomalia    - fn(minutos, tipo) -> boolean ('temprano' | 'tarde')
 * @returns {Array}                      - [{ nombre, nombreCorto, minutos, promedioMinutosTemprano, totalLlegadasTempranas, totalRegistrosAnómalos, mejorLlegada, fecha, centro_costo, rut, tieneAnomalias, promedioLimpio }]
 */
export function buildTopPuntualesData(rawData = [], esDiaLibre, detectarAnomalia) {
  const trabajadoresPorNombre = {};
  const anomaliasDetectadas = [];

  // Mantener la misma lógica que tenías: solo registros con llegada temprana y NO día libre/festivo
  const filteredDataTempranas = (rawData || []).filter(
    (item) => item.llego_temprano_entrada && !esDiaLibre(item.horario_progr_entrada)
  );

  // Agrupar por trabajador y calcular PROMEDIO de llegadas tempranas (excluye anomalías)
  filteredDataTempranas.forEach((item) => {
    const nombre = item.nombre;

    // Detectar anomalías (mismo criterio: > 120 min)
    const esAnomalia = detectarAnomalia(item.minutos_temprano_entrada, 'temprano');
    if (esAnomalia) {
      anomaliasDetectadas.push({
        nombre,
        minutos: item.minutos_temprano_entrada,
        fecha: item.fecha,
      });
      // No se suman al promedio
      if (!trabajadoresPorNombre[nombre]) {
        trabajadoresPorNombre[nombre] = {
          nombre,
          rut: item.rut,
          centro_costo: item.centro_costo,
          totalLlegadasTempranas: 0,
          totalMinutosTemprano: 0,
          totalRegistrosAnómalos: 0,
          mejorLlegada: 0,
          fechaMejorLlegada: item.fecha,
          tieneAnomalias: false,
        };
      }
      trabajadoresPorNombre[nombre].totalRegistrosAnómalos++;
      trabajadoresPorNombre[nombre].tieneAnomalias = true;
      return; // saltar anomalías del promedio
    }

    // Crear/agrupar estructura
    if (!trabajadoresPorNombre[nombre]) {
      trabajadoresPorNombre[nombre] = {
        nombre,
        rut: item.rut,
        centro_costo: item.centro_costo,
        totalLlegadasTempranas: 0,
        totalMinutosTemprano: 0,
        totalRegistrosAnómalos: 0,
        mejorLlegada: 0,
        fechaMejorLlegada: item.fecha,
        tieneAnomalias: false,
      };
    }

    trabajadoresPorNombre[nombre].totalLlegadasTempranas++;
    trabajadoresPorNombre[nombre].totalMinutosTemprano += item.minutos_temprano_entrada;

    // Mejor llegada (máximo minutos temprano)
    if (item.minutos_temprano_entrada > trabajadoresPorNombre[nombre].mejorLlegada) {
      trabajadoresPorNombre[nombre].mejorLlegada = item.minutos_temprano_entrada;
      trabajadoresPorNombre[nombre].fechaMejorLlegada = item.fecha;
    }
  });

  // Requerir al menos 3 llegadas tempranas normales para promedio confiable
  const trabajadoresConSuficientesDatos = Object.values(trabajadoresPorNombre).filter(
    (item) => item.totalLlegadasTempranas >= 3
  );

  // Mapear a output, ordenar por promedio DESC y tomar Top 20
  const result = trabajadoresConSuficientesDatos
    .map((item) => {
      const partes = (item.nombre || '').split(' ');
      let nombreCorto = '';
      if (partes.length >= 3) {
        nombreCorto = `${partes[0]} ${partes[2]}`;
      } else if (partes.length === 2) {
        nombreCorto = `${partes[0]} ${partes[1]}`;
      } else {
        nombreCorto = partes[0] || '';
      }

      const promedio = item.totalLlegadasTempranas > 0
        ? Math.round(item.totalMinutosTemprano / item.totalLlegadasTempranas)
        : 0;

      return {
        nombre: item.nombre,
        nombreCorto,
        minutos: promedio,
        promedioMinutosTemprano: promedio,
        totalLlegadasTempranas: item.totalLlegadasTempranas,
        totalRegistrosAnómalos: item.totalRegistrosAnómalos,
        mejorLlegada: item.mejorLlegada,
        fecha: item.fechaMejorLlegada,
        centro_costo: item.centro_costo,
        rut: item.rut,
        tieneAnomalias: item.tieneAnomalias,
        // "promedioLimpio" = true si hubo anomalías detectadas en el trabajador (se excluyen del promedio)
        promedioLimpio: item.totalRegistrosAnómalos > 0,
      };
    })
    .sort((a, b) => b.minutos - a.minutos)
    .slice(0, 20);

  return result;
}
