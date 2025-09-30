import React from 'react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';

const HorasExtrasPermanenciaAnualChart = ({ data, title }) => {
  if (!data || data.length === 0) {
    return (
      <div className="flex items-center justify-center h-full text-gray-500">
        No hay datos disponibles para mostrar el gráfico.
      </div>
    );
  }

  return (
    <div className="w-full h-auto">
      <h3 className="text-lg font-semibold mb-4 text-gray-800">{title}</h3>
      <ResponsiveContainer width="100%" height={300}>
        <LineChart
          data={data}
          margin={{
            top: 5,
            right: 30,
            left: 20,
            bottom: 5,
          }}
        >
          <CartesianGrid strokeDasharray="3 3" />
          <XAxis dataKey="ANIO_MES" />
          <YAxis />
          <Tooltip />
          <Legend />
          <Line type="monotone" dataKey="HE_H" stroke="#8884d8" activeDot={{ r: 8 }} name="Horas Extra" />
          <Line type="monotone" dataKey="PERMANENCIA_H" stroke="#82ca9d" name="Horas Permanencia" />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
};

export default HorasExtrasPermanenciaAnualChart;