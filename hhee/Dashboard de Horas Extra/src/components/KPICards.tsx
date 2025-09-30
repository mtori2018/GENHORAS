import { Card, CardContent, CardHeader, CardTitle } from "./ui/card";
import { Clock, TrendingUp, Users, BarChart3 } from "lucide-react";

interface KPIData {
  totalExtraHours: number;
  percentageOverTotal: number;
  workersOverThreshold: number;
  averagePerWorker: number;
}

const mockData: KPIData = {
  totalExtraHours: 2847,
  percentageOverTotal: 23.5,
  workersOverThreshold: 42,
  averagePerWorker: 8.3
};

export function KPICards() {
  const kpis = [
    {
      title: "Total Horas Extra",
      value: mockData.totalExtraHours.toLocaleString(),
      icon: Clock,
      suffix: "hrs",
      color: "text-orange-600"
    },
    {
      title: "% sobre Total Horas",
      value: mockData.percentageOverTotal,
      icon: TrendingUp,
      suffix: "%",
      color: "text-red-500"
    },
    {
      title: "Trabajadores > 10hrs",
      value: mockData.workersOverThreshold,
      icon: Users,
      suffix: "personas",
      color: "text-orange-500"
    },
    {
      title: "Promedio por Trabajador",
      value: mockData.averagePerWorker,
      icon: BarChart3,
      suffix: "hrs",
      color: "text-slate-600"
    }
  ];

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
      {kpis.map((kpi, index) => (
        <Card key={index} className="bg-white border border-slate-200">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm text-slate-600">{kpi.title}</CardTitle>
            <kpi.icon className="h-4 w-4 text-slate-400" />
          </CardHeader>
          <CardContent>
            <div className="flex items-baseline gap-1">
              <div className={`text-2xl ${kpi.color}`}>
                {kpi.value}
              </div>
              <span className="text-sm text-slate-500">{kpi.suffix}</span>
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}