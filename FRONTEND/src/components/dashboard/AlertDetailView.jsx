// src/components/dashboard/AlertDetailView.jsx

import React from 'react';
import { FiX, FiUser, FiHome, FiBriefcase, FiAlertTriangle } from 'react-icons/fi';

// Este es el componente que muestra la tarjeta de un solo empleado
const EmployeeDetailCard = ({ employee }) => (
    <div className="bg-white border border-gray-200 rounded-lg p-4 flex flex-col gap-3">
        <div className="flex items-center gap-3">
            <FiUser className="text-blue-500" size={20} />
            <h3 className="text-lg font-bold text-gray-800">{employee.NOMBRE_COMPLETO}</h3>
        </div>
        <div className="text-sm text-gray-600 space-y-2 pl-8">
            <p><FiHome className="inline mr-2" /> <strong>Planta:</strong> {employee.planta || 'No disponible'}</p>
            <p><FiBriefcase className="inline mr-2" /> <strong>Departamento:</strong> {employee.departamento || 'No disponible'}</p>
            <p className={employee.esReincidente ? 'text-red-600 font-bold' : 'text-green-600'}>
                <FiAlertTriangle className="inline mr-2" /> 
                <strong>Reincidencia:</strong> {employee.esReincidente ? `Sí (${employee.conteoAnomalias} incidentes)` : 'No'}
            </p>
        </div>
    </div>
);


// Este es el componente principal de la vista modal
const AlertDetailView = ({ data, isLoading, onClose }) => {
    // Si no hay datos, no se muestra nada
    if (!data) return null;

    return (
        // Fondo oscuro semitransparente
        <div className="fixed inset-0 bg-black bg-opacity-60 flex items-center justify-center z-50 p-4">
            {/* Contenedor principal de la modal */}
            <div className="bg-gray-100 rounded-xl shadow-2xl w-full max-w-2xl max-h-[90vh] flex flex-col">
                {/* Encabezado de la modal */}
                <header className="flex justify-between items-center p-4 border-b border-gray-300">
                    <h2 className="text-xl font-bold text-gray-800">Detalle de Anomalía</h2>
                    <button 
                        onClick={onClose} 
                        className="p-2 rounded-full hover:bg-gray-200 transition-colors"
                    >
                        <FiX size={24} />
                    </button>
                </header>

                {/* Contenido de la modal */}
                <div className="p-6 overflow-y-auto">
                    {isLoading ? (
                        <p className="text-center">Cargando detalles...</p>
                    ) : (
                        <div className="space-y-4">
                            {data.map(employee => (
                                <EmployeeDetailCard key={employee.RUT_COMPLETO_TRABAJADOR} employee={employee} />
                            ))}
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};

export default AlertDetailView;