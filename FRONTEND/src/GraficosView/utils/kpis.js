// GraficosView/utils/kpis.js
import { esDiaLibre } from './dayUtils.js';

/**
 * KPIs derivados desde los registros (promedios y % puntualidad).
 * Si pasas pieChartData, recalcula porcentajePuntualidadGeneral
 * como (Tempranos + Puntuales) / Total (igual a la vista de torta).
 */
export default function computeKpis(datos = [], { pieChartData, reglaDiezMin = 'todos' } = {}) {
  const valid = datos.filter(d => !esDiaLibre(d?.horario_progr_entrada));

  // Helper para la regla de 10 minutos
  const isLateByRule = (minutos, rule) => {
    if (rule === 'solo10min') return (minutos || 0) > 10;
    return (minutos || 0) > 0; // Default for 'todos'
  };

  // Totales y promedios
  const tardios = valid.filter(d => {
    if (reglaDiezMin === 'solo10min') {
      return (Number(d?.minutos_tarde_entrada) || 0) > 10;
    }
    return (Number(d?.minutos_tarde_entrada) || 0) > 0; // Default for 'todos'
  });
  const tempranos = valid.filter(d => d?.llego_temprano_entrada);
  const puntuales = valid.filter(d =>
    !d?.llego_temprano_entrada &&
    Number(d?.minutos_tarde_entrada) === 0 &&
    d?.horario_progr_entrada && d?.horario_real_entrada
  );

  const totalLlegadasTardias = tardios.length;
  const promedioMinutosAtraso = totalLlegadasTardias
    ? tardios.reduce((s, x) => s + Number(x.minutos_tarde_entrada || 0), 0) / totalLlegadasTardias
    : 0;

  const llegadaTempranaPromedio = tempranos.length
    ? tempranos.reduce((s, x) => s + Number(x.minutos_temprano_entrada || 0), 0) / tempranos.length
    : 0;

  const llegadaTardePromedio = totalLlegadasTardias
    ? tardios.reduce((s, x) => s + Number(x.minutos_tarde_entrada || 0), 0) / totalLlegadasTardias
    : 0;

  const totalValid = valid.length || 1;
  const pct = n => Number(((n / totalValid) * 100).toFixed(1));

  let porcentajePuntualidadGeneral = pct(tempranos.length + puntuales.length);

  // Si vino pieChartData (clasificación por trabajador), usa esa misma métrica
  if (Array.isArray(pieChartData) && pieChartData.length) {
    const v = name => pieChartData.find(i => i.name === name)?.value || 0;
    const sum = v('Tempranos') + v('Puntuales') + v('Tardíos') + v('Sin Datos');
    porcentajePuntualidadGeneral = sum > 0 ? Number((((v('Tempranos') + v('Puntuales')) / sum) * 100).toFixed(1)) : 0;
  }

  // Distintos trabajadores (por si quieres mostrarlo)
  const trabajadoresUnicos = new Set(valid.map(d => `${d?.rut || ''}_${d?.nombre || ''}`)).size;

  // Registros con horarios programados
  const registrosConHorarios = valid.filter(d => d?.horario_progr_entrada && d?.horario_progr_salida).length;

  return {
    totalTrabajadores: trabajadoresUnicos,
    totalRegistros: datos.length,
    registrosConHorarios,
    porcentajePuntualidad: {
      temprano: pct(tempranos.length),
      puntual: pct(puntuales.length),
      tarde: pct(tardios.length)
    },
    porcentajePuntualidadGeneral,
    totalLlegadasTardias,
    promedioMinutosAtraso,
    llegadaTempranaPromedio,
    llegadaTardePromedio
  };
}
