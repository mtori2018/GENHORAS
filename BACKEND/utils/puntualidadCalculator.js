// BACKEND/utils/puntualidadCalculator.js

const calculatePuntualidadKPI = (puntualidadDataResponse) => {
  const { estadisticas, registros_con_horarios } = puntualidadDataResponse;
  let puntualidad = '0.00';
  let totalRegistrosPuntualidad = 0;

  if (estadisticas && registros_con_horarios > 0) {
    const registrosPuntualesYTempranos = (estadisticas.puntualidad_registros.llegaron_puntuales || 0) + (estadisticas.puntualidad_registros.llegaron_temprano || 0);
    puntualidad = ((registrosPuntualesYTempranos / registros_con_horarios) * 100).toFixed(2);
    totalRegistrosPuntualidad = registros_con_horarios;
  }

  return { puntualidad, totalRegistrosPuntualidad };
};

module.exports = {
  calculatePuntualidadKPI,
};