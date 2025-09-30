/**
 * Formatea un número para mostrarlo en la interfaz.
 * - Usa '.' como separador de miles.
 * - Usa ',' como separador decimal.
 * @param {number | null | undefined} number El número a formatear.
 * @param {object} options Opciones de formato para `toLocaleString`. Por ejemplo, { minimumFractionDigits: 1, maximumFractionDigits: 1 }.
 * @returns {string} El número formateado como string. Si el número es nulo, indefinido o no es un número válido, devuelve '0'.
 */
export const formatNumber = (number, options = {}) => {
  if (number === null || number === undefined || isNaN(number)) {
    return '0';
  }

  // El locale 'de-DE' formatea los números exactamente como se necesita: 1.234,56
  // Es una forma estándar y robusta de manejar la localización de números.
  return number.toLocaleString('de-DE', options);
};

/**
 * Convierte un número decimal de horas a formato "HHh MMm".
 * Por ejemplo, 3.6 horas se convierte en "3h 36m".
 * @param {number} decimalHours El número de horas en formato decimal.
 * @returns {string} Las horas formateadas como "HHh MMm".
 */
export const formatHoursToHHMM = (decimalHours) => {
  if (decimalHours === null || decimalHours === undefined || isNaN(decimalHours)) {
    return '0h 0m';
  }

  const totalMinutes = Math.round(decimalHours * 60);
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;

  return `${hours}h ${minutes}m`;
};
