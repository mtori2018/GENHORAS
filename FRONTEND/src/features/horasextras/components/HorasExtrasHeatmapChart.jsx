import React from 'react';

// Componentes de UI básicos para simular Card de Figma
const Card = ({ children, className }) => (
  <div className={`bg-white p-4 rounded-lg shadow-md ${className}`}>
    {children}
  </div>
);

const CardHeader = ({ children, className }) => (
  <div className={`flex flex-row items-center justify-between space-y-0 pb-2 ${className}`}>
    {children}
  </div>
);

const CardTitle = ({ children, className }) => (
  <h4 className={`text-lg text-gray-700 ${className}`}>{children}</h4>
);

const CardContent = ({ children, className }) => (
  <div className={`pt-0 ${className}`}>
    {children}
  </div>
);

// Mock data: weeks (rows) vs days (columns) - intensity from 0 to 1
const mockData = [
  [0.2, 0.3, 0.4, 0.8, 0.9, 0.6, 0.1], // Semana 1
  [0.3, 0.4, 0.5, 0.7, 0.8, 0.4, 0.0], // Semana 2
  [0.1, 0.2, 0.6, 0.9, 0.7, 0.5, 0.0], // Semana 3
  [0.4, 0.5, 0.7, 0.8, 0.9, 0.3, 0.1], // Semana 4
  [0.2, 0.3, 0.4, 0.6, 0.8, 0.7, 0.2], // Semana 5
  [0.1, 0.2, 0.5, 0.7, 0.6, 0.4, 0.0], // Semana 6
  [0.3, 0.4, 0.6, 0.8, 0.9, 0.5, 0.1], // Semana 7
  [0.2, 0.3, 0.7, 0.9, 0.8, 0.6, 0.0], // Semana 8
];

const days = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'];
const weeks = ['S1', 'S2', 'S3', 'S4', 'S5', 'S6', 'S7', 'S8'];

// Get color intensity based on value
const getColor = (value) => {
  if (value === 0) return '#f8fafc'; // Very light gray for no hours
  if (value <= 0.2) return '#fef3c7'; // Very light yellow
  if (value <= 0.4) return '#fcd34d'; // Light yellow
  if (value <= 0.6) return '#f59e0b'; // Orange
  if (value <= 0.8) return '#f97316'; // Dark orange
  return '#dc2626'; // Red for highest intensity
};

export function HorasExtrasHeatmapChart() {
  return (
    <Card className="border border-gray-200">
      <CardHeader>
        <CardTitle>Concentración de Horas Extra (Días vs Semanas)</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-2">
          {/* Header with days */}
          <div className="flex">
            <div className="w-12"></div> {/* Space for week labels */}
            {days.map((day, index) => (
              <div key={index} className="flex-1 text-center text-xs text-gray-600 py-2">
                {day}
              </div>
            ))}
          </div>
          
          {/* Heatmap grid */}
          {mockData.map((week, weekIndex) => (
            <div key={weekIndex} className="flex items-center">
              <div className="w-12 text-xs text-gray-600 text-center">
                {weeks[weekIndex]}
              </div>
              {week.map((value, dayIndex) => (
                <div
                  key={dayIndex}
                  className="flex-1 h-8 mx-0.5 rounded-sm border border-gray-200 flex items-center justify-center cursor-pointer transition-all hover:border-gray-400"
                  style={{
                    backgroundColor: getColor(value)
                  }}
                  title={`${weeks[weekIndex]} - ${days[dayIndex]}: ${(value * 100).toFixed(0)}% intensidad`}
                >
                  <span className="text-xs text-gray-700 opacity-0 hover:opacity-100 transition-opacity">
                    {(value * 100).toFixed(0)}
                  </span>
                </div>
              ))}
            </div>
          ))}
          
          {/* Legend */}
          <div className="flex items-center justify-center gap-4 mt-4 pt-4 border-t border-gray-200">
            <span className="text-xs text-gray-600">Menos</span>
            <div className="flex gap-1">
              {[0, 0.2, 0.4, 0.6, 0.8, 1].map((value, index) => (
                <div
                  key={index}
                  className="w-4 h-4 rounded-sm border border-gray-200"
                  style={{ backgroundColor: getColor(value) }}
                ></div>
              ))}
            </div>
            <span className="text-xs text-gray-600">Más</span>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}