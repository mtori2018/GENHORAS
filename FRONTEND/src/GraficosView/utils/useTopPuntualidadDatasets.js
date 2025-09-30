// FRONTEND/src/GraficosView/utils/useTopPuntualidadDatasets.js
import { useMemo } from 'react';
import { esDiaLibre } from '../utils/dayUtils.js';

export default function useTopPuntualidadDatasets({ data, filters }) {
  return useMemo(() => {
    // DEBUG: Inspeccionar datos brutos
    if (data?.rawData?.length > 0) {
      console.log('datos_brutos_hook', data.rawData.slice(0, 5));
    }

    if (!data?.rawData) {
      return {
        llegadasTempranasData: [],      // minutos temprano (promedio)
        llegadasTardiasData: [],        // veces tarde
        conteoTempranasVecesData: [],   // NUEVO: veces temprano
        totalAtrasoMinutosData: [],     // NUEVO: minutos tarde 
      };
    }
// --- Helper para rellenar hasta 20 elementos ---
const padTo20 = (arr, placeholderShape = {}) => {
  const out = [...arr];
  while (out.length < 20) {
    out.push({
      nombre: "—",
      nombreCorto: "—",
      rut: "",
      centro_costo: "",
      ...placeholderShape,
    });
  }
  return out.slice(0, 20);
};
        // --- Turno robusto por rango horario programado (no depender de igualdad exacta) ---
    const toHHMM = (s = '') => (s || '').slice(0,5);          // 'HH:MM'
    const toMinutes = (hhmm) => {
      const [h, m] = (hhmm || '00:00').split(':').map(n => parseInt(n, 10) || 0);
      return (h * 60) + m;
    };
    const getTurnoFromHorario = (horarioProgr = '') => {
      const mins = toMinutes(toHHMM(horarioProgr));
      // Ajusta los rangos a tu realidad: aquí se asume diurno ~[07:00, 12:00], vespertino ~[15:00, 20:00]
      if (mins >= (7*60) && mins <= (12*60)) return 'diurno';
      if (mins >= (15*60) && mins <= (20*60)) return 'vespertino';
      return 'otro';
    };
    const matchTurno = (horarioProgr = '') => {
      if (!filters?.turno || filters.turno === 'todos') return true;
      return getTurnoFromHorario(horarioProgr) === filters.turno;
    };

    // Helper para la regla de 10 minutos
    const isLateByRule = (minutos) => {
      if (filters.reglaDiezMin === 'solo10min') return (minutos || 0) > 10;
      return (minutos || 0) > 0;
    };

    // Helper nombre corto
    const nombreCorto = (nombre = '') => {
      const p = (nombre || '').split(' ');
      if (p.length >= 3) return `${p[0]} ${p[2]}`;
      if (p.length === 2) return `${p[0]} ${p[1]}`;
      return p[0] || '';
    };

    // === 1) Top puntuales por MINUTOS TOTALES temprano (RECONSTRUIDO) ===
    const llegadasTempranasData = (() => {
      const map = {};
      // Filtrar registros que tienen horario programado y real
      const filtered = data.rawData.filter(r =>
        r.horario_progr_entrada && r.horario_real_entrada &&
        !esDiaLibre(r.horario_progr_entrada) &&
        matchTurno(r.horario_progr_entrada)
      );

      filtered.forEach((r) => {
        const progMinutes = toMinutes(toHHMM(r.horario_progr_entrada));
        const realMinutes = toMinutes(toHHMM(r.horario_real_entrada));
        
        // Calcular minutos temprano solo si la llegada real es antes que la programada
        if (realMinutes < progMinutes) {
          const minutosTemprano = progMinutes - realMinutes;

          // Excluir anomalías (llegadas más de 2 horas antes)
          if (minutosTemprano > 120) {
            return; 
          }

          if (!map[r.nombre]) {
            map[r.nombre] = {
              nombre: r.nombre,
              rut: r.rut,
              centro_costo: r.centro_costo,
              totalMinutos: 0,
            };
          }
          map[r.nombre].totalMinutos += minutosTemprano;
        }
      });

      return Object.values(map)
        .map((x) => ({
          ...x,
          nombreCorto: nombreCorto(x.nombre),
          minutos: x.totalMinutos, // Asignar el total a la propiedad 'minutos' que usa el gráfico
        }))
        .filter(x => x.minutos > 0) // Solo incluir si hay minutos que mostrar
        .sort((a, b) => b.minutos - a.minutos)
        .slice(0, 20);
    })();

    // === 2) Top atrasos por VECES (ya existía) ===
    const llegadasTardiasData = (() => {
      const map = {};
      const filtered = data.rawData.filter(
        (r) =>
          isLateByRule(r.minutos_tarde_entrada) && // Aplicar la regla aquí
          !esDiaLibre(r.horario_progr_entrada) &&
          matchTurno(r.horario_progr_entrada)
      );
      filtered.forEach((r) => {
        if (!map[r.nombre]) {
          map[r.nombre] = {
            nombre: r.nombre,
            rut: r.rut,
            centro_costo: r.centro_costo,
            vecesLlegaTarde: 0,
            totalMinutosTarde: 0,
            peorRetraso: 0,
            fechaPeorRetraso: r.fecha,
          };
        }
        map[r.nombre].vecesLlegaTarde += 1;
        map[r.nombre].totalMinutosTarde += r.minutos_tarde_entrada;
        if (r.minutos_tarde_entrada > map[r.nombre].peorRetraso) {
          map[r.nombre].peorRetraso = r.minutos_tarde_entrada;
          map[r.nombre].fechaPeorRetraso = r.fecha;
        }
      });
      return Object.values(map)
        .sort((a, b) => b.vecesLlegaTarde - a.vecesLlegaTarde)
        .slice(0, 20)
        .map((x) => ({
          ...x,
          nombreCorto: nombreCorto(x.nombre),
          minutos: x.vecesLlegaTarde,
          promedioMinutosTarde: Math.round(
            x.totalMinutosTarde / x.vecesLlegaTarde
          ),
        }));
    })();

    // === 3) NUEVO: Top por VECES de llegadas tempranas ===
    const conteoTempranasVecesData = (() => {
      const map = {};
      const filtered = data.rawData.filter(
        (r) =>
          r.llego_temprano_entrada &&
          !esDiaLibre(r.horario_progr_entrada) &&
          matchTurno(r.horario_progr_entrada)
      );
      filtered.forEach((r) => {
        if (!map[r.nombre]) {
          map[r.nombre] = {
            nombre: r.nombre,
            rut: r.rut,
            centro_costo: r.centro_costo,
            vecesTemprano: 0,
          };
        }
        map[r.nombre].vecesTemprano += 1;
      });

      return Object.values(map)
        .map((x) => ({
          ...x,
          nombreCorto: nombreCorto(x.nombre),
        }))
        .sort((a, b) => b.vecesTemprano - a.vecesTemprano)
        .slice(0, 20);
    })();

     // === 4) NUEVO: Top por TIEMPO de atraso (MINUTOS TOTALES) ===
    const totalAtrasoMinutosData = (() => {
      const map = {};
      const filtered = data.rawData.filter((r) =>
        isLateByRule(r.minutos_tarde_entrada) && // Aplicar la regla aquí
        !esDiaLibre(r.horario_progr_entrada) &&
        matchTurno(r.horario_progr_entrada)
      );
      filtered.forEach((r) => {
        const anomalia = r.minutos_tarde_entrada > 120; // excluir >120
        if (!map[r.nombre]) {
          map[r.nombre] = {
            nombre: r.nombre,
            rut: r.rut,
            centro_costo: r.centro_costo,
totalMin: 0,
            
          };
        }
         map[r.nombre].totalMin += r.minutos_tarde_entrada;
      });

      return Object.values(map)
       
        .map((x) => ({
          ...x,
          nombreCorto: nombreCorto(x.nombre),
          minutosTotalesAtraso: x.totalMin,
        }))
        .sort((a, b) => b.minutosTotalesAtraso - a.minutosTotalesAtraso)

        .slice(0, 20);
    })();

    return {
  llegadasTempranasData: llegadasTempranasData, // Usar el cálculo corregido
  llegadasTardiasData: llegadasTardiasData.slice(0, 20),
  conteoTempranasVecesData: conteoTempranasVecesData.slice(0, 20),
  totalAtrasoMinutosData: totalAtrasoMinutosData.slice(0, 20),
};


  }, [data, filters]);
}
