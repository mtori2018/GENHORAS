export const fetchRegistrosPorNegocio = async (filters) => {
  const params = new URLSearchParams({
    fechaInicio: filters.fechaInicio,
    fechaFin: filters.fechaFin,
    ...(filters.negocio && { negocio: filters.negocio }),
  });

  const response = await fetch(`${import.meta.env.VITE_API_BASE_URL}/api/registros-por-negocio?${params}`);
  if (!response.ok) {
    throw new Error('Error al cargar los datos de registros por negocio');
  }
  return response.json();
};

export const fetchHorasExtrasPorTipoDia = async (fechaInicio, fechaFin, rutTrabajador = '') => {
  const params = new URLSearchParams({
    fechaInicio: fechaInicio,
    fechaFin: fechaFin,
  });
  if (rutTrabajador) {
    params.append('rutTrabajador', rutTrabajador);
  }

  const response = await fetch(`${import.meta.env.VITE_API_BASE_URL}/api/horas-extra-autorizadas?${params}`);
  if (!response.ok) {
    throw new Error('Error al cargar el desglose de horas extras por tipo de día');
  }
  const data = await response.json();
  return { 
    horasExtrasPorTipoDia: data?.estadisticas?.horas_extras_por_tipo_dia || {},
    horasExtrasPorTipoDiaPorMes: data?.estadisticas?.horas_extras_por_tipo_dia_por_mes || {},
  };
};

export const fetchCountHorasPermanenciaAutorizada = async (fechaInicio, fechaFin, rutTrabajador = '') => {
  const params = new URLSearchParams({
    fechaInicio: fechaInicio,
    fechaFin: fechaFin,
  });
  if (rutTrabajador) {
    params.append('rutTrabajador', rutTrabajador);
  }

  const response = await fetch(`${import.meta.env.VITE_API_BASE_URL}/api/count-horas-permanencia-autorizada?${params}`);
  if (!response.ok) {
    throw new Error('Error al cargar el conteo de horas de permanencia autorizada');
  }
  const data = await response.json();
  return { totalRegistrosPermanenciaAutorizada: data?.totalRegistrosPermanenciaAutorizada || 0 };
};

export const fetchTotalRUTs = async (fechaInicio, fechaFin) => {
  const params = new URLSearchParams({
    fechaInicio: fechaInicio,
    fechaFin: fechaFin,
  });

  const response = await fetch(`${import.meta.env.VITE_API_BASE_URL}/api/total-trabajadores?${params}`);
  if (!response.ok) {
    throw new Error('Error al cargar el total de RUTs');
  }
  const data = await response.json();
  return { totalRUTs: data?.total_trabajadores || 0 };
};

export const fetchHorasExtraAutorizadasAnual = async (fechaInicio, fechaFin) => {
  const params = new URLSearchParams({
    fechaInicio: fechaInicio,
    fechaFin: fechaFin,
  });

  // Reutilizamos el endpoint de dashboard pero solo con filtros de fecha
  const response = await fetch(`${import.meta.env.VITE_API_BASE_URL}/api/horas-extra/dashboard?${params}`);
  if (!response.ok) {
    throw new Error('Error al cargar las horas extras autorizadas anuales');
  }
  const data = await response.json();
  // Asumimos que el KPI de horas extras autorizadas está en data.absolutos.horasExtraAut
  return { totalHorasExtrasAutorizadas: data?.absolutos?.horasExtraAut || 0 };
};

export const fetchHorasExtrasAgrupadas = async (filters) => {
  const params = new URLSearchParams({
    fechaInicio: filters.fechaInicio,
    fechaFin: filters.fechaFin,
    ...(filters.negocio && { negocio: filters.negocio }),
  });

  const response = await fetch(`${import.meta.env.VITE_API_BASE_URL}/api/horas-extras-agrupadas?${params}`);
  if (!response.ok) {
    throw new Error('Error al cargar los datos de horas extras agrupadas');
  }
  return response.json();
};

export const fetchHorasExtraPermanenciaAnual = async (filters) => {
  const params = new URLSearchParams({
    fechaInicio: filters.fechaInicio,
    fechaFin: filters.fechaFin,
    ...(filters.negocio && { negocio: filters.negocio }),
    ...(filters.cecos && filters.cecos.length > 0 && { cecos: filters.cecos.join(',') }),
    incluirFinesDeSemana: filters.incluirFinesDeSemana ? 'true' : 'false',
  });

  const response = await fetch(`${import.meta.env.VITE_API_BASE_URL}/api/horas-extra/permanencia-anual?${params}`);
  if (!response.ok) {
    throw new Error('Error al cargar los datos de horas extra y permanencia anual');
  }
  return response.json();
};

export const fetchHorasExtrasPorCeco = async (filters) => {
  const params = new URLSearchParams({
    fechaInicio: filters.fechaInicio,
    fechaFin: filters.fechaFin,
    negocio: filters.negocio,
  });

  const response = await fetch(`/api/horas-extras-por-ceco?${params}`);
  if (!response.ok) {
    throw new Error('Error al cargar los datos de horas extras por ceco');
  }
  return response.json();
};

export const fetchHorasExtrasPorNegocio = async (filters) => {
  const params = new URLSearchParams({
    fechaInicio: filters.fechaInicio,
    fechaFin: filters.fechaFin,
  });

  const response = await fetch(`/api/horas-extras-por-negocio?${params}`);
  if (!response.ok) {
    throw new Error('Error al cargar los datos de horas extras por negocio');
  }
  return response.json();
};

export const fetchHorasAutorizadasPorMes = async () => {
  const response = await fetch(`${import.meta.env.VITE_API_BASE_URL}/api/horas-autorizadas-por-mes`);
  if (!response.ok) {
    throw new Error('Error al cargar el resumen mensual de horas autorizadas');
  }
  return response.json();
};

export const fetchHorasExtrasKeyInfo = async (filters) => {
  const params = new URLSearchParams({
    fechaInicio: filters.fechaInicio,
    fechaFin: filters.fechaFin,
    ...(filters.negocio && { negocio: filters.negocio }),
    ...(filters.unidadProd && { unidadProd: filters.unidadProd }),
    ...(filters.tipoCeco && { tipoCeco: filters.tipoCeco }),
    ...(filters.codCentroCosto && { codCentroCosto: filters.codCentroCosto }),
    ...(filters.turno && { turno: filters.turno }),
  });

  const response = await fetch(`${import.meta.env.VITE_API_BASE_URL}/api/horas-extras-key-info?${params}`);
  if (!response.ok) {
    throw new Error('Error al cargar la información clave de horas extras');
  }
  return response.json();
};
