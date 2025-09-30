// src/GraficosView/utils/dayUtils.js

// Detecta si el día es libre/festivo según el horario programado
export const esDiaLibre = (horario_progr_entrada) => {
  return horario_progr_entrada === 'LIBRE' ||
         horario_progr_entrada === 'libre' ||
         horario_progr_entrada === 'FESTIVO' ||
         horario_progr_entrada === 'festivo' ||
         (horario_progr_entrada && horario_progr_entrada.toLowerCase().includes('libre')) ||
         (horario_progr_entrada && horario_progr_entrada.toLowerCase().includes('festivo'));
};

// Clasifica el registro en: LIBRE, EXTRA, AUSENCIA, LABORAL o SIN_HORARIO
export const analizarTipoDia = (item) => {
  const esLibre = item.horario_progr_entrada === 'LIBRE' ||
                  item.horario_progr_entrada === 'libre' ||
                  item.horario_progr_entrada === 'FESTIVO' ||
                  item.horario_progr_entrada === 'festivo' ||
                  (item.horario_progr_entrada && item.horario_progr_entrada.toLowerCase().includes('libre')) ||
                  (item.horario_progr_entrada && item.horario_progr_entrada.toLowerCase().includes('festivo'));

  const esFinDeSemana = item.dia_semana === 'SABADO' ||
                        item.dia_semana === 'DOMINGO' ||
                        item.dia_semana === 'Sábado' ||
                        item.dia_semana === 'Domingo';

  const trabajoReal = item.horario_real_entrada &&
                      item.horario_real_salida &&
                      item.horario_real_entrada !== '' &&
                      item.horario_real_salida !== '';

  const tieneHorarioProgramado = item.horario_progr_entrada &&
                                 item.horario_progr_salida &&
                                 item.horario_progr_entrada !== '' &&
                                 item.horario_progr_salida !== '';

  // Libre / fin de semana
  if (esLibre || esFinDeSemana) {
    if (trabajoReal) return 'EXTRA'; // trabajó en día libre/fin de semana
    return 'LIBRE';                  // libre real -> excluir
  }

  // Día laboral sin horario programado
  if (!tieneHorarioProgramado) return 'SIN_HORARIO';

  // Tenía horario pero no trabajó -> ausencia
  if (tieneHorarioProgramado && !trabajoReal) return 'AUSENCIA';

  return 'LABORAL';
};
