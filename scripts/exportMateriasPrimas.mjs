import fs from 'fs';
import path from 'path';
import csvParse from 'csv-parse/lib/sync';
import { computeDetailForWorkers } from '../FRONTEND/src/VistaGeneral/utils/impactoAtraso.js';

const csvPath = path.resolve(process.cwd(), 'impacto_entradas_salidas_reales.csv');
const outDir = path.resolve(process.cwd(), 'exports');
if (!fs.existsSync(outDir)) fs.mkdirSync(outDir, { recursive: true });
const outPath = path.join(outDir, 'materias_primas_impacto.csv');

const text = fs.readFileSync(csvPath, 'utf8');
const rows = csvParse(text, { columns: true, skip_empty_lines: true });

// Try candidate columns for area/department
const areaKeys = ['AREA','area','DEPARTAMENTO','departamento','SECTOR','sector','UNIDAD','unidad'];
const areaFor = (r) => {
  for (const k of areaKeys) if (r[k] && typeof r[k] === 'string' && /materias\s*primas/i.test(r[k])) return true;
  return false;
};

// Filter rows for Materias primas
const mpRows = rows.filter(areaFor);
if (mpRows.length === 0) {
  process.exit(0);
}

// Compute detail
const detail = computeDetailForWorkers(mpRows);
// Keep first 5 distinct workers
const seen = new Set();
const first5 = [];
for (const d of detail) {
  if (!seen.has(d.workerId)) {
    seen.add(d.workerId);
    first5.push(d.workerId);
  }
  if (first5.length >= 5) break;
}
const filteredDetail = detail.filter(d => first5.includes(d.workerId));

// Build CSV rows
const header = ['workerName','workerId','fecha','minIn','minOut','atrasoMin','beforeRefMin','afterRefMin','atrasoMinV','beforeRefMinV','afterRefMinV','turno'];
const lines = [header.join(',')];
for (const r of filteredDetail) {
  const vals = header.map(h => JSON.stringify(r[h] ?? ''));
  lines.push(vals.join(','));
}
fs.writeFileSync(outPath, lines.join('\n'), 'utf8');
