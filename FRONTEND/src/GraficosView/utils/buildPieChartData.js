// GraficosView/utils/buildPieChartData.js
import { esDiaLibre } from './dayUtils.js';

function esTrabajadorTardio(diasTarde, totalDias, config) {
  if (!config) return false;
  if (config.tipo === 'umbral_mensual') {
    return diasTarde >= Number(config.umbral_tardios_mes || 0);
  }
  // Fallback: porcentaje
  const pct = totalDias > 0 ? (diasTarde / totalDias) * 100 : 0;
  return pct >= Number(config.porcentaje_minimo || 0);
}

/**
 * Clasifica trabajadores en Tempranos / Puntuales / Tardíos / Sin Datos
 * (idéntica lógica a la inline que tenías, solo que ahora pura).
 */
export default function buildPieChartData(datos = [], configTardios, reglaDiezMin = 'todos') {
  const trabajadores = new Map();

  for (const item of datos) {
    if (esDiaLibre(item?.horario_progr_entrada)) continue;

    const key = `${item?.rut || ''}_${item?.nombre || ''}`;
    if (!trabajadores.has(key)) {
      trabajadores.set(key, {
        nombre: item?.nombre,
        rut: item?.rut,
        llegadas_tempranas: 0,
        llegadas_puntuales: 0,
        llegadas_tardias: 0,
        total_dias: 0,
      });
    }
    const t = trabajadores.get(key);
    t.total_dias += 1;

    const minutosTarde = Number(item?.minutos_tarde_entrada);

    if (item?.llego_temprano_entrada) {
      t.llegadas_tempranas += 1;
    } else if (reglaDiezMin === 'solo10min' && minutosTarde > 10) {
      t.llegadas_tardias += 1;
    } else if (reglaDiezMin !== 'solo10min' && minutosTarde > 0) {
      t.llegadas_tardias += 1;
    } else if (item?.horario_progr_entrada && item?.horario_real_entrada) {
      t.llegadas_puntuales += 1;
    }
  }

  let tempranos = 0, puntuales = 0, tardios = 0, sinDatos = 0;

  for (const t of trabajadores.values()) {
    if (t.total_dias === 0) {
      sinDatos += 1;
      continue;
    }

    if (configTardios?.tipo === 'umbral_mensual') {
      // Nueva lógica: ¿es tardío o no?
      if (esTrabajadorTardio(t.llegadas_tardias, t.total_dias, configTardios)) {
        tardios += 1;
      } else {
        // No tardío ⇒ escoger entre temprano y puntual
        if (t.llegadas_tempranas > t.llegadas_puntuales) tempranos += 1;
        else puntuales += 1;
      }
    } else {
      // Lógica predominante original, corregida para priorizar Puntual sobre Temprano en empates
      if (t.llegadas_tardias > t.llegadas_tempranas && t.llegadas_tardias > t.llegadas_puntuales) {
        tardios += 1;
      } else if (t.llegadas_puntuales >= t.llegadas_tempranas) {
        puntuales += 1;
      } else {
        tempranos += 1;
      }
    }
  }

  const total = tempranos + puntuales + tardios + sinDatos;
  const pct = v => (total > 0 ? ((v / total) * 100).toFixed(1) : '0.0');

  const pieData = [
    { name: 'Tempranos', value: tempranos, color: '#009845', percentage: pct(tempranos),
      description: 'Trabajadores cuyo comportamiento más frecuente es llegar temprano' },
    { name: 'Puntuales', value: puntuales, color: '#3b82f6', percentage: pct(puntuales),
      description: 'Trabajadores cuyo comportamiento más frecuente es llegar puntual' },
    { name: 'Tardíos',   value: tardios,   color: '#ef4444', percentage: pct(tardios),
      description: configTardios?.tipo === 'umbral_mensual'
        ? `Trabajadores con ${configTardios.umbral_tardios_mes}+ llegadas tarde en el período`
        : 'Trabajadores cuyo comportamiento más frecuente es llegar tarde' },
    { name: 'Sin Datos', value: sinDatos,  color: '#f59e0b', percentage: pct(sinDatos),
      description: 'Trabajadores sin registros de horarios válidos' },
  ].filter(i => i.value > 0);

  return pieData;
}
