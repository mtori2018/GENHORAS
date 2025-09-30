import { KPICards } from "./components/KPICards";
import { BusinessHoursChart } from "./components/BusinessHoursChart";
import { ExtraHoursDistribution } from "./components/ExtraHoursDistribution";
import { TrendChart } from "./components/TrendChart";
import { TopWorkersChart } from "./components/TopWorkersChart";
import { HeatmapChart } from "./components/HeatmapChart";

export default function App() {
  return (
    <div className="min-h-screen bg-slate-50 p-6">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-slate-800 mb-2">Dashboard de Horas Extra</h1>
          <p className="text-slate-600">Monitoreo y análisis de horas extraordinarias por negocio y trabajador</p>
        </div>

        {/* KPIs */}
        <KPICards />

        {/* Main Charts Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
          <BusinessHoursChart />
          <ExtraHoursDistribution />
        </div>

        {/* Trend Chart - Full Width */}
        <div className="mb-6">
          <TrendChart />
        </div>

        {/* Bottom Charts Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <TopWorkersChart />
          <HeatmapChart />
        </div>
      </div>
    </div>
  );
}