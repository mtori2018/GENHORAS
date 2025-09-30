import { API_BASE_URL } from '../GraficosView/utils/constants.js';

export const fetchGenericData = async (filters) => {
  const params = new URLSearchParams({
    fechaInicio: filters.fechaInicio,
    fechaFin: filters.fechaFin,
    ...(filters.negocio && { negocio: filters.negocio }),
    ...(filters.unidadProd && { unidadProd: filters.unidadProd }),
    ...(filters.codCentroCosto && { codCentroCosto: filters.codCentroCosto }),
  });

  const response = await fetch(`${API_BASE_URL}/api/generic-data?${params.toString()}`);
  if (!response.ok) throw new Error('Error al cargar datos genéricos');
  return response.json();
};
