import React from 'react';
import { ResponsiveContainer, AreaChart, CartesianGrid, XAxis, YAxis, Tooltip, Area } from 'recharts';

export default function HistorialDiarioArea({ data }) {
  if (!data || data.length === 0) return null;
  return (
    <div className="h-96 mt-4">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data}>
          <defs>
            <linearGradient id="colorTemprano" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#10b981" stopOpacity={0.8}/>
              <stop offset="95%" stopColor="#10b981" stopOpacity={0.1}/>
            </linearGradient>
            <linearGradient id="colorPuntual" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.8}/>
              <stop offset="95%" stopColor="#3b82f6" stopOpacity={0.1}/>
            </linearGradient>
            <linearGradient id="colorTarde" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#ef4444" stopOpacity={0.8}/>
              <stop offset="95%" stopColor="#ef4444" stopOpacity={0.1}/>
            </linearGradient>
            <linearGradient id="colorExtra" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#8b5cf6" stopOpacity={0.8}/>
              <stop offset="95%" stopColor="#8b5cf6" stopOpacity={0.1}/>
            </linearGradient>
            <linearGradient id="colorAusencia" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#6b7280" stopOpacity={0.8}/>
              <stop offset="95%" stopColor="#6b7280" stopOpacity={0.1}/>
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
          <XAxis dataKey="fechaFormateada" angle={-45} textAnchor="end" height={60} fontSize={11} stroke="#64748b"
            interval={(function(){const len=data?.length||0; if(len<=15)return 0; if(len<=30)return 1; if(len<=60)return 2; return Math.floor(len/15)})()} />
          <YAxis stroke="#64748b" label={{ value: 'Registros', angle: -90, position: 'insideLeft' }} />
          <Tooltip
            formatter={(value, name) => [
              value,
              name === 'temprano' ? '🟢 Trabajadores Tempranos' :
              name === 'puntual' ? '🔵 Trabajadores Puntuales' :
              name === 'tarde' ? '🔴 Trabajadores Tardíos' :
              name === 'extra' ? '🟣 Trabajadores Extras' :
              name === 'ausencia' ? '⚫ Trabajadores Ausentes' : name
            ]}
            labelFormatter={(label, payload) => {
              if (payload && payload.length > 0) {
                const row = payload[0].payload;
                let info = `📅 Fecha: ${label}`;
                if (row.total) info += `\n👥 Total trabajadores únicos: ${row.total}`;
                if (row.esExtra) info += `\n🟣 DÍA EXTRA (FDS Libre con trabajo)`;
                if (row.diaSemana) info += `\n📆 ${row.diaSemana}`;
                if (row.tipoDia) info += `\n🏷️ Tipo: ${row.tipoDia}`;
                return info;
              }
              return `📅 Fecha: ${label}`;
            }}
            contentStyle={{ backgroundColor: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '8px', boxShadow: '0 4px 6px -1px rgba(0,0,0,0.1)' }}
          />
          <Area type="monotone" dataKey="temprano" stackId="1" stroke="#10b981" fill="url(#colorTemprano)" name="Trabajadores Tempranos" isAnimationActive={false} />
          <Area type="monotone" dataKey="puntual" stackId="1" stroke="#3b82f6" fill="url(#colorPuntual)" name="Trabajadores Puntuales" isAnimationActive={false} />
          <Area type="monotone" dataKey="tarde" stackId="1" stroke="#ef4444" fill="url(#colorTarde)" name="Trabajadores Tardíos" isAnimationActive={false} />
          <Area type="monotone" dataKey="extra" stackId="1" stroke="#8b5cf6" fill="url(#colorExtra)" name="Trabajadores Extras" isAnimationActive={false} />
          <Area type="monotone" dataKey="ausencia" stackId="1" stroke="#6b7280" fill="url(#colorAusencia)" name="Trabajadores Ausentes" isAnimationActive={false} />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}

