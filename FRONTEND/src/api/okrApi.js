import { API_BASE_URL } from './apiConfig';

export const fetchOkrData = async () => {
  const response = await fetch(`${API_BASE_URL}/okr`);
  if (!response.ok) {
    throw new Error('No se pudieron obtener los datos OKR');
  }
  return response.json();
};

export const updateOkrData = async (data) => {
  const response = await fetch(`${API_BASE_URL}/okr`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(data),
  });

  if (!response.ok) {
    throw new Error('No se pudieron actualizar los datos OKR');
  }
  return response.json();
};

export const deleteOkrHistory = async (timestamp) => {
  const response = await fetch(`${API_BASE_URL}/okr/history/${timestamp}`, {
    method: 'DELETE',
  });

  if (!response.ok) {
    throw new Error('No se pudo borrar la entrada del historial OKR');
  }
  return response.json();
};
