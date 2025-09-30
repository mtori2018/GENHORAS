import React, { createContext, useContext, useState } from 'react';

// 1. Creamos el contexto
const ConfigContext = createContext();

// 2. Proveedor del contexto
export const ConfigProvider = ({ children }) => {
  const [configTardios, setConfigTardios] = useState({
    tipo: 'umbral_mensual',      // o 'porcentaje'
    umbral_tardios_mes: 4,       // veces tarde para ser considerado tardío
    porcentaje_minimo: 20        // % mínimo para lógica de porcentaje
  });

  // Definir la URL base de la API. Usar una variable de entorno si está disponible, de lo contrario, un valor predeterminado.
  const apiBaseUrl = import.meta.env.VITE_API_BASE_URL || 'http://localhost:3001';

  return (
    <ConfigContext.Provider value={{ configTardios, setConfigTardios, apiBaseUrl }}>
      {children}
    </ConfigContext.Provider>
  );
};

// 3. Hook para usar el contexto
export const useConfig = () => {
  return useContext(ConfigContext);
};
