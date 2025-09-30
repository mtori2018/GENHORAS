import { API_BASE_URL } from '../GraficosView/utils/constants.js';

export const fetchAdherenciaKpiData = async (filters) => {
  const { fechaInicio, fechaFin, negocio } = filters;
  const params = new URLSearchParams();

  if (fechaInicio) params.append('fechaInicio', fechaInicio);
  if (fechaFin) params.append('fechaFin', fechaFin);
  if (negocio) params.append('negocio', negocio);

  const url = `${API_BASE_URL}/api/adherencia-kpi/total-registros?${params.toString()}`;

  try {
    const response = await fetch(url);
    if (!response.ok) {
      throw new Error(`Error en la solicitud: ${response.statusText}`);
    }
    return await response.json();
  } catch (error) {
    console.error("Error al obtener datos del KPI de adherencia:", error);
    throw error;
  }
};
