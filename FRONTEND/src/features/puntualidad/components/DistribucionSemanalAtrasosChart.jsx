// FRONTEND/src/GraficosView/DistribucionSemanalAtrasosChart.jsx
import React, { useMemo } from 'react';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, Cell
} from 'recharts';

const GAMMA = 0.75; // <1 acentúa diferencias sin exagerar (ajusta si quieres)

// Genera rampa HSL de claro → oscuro (Oxford blue-ish)
// h ~ 222 (azul profundo), s ~ 60–68, L de 60 → 28 para buen contraste
const makeHslRamp = (h = 222, s = 64, lStart = 60, lEnd = 28, steps = 19) =>
  Array.from({ length: Math.max(steps, 1) }, (_, i) => {
    const l = lStart - ((lStart - lEnd) * i / Math.max(steps - 1, 1));
    return `hsl(${h}, ${s}%, ${l}%)`;
  });

const DistribucionSemanalAtrasosChart = ({ rawData, isLoading, reglaDiezMin }) => {
  const datosTemporal = useMemo(() => {
    if (!rawData || rawData.length === 0) {
      return [];
    }

    const isLateByRule = (minutos) => {
      if (reglaDiezMin === 'solo10min') return (minutos || 0) > 10;
      return (minutos || 0) > 0;
    };

    const analisisTemporal = {};
    const diasSemana = ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado', 'Domingo'];
    diasSemana.forEach(dia => { analisisTemporal[dia] = 0; });

    rawData
      .filter(item => isLateByRule(item.minutos_tarde_entrada))
      .forEach(item => {
        const fecha = new Date(`${item.fecha}T00:00:00`);
        const diaSemanaNum = fecha.getDay();
        const diasOrdenados = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'];
        const diaSemana = diasOrdenados[diaSemanaNum];
        analisisTemporal[diaSemana]++;
      });

    return diasSemana
      .map(dia => ({
        dia,
        laborales: ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes'].includes(dia) ? (analisisTemporal[dia] || 0) : 0,
        findesSemana: ['Sábado', 'Domingo'].includes(dia) ? (analisisTemporal[dia] || 0) : 0,
        total: analisisTemporal[dia] || 0,
        esLaboral: ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes'].includes(dia)
      }))
      .filter(item => item.total > 0 || item.esLaboral);
  }, [rawData, reglaDiezMin]); // ← depend de la regla también

  // Paleta dinámica: un color por barra (o al menos 7 pasos)
  const palette = useMemo(
    () => makeHslRamp(222, 64, 60, 28, Math.max(7, datosTemporal.length)),
    [datosTemporal.length]
  );

  // Ranking por valor (usamos la serie 'laborales', que es la que se grafica)
  const rankByIdx = useMemo(() => {
    const arr = datosTemporal.map((d, i) => ({ i, v: Number(d?.laborales ?? 0) }));
    arr.sort((a, b) => b.v - a.v); // mayor → menor
    const map = new Map();
    arr.forEach((it, rank) => map.set(it.i, rank)); // 0 = top (más atrasos)
    return map;
  }, [datosTemporal]);

  const lastIdx = Math.max(0, palette.length - 1);
  const colorFor = (i) => {
    const denom = Math.max(1, datosTemporal.length - 1);
    const rank = rankByIdx.get(i) ?? i; // 0..N-1
    const t = 1 - (rank / denom);       // top -> 1 (más oscuro), bajo -> 0 (más claro)
    const tGamma = Math.pow(t, GAMMA);
    const idx = Math.min(Math.round(tGamma * lastIdx), lastIdx);
    return palette[idx];
  };

  if (isLoading) {
    return (
      <div className="card-rosen p-6 h-full flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-rosen-red mx-auto"></div>
          <p className="mt-2 text-sm text-rosen-gray">Cargando datos...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="h-64">
        <ResponsiveContainer width="100%" height="150%">
          <BarChart data={datosTemporal}>
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis dataKey="dia" />
            <YAxis />
            <Tooltip
              formatter={(value, name) => {
                if (name === 'laborales') return [`${value} llegadas tardías`, 'Días Laborales'];
                if (name === 'findesSemana') return [`${value} llegadas tardías`, 'Fines de Semana'];
                return [`${value} llegadas tardías`, name];
              }}
            />
            <Legend />
            <Bar dataKey="laborales" name="Días Laborales" radius={[4, 4, 0, 0]}>
              {datosTemporal.map((_, i) => (
                <Cell key={`cell-lab-${i}`} fill={colorFor(i)} />
              ))}
            </Bar>
            {/* Si más adelante quieres pintar 'findesSemana' con otra paleta, añadimos otro <Bar> con su propio <Cell>. */}
          </BarChart>
        </ResponsiveContainer>
      </div>
  );
};

export default DistribucionSemanalAtrasosChart;
