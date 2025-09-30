import { useState, useCallback } from 'react';

const normalizeText = (text) => {
  if (!text) return '';
  return text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
};

const useNombreSuggestions = (allWorkers) => {
  const [suggestions, setSuggestions] = useState([]);

  const findSuggestions = useCallback((searchTerm) => {
    if (!searchTerm || !allWorkers) {
      setSuggestions([]);
      return;
    }

    const normalizedSearch = normalizeText(searchTerm);

    const filtered = allWorkers.filter(worker => {
      const normalizedName = normalizeText(worker.nombre || '');
      const rut = (worker.rut || '').replace(/\D/g, '');
      const searchRut = searchTerm.replace(/\D/g, '');

      if (searchRut && rut.includes(searchRut)) {
        return true;
      }

      if (normalizedName.includes(normalizedSearch)) {
        return true;
      }

      const nameParts = normalizedName.split(' ').filter(part => part.length > 0);
      const searchParts = normalizedSearch.split(' ').filter(part => part.length > 0);

      const allPartsMatch = searchParts.every(searchPart =>
        nameParts.some(namePart =>
          namePart.startsWith(searchPart) || namePart.includes(searchPart)
        )
      );

      if (allPartsMatch) {
        return true;
      }

      if (searchParts.length >= 2) {
        const firstSearchPart = searchParts[0];
        const lastSearchPart = searchParts[searchParts.length - 1];

        const hasFirstPart = nameParts.some(part => part.startsWith(firstSearchPart));
        const hasLastPart = nameParts.some(part => part.startsWith(lastSearchPart));

        if (hasFirstPart && hasLastPart) {
          return true;
        }
      }

      return false;
    });

    setSuggestions(filtered);
  }, [allWorkers]);

  return { suggestions, findSuggestions };
};

export default useNombreSuggestions;
