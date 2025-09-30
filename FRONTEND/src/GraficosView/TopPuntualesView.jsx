// src/GraficosView/TopPuntualesView.jsx
import { lazy, Suspense } from 'react';
import { FiBarChart2 } from 'react-icons/fi';
import ChartPlaceholder from '../components/common/ChartPlaceholder.jsx'; // ajusta la ruta

const TopTempranosChart = lazy(() =>
  import('../features/puntualidad/components/TopTempranosChart.jsx')
);

export default function TopPuntualesView({ data, onBarClick }) {
  return (
    <div className="card-rosen p-6">
      <h3 className="rosen-title-5 rosen-medium flex items-center gap-2 text-rosen-gray">
        <FiBarChart2 /> Top Minutos de Llegada Temprana (total)
      </h3>
      <p className="text-sm text-rosen-gray-500 mb-2">
        Acumulado de minutos de llegada temprana. Solo días laborables; excluye días libres
      </p>
      <p className="text-xs text-blue-600 mb-4 font-medium">
        💡 Haz click en cualquier barra para ver el historial completo del trabajador
      </p>
      <div className="h-96 mt-4">
        <Suspense fallback={<ChartPlaceholder title="Gráfico de Top Puntuales" height="h-96" />}>
          <TopTempranosChart data={data || []} onBarClick={onBarClick} />
        </Suspense>
      </div>
    </div>
  );
}
