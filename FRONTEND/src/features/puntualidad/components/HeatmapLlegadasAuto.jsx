// src/features/puntualidad/components/HeatmapLlegadasAuto.jsx
import React, { useEffect, useMemo, useState } from 'react';
import HeatmapLlegadas from './HeatmapLlegadas.jsx';
import { fetchHeatmapData } from '../../../api/analysisApi.js';

const startOfISOWeek = (date) => {
  const d = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  const day = (d.getDay() + 6) % 7; // L=0..D=6
  d.setDate(d.getDate() - day);
  d.setHours(0, 0, 0, 0);
  return d;
};
const startOfISOYear = (y) => startOfISOWeek(new Date(y, 0, 4));
const endOfISOYear = (y) => {
  const next = startOfISOYear(y + 1);
  const e = new Date(next);
  e.setDate(e.getDate() - 1);
  e.setHours(23, 59, 59, 999);
  return e;
};

export default function HeatmapLlegadasAuto({
  // filtros de organización
  negocio = null,
  unidadProd = null,
  ceco = null,
  // si quieres que siga el año del datepicker, pásale la fecha aquí
  watchDate = null, // ej: filters.fechaInicio
  title = 'Mapa de calor (semanas)',
  excluirLibres = true,
}) {
  const [dataYear, setDataYear] = useState([]);
  const [totalEmpleados, setTotalEmpleados] = useState(0);
  const [loading, setLoading] = useState(false);

  // año ISO a cargar (si hay watchDate, usa su año; si no, el actual)
  const isoYear = useMemo(() => {
    const base = watchDate ? new Date(watchDate) : new Date();
    // año ISO: el año del jueves de su semana
    const d = new Date(base);
    d.setDate(d.getDate() + 3 - ((d.getDay() + 6) % 7));
    return d.getFullYear();
  }, [watchDate]);

  useEffect(() => {
    const desde = startOfISOYear(isoYear);
    const hasta = endOfISOYear(isoYear);

    const qs = new URLSearchParams({
      fechaInicio: desde.toISOString().slice(0, 10),
      fechaFin: hasta.toISOString().slice(0, 10),
      negocio: negocio ?? '',
      unidadProd: unidadProd ?? '',
      codCentroCosto: ceco ?? '',
    });

    setLoading(true);
    fetchHeatmapData({
      fechaInicio: desde.toISOString().slice(0, 10),
      fechaFin: hasta.toISOString().slice(0, 10),
      negocio: negocio,
      unidadProd: unidadProd,
      ceco: ceco,
    })
      .then((json) => {
        setDataYear(json?.datos ?? []);
        setTotalEmpleados(json?.totalEmpleados ?? 0);
      })
      .catch((err) => {
        console.error("Error fetching heatmap data:", err);
        setDataYear([]);
        setTotalEmpleados(0);
      })
      .finally(() => setLoading(false));
  }, [isoYear, negocio, unidadProd, ceco]);

  if (loading && dataYear.length === 0) {
    return <div className="text-sm text-gray-500">Cargando mapa semanal…</div>;
  }

  // Pasamos el dataset del AÑO al heatmap como rawData (sin filtros de fechas)
  return (
    <HeatmapLlegadas
      rawDataFullYear={dataYear}
      totalEmpleados={totalEmpleados}
      negocio={negocio}
      unidadProd={unidadProd}
      ceco={ceco}
      excluirLibres={excluirLibres}
      // solo para posicionar el primer bloque si quieres:
      initialFromFilters={watchDate ? { fechaInicio: watchDate } : {}}
      title={title}
    />
  );
}
