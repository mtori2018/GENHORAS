// Llama a la API para obtener trabajadores con horas extras autorizadas
export async function fetchAuthorizedExtraHoursWorkers(filters) {

  const today = new Date();
  const currentMonth = today.getMonth();
  const currentYear = today.getFullYear();

  const previousMonth = currentMonth === 0 ? 11 : currentMonth - 1;
  const previousYear = currentMonth === 0 ? currentYear - 1 : currentYear;

  const startDate = new Date(previousYear, previousMonth, 1);
  const endDate = new Date(currentYear, currentMonth + 1, 0); // Último día del mes actual

  const formattedStartDate = startDate.toISOString().split('T')[0];
  const formattedEndDate = endDate.toISOString().split('T')[0];

  const qs = new URLSearchParams({
    fechaInicio: formattedStartDate,
    fechaFin: formattedEndDate,
    ...filters,
  });

  try {
    const response = await fetch(`${import.meta.env.VITE_API_BASE_URL}/api/horas-extra-autorizadas?${qs.toString()}`);
    if (!response.ok) {
      throw new Error(`Error al cargar trabajadores con horas extras autorizadas: ${response.statusText}`);
    }
    const data = await response.json();
    return data;
  } catch (error) {
    console.error("Error en fetchAuthorizedExtraHoursWorkers:", error);
    throw error;
  }
}