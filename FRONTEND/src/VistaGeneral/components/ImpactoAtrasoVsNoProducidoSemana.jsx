import React, { useState, useEffect } from "react";
import {
  ResponsiveContainer,
  BarChart, Bar,
  XAxis, YAxis, CartesianGrid,
  Tooltip, Legend,
} from "recharts";
import { API_BASE_URL } from "../../GraficosView/utils/constants";

const fmtHM = (min) => {
  if (min === null || isNaN(min)) return "0h 0m";
  const h = Math.floor(min / 60);
  const m = Math.round(min % 60);
  return `${h}h ${String(m).padStart(2, "0")}m`;
};

const CustomTooltip = ({ active, payload, label }) => {
  if (active && payload && payload.length) {
    const impacto = payload.find(p => p.dataKey === 'impactoAtrasoMin');
    const compensadoAntes = payload.find(p => p.dataKey === 'compensadoAntesMin');
    const compensadoDespues = payload.find(p => p.dataKey === 'compensadoDespuesMin');
    
    const totalSobrepermanencia = (compensadoAntes?.value || 0) + (compensadoDespues?.value || 0);

    return (
      <div className="bg-white p-3 border border-gray-300 rounded shadow-lg">
        <p className="font-semibold text-gray-800">{label}</p>
        {impacto && <p style={{ color: impacto.fill }}>{`Impacto por atraso: ${fmtHM(impacto.value)}`}</p>}
        <hr className="my-1" />
        {compensadoAntes && <p style={{ color: compensadoAntes.fill }}>{`Sobrepermanencia (entrada): ${fmtHM(compensadoAntes.value)}`}</p>}
        {compensadoDespues && <p style={{ color: compensadoDespues.fill }}>{`Sobrepermanencia (salida): ${fmtHM(compensadoDespues.value)}`}</p>}
        {totalSobrepermanencia > 0 && <p className="font-semibold text-gray-700 mt-1">{`Total Sobrepermanencia: ${fmtHM(totalSobrepermanencia)}`}</p>}
      </div>
    );
  }
  return null;
};

export default function ImpactoAtrasoVsNoProducidoSemana({ filters }) {
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const fetchImpactoAtrasoData = async () => {
      setLoading(true);
      setError(null);
      try {
        const params = new URLSearchParams({
          fechaInicio: filters.fechaInicio,
          fechaFin: filters.fechaFin,
          ...(filters.negocio && { negocio: filters.negocio }),
          ...(filters.unidadProd && { unidadProd: filters.unidadProd }),
          ...(filters.tipoCeco && { tipoCeco: filters.tipoCeco }),
          ...(filters.codCentroCosto && { codCentroCosto: filters.codCentroCosto }),
        }).toString();
        const response = await fetch(`${API_BASE_URL}/api/impacto-atraso-semana?${params}`);
        if (!response.ok) {
          throw new Error(`Error al cargar datos: ${response.statusText}`);
        }
        const result = await response.json();
        setData(result);
      } catch (err) {
        console.error("Error fetching impacto atraso data:", err);
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };

    if (filters.fechaInicio && filters.fechaFin) {
      fetchImpactoAtrasoData();
    }
  }, [filters.fechaInicio, filters.fechaFin, filters.negocio, filters.unidadProd, filters.tipoCeco, filters.codCentroCosto]);

  if (loading) {
    return <div className="card-rosen p-6">Cargando impacto de atraso...</div>;
  }

  if (error) {
    return <div className="card-rosen p-6 text-red-500">Error: {error}</div>;
  }

  if (!data || data.length === 0) {
    return <div className="card-rosen p-6">Sin datos para el filtro seleccionado</div>;
  }

  return (
    <div className="card-rosen p-6">
      <h3 className="rosen-title-5 rosen-medium flex items-center gap-2 text-rosen-gray">
        Impacto por atraso vs tiempo de sobrepermanencia (L–V)
      </h3>
      <p className="text-xs text-rosen-gray-500 mb-4" style={{ maxWidth: '90%' }}>
        <b>Azul:</b> Total de minutos de atraso. <b>Barra Roja:</b> Sobrepermanencia (tarde). <b>Barra Naranja:</b> Sobrepermanencia (mañana).
      </p>

      <div className="h-80">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} margin={{ top: 10, right: 24, bottom: 8, left: 0 }}>
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis dataKey="dia" />
            <YAxis tickFormatter={(v) => `${Math.round(v / 60)}h`} />
            <Tooltip content={<CustomTooltip />} />
            <Legend 
              verticalAlign="bottom" 
              align="left" 
              wrapperStyle={{ paddingTop: '10px', paddingLeft: '20px' }}
              iconType="square"
            />
            <Bar dataKey="impactoAtrasoMin" name="Impacto por atraso" fill="#3b82f6" />
            <Bar dataKey="compensadoDespuesMin" name="Sobrepermanencia (salida)" fill="#ef4444" stackId="sobrepermanencia" />
            <Bar dataKey="compensadoAntesMin" name="Sobrepermanencia (entrada)" fill="#f97316" stackId="sobrepermanencia" />
         
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
