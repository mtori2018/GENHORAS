const express = require('express');
const router = express.Router();
const centrosDeCostoData = require('../utils/centrosDeCosto');

router.get('/behavior-analysis', async (req, res) => {
    const { fechaInicio, fechaFin, negocio, unidadProd, tipoCeco, codCentroCosto, categoria } = req.query;

    if (!fechaInicio || !fechaFin || !categoria) {
        return res.status(400).json({
            error: 'Los parámetros "fechaInicio", "fechaFin" y "categoria" son requeridos.'
        });
    }

    try {
        const backendHost = process.env.BACKEND_HOST || 'localhost';
        const backendPort = process.env.PORT || 3005;
        const puntualidadUrl = `http://${backendHost}:${backendPort}/api/analisis-puntualidad?fechaInicio=${fechaInicio}&fechaFin=${fechaFin}`;

        const response = await fetch(puntualidadUrl);
        if (!response.ok) {
            throw new Error(`Error al obtener datos de puntualidad: ${response.status}`);
        }

        const puntualidadData = await response.json();

        const trabajadoresPorRut = {};

        (puntualidadData.datos || []).forEach(registro => {
            if (registro.horario_progr_entrada === 'LIBRE' ||
                registro.horario_progr_entrada === 'libre' ||
                !registro.horario_progr_entrada ||
                !registro.horario_real_entrada) {
                return;
            }

            const rut = registro.rut;
            if (!trabajadoresPorRut[rut]) {
                trabajadoresPorRut[rut] = {
                    rut: registro.rut,
                    nombre: registro.nombre,
                    centro_costo: registro.cod_centro_costo,
                    desc_centro_costo: registro.centro_costo,
                    unidad_productiva: registro.unidad_prod || 'Sin Unidad Productiva',
                    negocio: registro.negocio || 'Sin Negocio',
                    tipo_ceco: registro.tipo_ceco || 'Sin Tipo',
                    total_dias: 0,
                    llegadas_tempranas: 0,
                    llegadas_tardias: 0,
                    llegadas_puntuales: 0,
                    total_minutos_tarde: 0,
                    total_minutos_temprano: 0,
                    max_minutos_tarde: 0,
                    dias_por_semana: {}
                };
            }

            const trabajador = trabajadoresPorRut[rut];
            trabajador.total_dias++;

            if (registro.llego_temprano_entrada) {
                trabajador.llegadas_tempranas++;
                trabajador.total_minutos_temprano += registro.minutos_temprano_entrada || 0;
            } else if (registro.minutos_tarde_entrada > 0) {
                trabajador.llegadas_tardias++;
                trabajador.total_minutos_tarde += registro.minutos_tarde_entrada;
                trabajador.max_minutos_tarde = Math.max(trabajador.max_minutos_tarde, registro.minutos_tarde_entrada);

                const dia = registro.dia_semana;
                trabajador.dias_por_semana[dia] = (trabajador.dias_por_semana[dia] || 0) + 1;
            } else {
                trabajador.llegadas_puntuales++;
            }
        });

        const trabajadoresProcesados = Object.values(trabajadoresPorRut).map(trabajador => {
            let comportamiento_predominante = 'puntual';
            if (trabajador.llegadas_tempranas >= trabajador.llegadas_tardias &&
                trabajador.llegadas_tempranas >= trabajador.llegadas_puntuales) {
                comportamiento_predominante = 'temprano';
            } else if (trabajador.llegadas_tardias >= trabajador.llegadas_tempranas &&
                       trabajador.llegadas_tardias >= trabajador.llegadas_puntuales) {
                comportamiento_predominante = 'tarde';
            }

            const promedio_minutos_tarde = trabajador.llegadas_tardias > 0 ?
                (trabajador.total_minutos_tarde / trabajador.llegadas_tardias).toFixed(1) : '0.0';

            const promedio_minutos_temprano = trabajador.llegadas_tempranas > 0 ?
                (trabajador.total_minutos_temprano / trabajador.llegadas_tempranas).toFixed(1) : '0.0';

            let dia_mas_problematico = 'N/A';
            let max_problemas = 0;
            Object.entries(trabajador.dias_por_semana).forEach(([dia, count]) => {
                if (count > max_problemas) {
                    max_problemas = count;
                    dia_mas_problematico = dia;
                }
            });

            let impacto_score = 0;
            if (comportamiento_predominante === 'tarde') {
                impacto_score = (trabajador.llegadas_tardias * 10) + parseFloat(promedio_minutos_tarde);
            } else if (comportamiento_predominante === 'temprano') {
                impacto_score = (trabajador.llegadas_tempranas * 5) + (parseFloat(promedio_minutos_temprano) / 2);
            } else {
                impacto_score = trabajador.total_dias > 0 ? (trabajador.llegadas_puntuales / trabajador.total_dias) * 100 : 0;
            }

            return {
                ...trabajador,
                comportamiento_predominante,
                promedio_minutos_tarde,
                maximo_minutos_tarde: trabajador.max_minutos_tarde,
                promedio_minutos_temprano,
                porcentaje_puntualidad: trabajador.total_dias > 0 ?
                    (((trabajador.llegadas_tempranas + trabajador.llegadas_puntuales) / trabajador.total_dias) * 100).toFixed(1) : '0.0',
                dia_mas_problematico,
                impacto_score: Math.round(Math.min(100, impacto_score))
            };
        });

        const categoriaMap = {
            'tardíos': 'tarde',
            'tardios': 'tarde', // Sin tilde
            'tempranos': 'temprano',
            'puntuales': 'puntual'
        };

        const normalizedCategoria = categoria.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
        
        const trabajadoresFiltrados = trabajadoresProcesados
            .filter(worker => worker.comportamiento_predominante === categoriaMap[normalizedCategoria])
            .sort((a, b) => b.impacto_score - a.impacto_score);


        res.json({
            categoria,
            total: trabajadoresFiltrados.length,
            trabajadores: trabajadoresFiltrados,
            periodo: { fechaInicio, fechaFin },
            filtros: { negocio, unidadProd, tipoCeco, codCentroCosto }
        });

    } catch (err) {
        console.error("❌ Error en /api/behavior-analysis:", err.message);
        res.status(500).json({
            error: "Error al obtener análisis de comportamiento.",
            details: err.message,
            categoria,
            periodo: `${fechaInicio} a ${fechaFin}`
        });
    }
});

module.exports = router;
