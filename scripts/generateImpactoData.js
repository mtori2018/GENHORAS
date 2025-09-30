import { computeDetailForWorkers } from '../FRONTEND/src/VistaGeneral/utils/impactoAtraso.js';
import fs from 'fs';
import path from 'path';

const toHHMM = (minutes) => {
  if (minutes === null || minutes === undefined) return '';
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
};

const generateSampleData = () => {
  const workers = [
    { id: '11111111-1', name: 'Ana Lopez' },
    { id: '22222222-2', name: 'Juan Perez' },
    { id: '33333333-3', name: 'Maria Garcia' },
    { id: '44444444-4', name: 'Pedro Rodriguez' },
    { id: '55555555-5', name: 'Laura Fernandez' },
  ];

  const baseDate = new Date('2025-08-25T00:00:00.000Z'); // Monday

  const data = [];

  workers.forEach(worker => {
    for (let i = 0; i < 5; i++) { // Monday to Friday
      const currentDate = new Date(baseDate);
      currentDate.setDate(baseDate.getDate() + i);
      const fecha = currentDate.toISOString().split('T')[0]; // YYYY-MM-DD

      let horarioEntrada = '07:30';
      let horarioSalida = '15:30';
      let realEntrada = '07:30';
      let realSalida = '15:30';

      // Introduce variations for different workers and days
      if (worker.id === '11111111-1') { // Ana Lopez: Punctual
        realEntrada = '07:30';
        realSalida = '15:30';
      } else if (worker.id === '22222222-2') { // Juan Perez: Late entry
        if (i === 0) realEntrada = '07:45'; // Monday: 15 min late
        else if (i === 1) realEntrada = '08:00'; // Tuesday: 30 min late
        else realEntrada = '07:30';
        realSalida = '15:30';
      } else if (worker.id === '33333333-3') { // Maria Garcia: Early entry, late exit
        if (i === 0) realEntrada = '07:20'; // Monday: 10 min early
        else if (i === 1) realEntrada = '07:30';
        else realEntrada = '07:30';

        if (i === 2) realSalida = '16:00'; // Wednesday: 30 min late exit
        else if (i === 3) realSalida = '16:15'; // Thursday: 45 min late exit
        else realSalida = '15:30';
      } else if (worker.id === '44444444-4') { // Pedro Rodriguez: Mixed (late entry, early exit)
        if (i === 0) realEntrada = '07:50'; // Monday: 20 min late
        else if (i === 1) realEntrada = '07:25'; // Tuesday: 5 min early
        else realEntrada = '07:30';

        if (i === 2) realSalida = '15:00'; // Wednesday: 30 min early exit (not counted as noProducido by current logic)
        else realSalida = '15:30';
      } else if (worker.id === '55555555-5') { // Laura Fernandez: Vespertino shift
        horarioEntrada = '15:30';
        horarioSalida = '23:30';
        if (i === 0) realEntrada = '15:45'; // Monday: 15 min late
        else if (i === 1) realEntrada = '15:20'; // Tuesday: 10 min early
        else realEntrada = '15:30';

        if (i === 2) realSalida = '00:00'; // Wednesday: 30 min late exit (next day)
        else realSalida = '23:30';
      }

      data.push({
        RUT_TRABAJADOR: worker.id,
        NOMBRE: worker.name,
        FECHA: fecha,
        HORARIO_PROGR_ENTRADA: horarioEntrada,
        HORARIO_REAL_ENTRADA: realEntrada,
        HORARIO_REAL_SALIDA: realSalida,
      });
    }
  });
  return data;
};

const runAnalysisAndExport = () => {
  const sampleData = generateSampleData();
  const workerIds = [...new Set(sampleData.map(d => d.RUT_TRABAJADOR))];
  const startDate = '2025-08-25';
  const endDate = '2025-08-29';

  const detailedResults = computeDetailForWorkers(sampleData, workerIds, startDate, endDate);

  let csvContent = "RUT_TRABAJADOR,NOMBRE,FECHA,DIA,HORARIO_PROGR_ENTRADA,HORARIO_REAL_ENTRADA,HORARIO_REAL_SALIDA,TURNO,IMPACTO_ATRASO_MIN,SOBRE_TIEMPO_NO_PRODUCIDO_MIN\n";

  detailedResults.forEach(row => {
    const impactoAtraso = row.turno === 'diurno' ? row.atrasoMin : row.atrasoMinV;
    const sobreTiempoNoProducido = (row.turno === 'diurno' ? row.beforeRefMin + row.afterRefMin : row.beforeRefMinV + row.afterRefMinV);

    csvContent += `${row.workerId},${row.workerName},${row.fecha},${row.dia},${row.progEntradaRaw || 'N/A'},${row.minInRaw || 'N/A'},${row.maxOutRaw || 'N/A'},${row.turno},${impactoAtraso},${sobreTiempoNoProducido}\n`;
  });

  const outputPath = path.join(process.cwd(), 'exports', 'impacto_data.csv');
  fs.writeFileSync(outputPath, csvContent);
};

runAnalysisAndExport();