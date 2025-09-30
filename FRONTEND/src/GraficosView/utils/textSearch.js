// src/GraficosView/utils/textSearch.js

// Quita acentos, minúsculas, colapsa espacios
export function normalizeText(str = '') {
  return String(str)
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '') // elimina diacríticos
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim();
}

// Escapa HTML para uso con dangerouslySetInnerHTML
function escapeHtml(s = '') {
  return String(s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

// Construye clase de caracteres que empata acentos (a ~ á à ä â ã, etc.)
function accentClass(ch) {
  const map = {
    a: 'aáàäâãå',
    e: 'eéèëê',
    i: 'iíìïî',
    o: 'oóòöôõ',
    u: 'uúùüû',
    n: 'nñ',
    c: 'cç',
    y: 'yýÿ',
  };
  const base = ch.toLowerCase();
  const set = map[base];
  if (set) return `[${set}${set.toUpperCase()}]`;
  // escape regex specials
  return ch.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/**
 * Devuelve un string HTML con <mark> alrededor de coincidencias (case-insensitive y acento-insensible).
 * Uso recomendado: <span dangerouslySetInnerHTML={{ __html: highlightMatch(nombre, query) }} />
 */
export function highlightMatch(text = '', query = '') {
  if (!query || !query.trim()) return escapeHtml(text);

  const pattern = query
    .trim()
    .split(/\s+/)
    .map(token => token.split('').map(accentClass).join(''))
    .join('|');

  const re = new RegExp(`(${pattern})`, 'gi');
  // OJO: aplicamos al texto ESCAPADO para no inyectar HTML
  return escapeHtml(text).replace(re, '<mark>$1</mark>');
}
