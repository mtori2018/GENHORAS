export function formatDecimalHoursToHHMM(decimalHours) {
  if (typeof decimalHours !== 'number' || isNaN(decimalHours)) {
    return '0h 0m';
  }

  const totalMinutes = Math.round(decimalHours * 60);
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;

  if (hours === 0 && minutes === 0) {
    return '0h 0m';
  }

  let formattedTime = '';
  if (hours > 0) {
    formattedTime += `${hours}h`;
  }
  if (minutes > 0) {
    formattedTime += `${minutes}m`;
  }
  return formattedTime.trim();
}