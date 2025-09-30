import React, { useMemo } from 'react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import { FiTrendingUp } from 'react-icons/fi';

const RankingAtrasosDinamico = ({ rawData, filters, isLoading, onWorkerClick }) => {
  const { data, level } = useMemo(() => {
    if (!rawData || rawData.length === 0) {
      return { data: [], level: 'Negocio' };
    }

    let currentLevel;
    let dataKey;
    let nameKey;

    // Corregido: La lógica ahora prioriza el filtro más específico.
    // Un valor de filtro vacío (p. ej., '') se trata como "todos", no como un filtro.
    if (filters.codCentroCosto && filters.codCentroCosto !== '') {
      currentLevel = 'Trabajador';
      dataKey = 'rut';
      nameKey = 'nombre';
    } else if (filters.unidadProd && filters.unidadProd !== '') {
      currentLevel = 'Centro de Costo';
      dataKey = 'centro_costo';
      nameKey = 'centro_costo';
    } else if (filters.negocio && filters.negocio !== '') {
      currentLevel = 'Unidad Productiva';
      dataKey = 'unidadProd';
      nameKey = 'unidadProd';
    } else {
      currentLevel = 'Negocio';
      dataKey = 'negocio';
      nameKey = 'negocio';
    }

    const stats = rawData.reduce((acc, item) => {
      if (item.minutos_tarde_entrada > 0) {
        const key = item[dataKey] || 'Desconocido';
        if (!acc[key]) {
          acc[key] = { name: item[nameKey] || key, atrasos: 0, rut: item.rut };
        }
        acc[key].atrasos += 1;
      }
      return acc;
    }, {});

    const sortedData = Object.values(stats)
      .sort((a, b) => b.atrasos - a.atrasos)
      .slice(0, 10)
      .reverse();

    return { data: sortedData, level: currentLevel };
  }, [rawData, filters]);

  if (isLoading) {
    return (
      <div className="card-rosen p-6 h-96 flex items-center justify-center">
        <p className="text-gray-500">Cargando ranking dinámico de atrasos...</p>
      </div>
    );
  }

  if (data.length === 0) {
    return (
      <div className="card-rosen p-6 h-96 flex items-center justify-center">
        <p className="text-gray-500">No hay datos de atrasos para el nivel seleccionado.</p>
      </div>
    );
  }

  return (
    <>
      <div className="h-80">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart
            layout="vertical"
            data={data}
            margin={{ top: 5, right: 30, left: 20, bottom: 5 }}
          >
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis type="number" />
            <YAxis 
              type="category" 
              dataKey="name" 
              width={150}
              tick={{ fontSize: 12 }}
            />
            <Tooltip 
              cursor={{ fill: 'rgba(240, 240, 240, 0.6)' }}
              formatter={(value) => [value, 'Nº de Atrasos']}
            />
            <Legend />
            <Bar dataKey="atrasos" name="Nº de Atrasos" fill="#8884d8" barSize={20} onClick={(data) => onWorkerClick({ nombre: data.name, rut: data.rut })} />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </>
  );
};

export default RankingAtrasosDinamico;
