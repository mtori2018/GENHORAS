// src/components/kpi/MarcasAlteradasKPI.jsx
import { useState, lazy, Suspense } from 'react';
import { FiAlertTriangle } from 'react-icons/fi';
import ChartPlaceholder from '../../components/common/ChartPlaceholder.jsx';

const MarcasAlteradasDetail = lazy(() =>
  import('../../features/puntualidad/components/MarcasAlteradasDetail.jsx')
);

/**
 * Props:
 *  - totals: { totalSoloSalida, totalSoloEntrada }
 *  - series: { topSoloSalida: [{nombre, conteo}], topSoloEntrada: [{nombre, conteo}] }
 */
export default function MarcasAlteradasKPI({ totals, series }) {
  const [open, setOpen] = useState(false);
  const total = (totals?.totalSoloSalida || 0) + (totals?.totalSoloEntrada || 0);

  return (
    <>
      <div className="card-rosen p-4 h-full flex flex-col justify-between">
        <div className="flex items-center gap-2">
          <div className="rounded-full p-2 bg-red-50 text-red-600">
            <FiAlertTriangle />
          </div>
          <div>
            <p className="text-xs text-rosen-gray-500">KPI</p>
            <h4 className="rosen-title-6 rosen-medium text-rosen-gray">Marcas alteradas</h4>
          </div>
        </div>

        <div className="mt-3">
          <div className="text-3xl font-semibold text-rosen-gray">
            {total}
          </div>
          <p className="text-xs text-rosen-gray-500">
            {totals?.totalSoloSalida ?? 0} solo salida · {totals?.totalSoloEntrada ?? 0} solo entrada
          </p>
        </div>

        <div className="mt-4">
          <button
            className="btn-rosen-primary"
            onClick={() => setOpen(true)}
            aria-label="Ver detalle marcas alteradas"
          >
            Ver detalle
          </button>
        </div>
      </div>

      {/* Modal */}
      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
          <div className="bg-white rounded-2xl w-full max-w-5xl p-6 shadow-xl">
            <div className="flex items-center justify-between mb-4">
              <h3 className="rosen-title-5 rosen-medium text-rosen-gray flex items-center gap-2">
                <FiAlertTriangle /> Detalle de marcas alteradas
              </h3>
              <button className="btn-rosen-secondary" onClick={() => setOpen(false)}>Cerrar</button>
            </div>
            <Suspense fallback={<ChartPlaceholder title="Cargando detalle" height="h-96" />}>
              <MarcasAlteradasDetail series={series} />
            </Suspense>
          </div>
        </div>
      )}
    </>
  );
}
