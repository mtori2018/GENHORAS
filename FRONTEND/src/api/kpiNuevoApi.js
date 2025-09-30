import { API_BASE_URL } from '../GraficosView/utils/constants.js';

const apiService = {
  async fetchNuevoKpiData(filters) {
    const params = new URLSearchParams({
      fechaInicio: filters.fechaInicio,
      fechaFin: filters.fechaFin,
      ...(filters.negocio && { negocio: filters.negocio }),
    });

    try {
      const response = await fetch(`${API_BASE_URL}/api/total-con-horario?${params.toString()}`);
      if (!response.ok) {
        throw new Error(`Error en la solicitud: ${response.statusText}`);
      }
      return await response.json();
    } catch (error) {
      console.error('Error al obtener datos del nuevo KPI:', error);
      throw error;
    }
  },
};

export const { fetchNuevoKpiData } = apiService;
