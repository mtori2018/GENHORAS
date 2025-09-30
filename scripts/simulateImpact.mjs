import { computeImpactoAtrasoSemana, computeDetailForWorkers, computeImpactoPorTrabajador } from '../FRONTEND/src/VistaGeneral/utils/impactoAtraso.js';

// Sample rows based on user's description
const rows = [
  // Trabajador A (tú)
  { RUT: 'A', NOMBRE: 'Trabajador A', fecha: '2025-08-25', HORARIO_REAL_ENTRADA: '07:50', HORARIO_REAL_SALIDA: '15:55' }, // Lunes
  { RUT: 'A', NOMBRE: 'Trabajador A', fecha: '2025-08-26', DIA_SEMANA: 'Martes', HORARIO_REAL_ENTRADA: '07:10', HORARIO_REAL_SALIDA: '15:30' }, // Martes
  // Trabajador B (colega)
  { RUT: 'B', NOMBRE: 'Trabajador B', fecha: '2025-08-25', DIA_SEMANA: 'Lunes', HORARIO_REAL_ENTRADA: '08:20', HORARIO_REAL_SALIDA: '16:00' }, // Lunes
  { RUT: 'B', NOMBRE: 'Trabajador B', fecha: '2025-08-26', DIA_SEMANA: 'Martes', HORARIO_REAL_ENTRADA: '07:30', HORARIO_REAL_SALIDA: '15:40' }, // Martes
];

const semana = computeImpactoAtrasoSemana(rows);
const detalle = computeDetailForWorkers(rows, [], null, null);
const porTrabajador = computeImpactoPorTrabajador(rows);

