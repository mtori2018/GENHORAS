// FRONTEND/src/GraficosView/TopTempranosChart.jsx
import React, { useMemo } from 'react';
import {
  ResponsiveContainer, BarChart, CartesianGrid, XAxis, YAxis, Tooltip, Bar, Cell
} from 'recharts';

// Genera rampa HSL de claro → oscuro (más contraste)
const makeHslRamp = (h=145, s=82, lStart=64, lEnd=36, steps=19) =>
  Array.from({ length: steps }, (_, i) => {
    const l = lStart - ((lStart - lEnd) * i / (steps - 1)); // 64 → 36
    return `hsl(${h}, ${s}%, ${l}%)`;
  });

// 👉 Ajusta estos números si quieres afinar el contraste
const GREEN_RAMP = makeHslRamp(145, 82, 64, 36, 19);
const GAMMA = 0.75; // <1 = más diferencia visible en bajos (sin exagerar)

export default function TopTempranosChart({
  data = [],
  onBarClick,
  colorBy = 'rank',   // 'rank' | 'index'
  manualColors
}) {
  const palette = manualColors?.length ? manualColors : GREEN_RAMP;
  const lastIdx = Math.max(0, palette.length - 1);

  // índice original -> ranking por valor (desc)
  const rankByIdx = useMemo(() => {
    if (colorBy !== 'rank') return null;
    const arr = data.map((d, i) => ({ i, v: Number(d?.minutos ?? 0) }));
    arr.sort((a, b) => b.v - a.v); // mayor a menor
    const map = new Map();
    arr.forEach((it, rank) => map.set(it.i, rank)); // 0 = top (mayor valor)
    return map;
  }, [data, colorBy]);

  const colorFor = (_entry, i) => {
    if (!data?.length) return palette[0];

    if (colorBy === 'index') {
      const idx = Math.min(i, lastIdx);
      return palette[idx];
    }

    // Por ranking de valor — máximo = más oscuro
    const rank = rankByIdx?.get(i) ?? i;        // 0..N-1 (0 es el mayor)
    const denom = Math.max(1, data.length - 1);
    const t = 1 - (rank / denom);               // top -> 1, menor -> 0
    const tGamma = Math.pow(t, GAMMA);          // acentúa diferencia en bajos
    const idx = Math.min(Math.round(tGamma * lastIdx), lastIdx);
    return palette[idx];
  };

  return (
    <div className="h-96 mt-4">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart
          data={data}
          layout="vertical"
          margin={{ top: 20, right: 30, left: -40, bottom: 20 }}
        >
          <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
          <XAxis
            type="number"
            label={{ value: 'Minutos temprano', position: 'insideBottom', offset: -5 }}
            stroke="#64748b"
          />
          <YAxis
            dataKey="nombreCorto"
            type="category"
            width={180}
            fontSize={11}
            stroke="#64748b"
            interval={0}
          />
          <Tooltip
            formatter={(value) => [`${value} min`, 'Minutos temprano']}
            contentStyle={{
              backgroundColor: '#f8fafc',
              border: '1px solid #e2e8f0',
              borderRadius: '8px',
              boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1)'
            }}
          />
          <Bar
            dataKey="minutos"
            radius={[0, 4, 4, 0]}           // extremo derecho redondeado (barras horizontales)
            style={{ cursor: 'pointer' }}
            isAnimationActive={false}
            onClick={(payload) => onBarClick && onBarClick(payload, 'temprano')}
          >
            {data.map((entry, i) => (
              <Cell key={`cell-${i}`} fill={colorFor(entry, i)} />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
