import React, { Suspense, lazy, memo } from 'react';
import LazyLoader from './LazyLoader';
import ChartSkeleton from './skeletons/ChartSkeleton';

// Import directo de Recharts para evitar problemas de dependencias
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  PieChart,
  Pie,
  Cell,
  LineChart,
  Line,
  Area,
  AreaChart
} from 'recharts';

/**
 * Componente LazyBarChart - Gráfico de barras con lazy loading
 */
export const LazyBarChart = memo(({ 
  data = [], 
  dataKey, 
  xAxisKey, 
  height = "h-64",
  title = "Cargando gráfico de barras...",
  threshold = 0.2,
  rootMargin = "150px",
  color = "#3b82f6",
  onClick,
  ...props 
}) => {
  return (
    <LazyLoader
      threshold={threshold}
      rootMargin={rootMargin}
      fallback={<ChartSkeleton height={height} title={title} showBars={true} />}
      minHeight={height}
    >
      <div className={height}>
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} {...props}>
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis dataKey={xAxisKey} />
            <YAxis />
            <Tooltip />
            <Bar
              dataKey={dataKey}
              fill={color}
              radius={[4, 4, 0, 0]}
              cursor="pointer"
              onClick={onClick}
            />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </LazyLoader>
  );
});

/**
 * Componente LazyPieChart - Gráfico de pie con lazy loading
 */
export const LazyPieChart = memo(({ 
  data = [], 
  dataKey = "value",
  nameKey = "name",
  height = "h-64",
  title = "Cargando gráfico circular...",
  threshold = 0.1,
  rootMargin = "100px",
  colors = ['#ef4444', '#f97316', '#22c55e', '#a855f7'],
  onClick,
  disabled = false,
  ...props 
}) => {
  if (disabled) {
    // Si está deshabilitado, mostrar inmediatamente sin lazy loading
    return (
      <div className={height}>
        <ResponsiveContainer width="100%" height="100%">
          <PieChart {...props}>
            <Pie
              data={data}
              dataKey={dataKey}
              nameKey={nameKey}
              cx="50%"
              cy="50%"
              outerRadius={80}
              innerRadius={40}
              paddingAngle={3}
              onClick={onClick}
              style={{ cursor: onClick ? 'pointer' : 'default' }}
            >
              {data.map((entry, index) => (
                <Cell
                  key={`cell-${index}`}
                  fill={entry.color || colors[index % colors.length]}
                />
              ))}
            </Pie>
            <Tooltip />
          </PieChart>
        </ResponsiveContainer>
      </div>
    );
  }

  return (
    <LazyLoader
      threshold={threshold}
      rootMargin={rootMargin}
      fallback={<ChartSkeleton height={height} title={title} showBars={false} />}
      minHeight={height}
    >
      <div className={height}>
        <ResponsiveContainer width="100%" height="100%">
          <PieChart {...props}>
            <Pie
              data={data}
              dataKey={dataKey}
              nameKey={nameKey}
              cx="50%"
              cy="50%"
              outerRadius={80}
              innerRadius={40}
              paddingAngle={3}
              onClick={onClick}
              style={{ cursor: onClick ? 'pointer' : 'default' }}
            >
              {data.map((entry, index) => (
                <Cell
                  key={`cell-${index}`}
                  fill={entry.color || colors[index % colors.length]}
                />
              ))}
            </Pie>
            <Tooltip />
          </PieChart>
        </ResponsiveContainer>
      </div>
    </LazyLoader>
  );
});

/**
 * Componente LazyLineChart - Gráfico de líneas con lazy loading
 */
export const LazyLineChart = memo(({ 
  data = [], 
  dataKey, 
  xAxisKey,
  height = "h-64",
  title = "Cargando gráfico de líneas...",
  threshold = 0.1,
  rootMargin = "200px",
  color = "#3b82f6",
  ...props 
}) => {
  return (
    <LazyLoader
      threshold={threshold}
      rootMargin={rootMargin}
      fallback={<ChartSkeleton height={height} title={title} showBars={false} />}
      minHeight={height}
    >
      <div className={height}>
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={data} {...props}>
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis dataKey={xAxisKey} />
            <YAxis />
            <Tooltip />
            <Line
              type="monotone"
              dataKey={dataKey}
              stroke={color}
              strokeWidth={2}
              dot={{ fill: color, strokeWidth: 2, r: 4 }}
              activeDot={{ r: 6 }}
            />
          </LineChart>
        </ResponsiveContainer>
      </div>
    </LazyLoader>
  );
});

// Asignar displayName para debugging
LazyBarChart.displayName = 'LazyBarChart';
LazyPieChart.displayName = 'LazyPieChart';
LazyLineChart.displayName = 'LazyLineChart';

export default {
  LazyBarChart,
  LazyPieChart,
  LazyLineChart
};
