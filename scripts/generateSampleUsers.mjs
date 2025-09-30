import fs from 'fs';
import path from 'path';
import csvParse from 'csv-parse/lib/sync';
import { computeDetailForWorkers } from '../FRONTEND/src/VistaGeneral/utils/impactoAtraso.js';

const csvPath = path.resolve(process.cwd(), 'impacto_entradas_salidas_reales.csv');
const outDir = path.resolve(process.cwd(), 'exports');
if (!fs.existsSync(outDir)) fs.mkdirSync(outDir, { recursive: true });
const outPath = path.join(outDir, 'materias_primas_impacto_sample5.csv');

const text = fs.readFileSync(csvPath, 'utf8');
const rows = csvParse(text, { columns: true, skip_empty_lines: true });
if (!rows.length) {
  process.exit(1);
}

// Take up to 5 distinct pseudo-users by cloning existing rows
const base = rows.slice(0, 10); // take some rows to clone
const sampleUsers = [];
for (let i = 0; i < 5; i++) {
  const suffix = ` S${i+1}`;
  for (const r of base) {
    const clone = { ...r };
    clone.workerId = `${r.workerId || 'u'}_${i+1}`;
    clone.nombre = `${r.nombre || 'Usuario'}${suffix}`;
    sampleUsers.push(clone);
  }
}

// Compute detail
const detail = computeDetailForWorkers(sampleUsers);

// Write CSV with selected columns
const header = ['workerId','workerName','fecha','dia','minIn','minInRaw','maxOut','maxOutRaw','turno','atrasoMin','beforeRefMin','afterRefMin','atrasoMinV','beforeRefMinV','afterRefMinV'];
const lines = [header.join(',')];
for (const r of detail) {
  const vals = header.map(h => {
    const key = (h === 'workerName') ? 'workerName' : h;
    const v = r[key] ?? '';
    const s = String(v).replace(/"/g, '""');
    return `"${s}"`;
  });
  lines.push(vals.join(','));
}
fs.writeFileSync(outPath, lines.join('\n'), 'utf8');
