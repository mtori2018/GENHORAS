const calculateAsistenciaIndicators = (payload) => {
  const { indicatorsData, filters } = payload;

  // Lógica de ejemplo para calcular indicadores.
  // Reemplazar con la lógica real cuando esté disponible.
  const trabajadoresActivos = new Set(indicatorsData.map(d => d.RUT_COMPLETO_TRABAJADOR)).size;
  const departamentos = new Set(indicatorsData.map(d => d.DESC_CENTRO_COSTO)).size;

  return {
    trabajadoresActivos: trabajadoresActivos,
    departamentos: departamentos,
    incidenciasFueraTurno: 23,
    porcEventosNoPareados: '5.2%',
    atrasosDelDia: 18,
    horasFueraTurno: '156',
    inasistencia2diasSeguidos: 8,
    inasistencia2lunes: 12,
    inasistencia3diasMes: 15,
    dotacionPresente: trabajadoresActivos - 58,
    porcMarcacion: '95.3%',
    dotacionInasistente: 58,
    promedioNoPareados: 12.5,
    promedioHorasFueraTurno: 8.7,
    promedioAtrasosAusencias: 15.2,
  };
};

self.onmessage = (event) => {
  try {
    const { task, payload } = event.data;

    let result;

    switch (task) {
      case 'CALCULATE_ASISTENCIA_INDICATORS':
        result = calculateAsistenciaIndicators(payload);
        break;
      default:
        // Lógica original como fallback
        const { data, filters } = event.data;
        if (!data || !Array.isArray(data)) {
          self.postMessage({ result: [] });
          return;
        }
        const workersMap = new Map();
        for (const record of data) {
          const rut = record.RUT_COMPLETO_TRABAJADOR;
          if (!rut) continue;
          const matchesNegocio = !filters.negocio || (record.NEGOCIO_DERIVADO && record.NEGOCIO_DERIVADO === filters.negocio);
          if (matchesNegocio) {
            if (!workersMap.has(rut)) {
              workersMap.set(rut, { rut: rut, nombre: record.NOMBRE_COMPLETO });
            }
          }
        }
        result = Array.from(workersMap.values());
        break;
    }

    self.postMessage({ result });
  } catch (error) {
    self.postMessage({ error: { message: error.message, stack: error.stack } });
  }
};
