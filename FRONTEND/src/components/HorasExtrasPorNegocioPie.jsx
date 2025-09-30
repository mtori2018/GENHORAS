import React from "react";
import { PieChart, Pie, Cell, Tooltip, Legend, ResponsiveContainer } from "recharts";
import { formatNumber } from "../utils/numberFormatter.js";

const COLORS = ["#8884d8","#82ca9d","#ffc658","#ff8042","#00C49F","#FFBB28","#FF4444"];
const TAILWIND_COLORS = {
  "ACCESORIOS":"#8884d8","ADMINISTRACIÓN":"#82ca9d","BASES":"#ffc658","COLCHONES":"#ff8042",
  "DESPACHO":"#00C49F","LINEA NATURAL":"#A0522D","LOGISTICA INVERSA":"#FFBB28",
  "MUEBLES":"#FF4444","MATERIAS PRIMAS":"#60A5FA",
};

const CustomizedLegend = ({ data }) => {
  const totalHours = data.reduce((sum, entry) => sum + (entry?.permanenciaAutorizadaHoras ?? 0), 0);

  return (
    <div className="w-full">
      <ul className={`mx-auto max-w-[720px] grid ${data.length > 5 ? 'grid-cols-2' : 'grid-cols-1'} gap-x-8 gap-y-2 list-none justify-items-start`}>
        {data.map((entry, index) => {
          const percent = totalHours > 0 ? ((entry?.permanenciaAutorizadaHoras ?? 0) / totalHours) * 100 : 0;
          const color = TAILWIND_COLORS[entry?.negocio] || COLORS[index % COLORS.length];
          return (
            <li key={`item-${index}`} className="flex items-center min-w-0">
              <span
                className="inline-block w-3 h-3 mr-2 rounded-full"
                style={{ backgroundColor: color }}
              />
              <span className="text-sm text-gray-700 truncate">
                {entry?.negocio}: {percent.toFixed(1)}%
              </span>
            </li>
          );
        })}
      </ul>
    </div>
  );
};
export default function HorasExtrasPorNegocioPie({ data }) {
  const safe = Array.isArray(data) ? data : [];
  const filteredData = safe.filter(
    (e) => (e?.permanenciaAutorizadaHoras ?? 0) > 0 && e?.negocio && e.negocio !== "Desconocido"
  );

  const getSliceColor = (entry, index) =>
    TAILWIND_COLORS[entry?.negocio] || COLORS[index % COLORS.length];

  return (
    <div className="w-full h-[500px] flex flex-col bg-gradient-to-br from-gray-50 to-gray-200 border border-gray-300 shadow-lg rounded-xl">
      <h3 className="text-lg font-semibold px-4 pt-4 text-gray-800">Horas Extras por Negocio</h3>
      <ResponsiveContainer width="100%" height={400} className="pb-4">
        <PieChart>
          <defs>
            {filteredData.map((entry, index) => {
              const color = getSliceColor(entry, index);
              return (
                <linearGradient key={`pieGradient-${index}`} id={`pieColor-${index}`} x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor={color} stopOpacity={0.8} />
                  <stop offset="95%" stopColor={color} stopOpacity={0.5} />
                </linearGradient>
              );
            })}
          </defs>

          <Pie
            data={filteredData}
            dataKey="permanenciaAutorizadaHoras"
            nameKey="negocio"
            cx="50%"
            cy="50%"
            outerRadius={100}
            cornerRadius={5}
            labelLine={false}
          >
            {filteredData.map((entry, index) => (
              <Cell key={`cell-${index}`} fill={`url(#pieColor-${index})`} />
            ))}
          </Pie>

          <Tooltip
            formatter={(value, name, item) => {
              const negocio = item?.payload?.negocio ?? name ?? "";
              const v = formatNumber(value, { minimumFractionDigits: 1, maximumFractionDigits: 1 });
              return [`${v} hrs`, negocio];
            }}
          />

          {/* Deja que Recharts construya el Legend automáticamente */}
          <Legend
            layout="horizontal"
            verticalAlign="bottom"
            align="center"
            wrapperStyle={{ width: '100%', paddingTop: 8 }}
            content={(props) => <CustomizedLegend {...props} data={filteredData} />}
          />
        </PieChart>
      </ResponsiveContainer>
    </div>
  );
}
