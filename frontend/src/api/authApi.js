const API_URL = 'https://loscampeonesmk.com.ar/api/api/auth';

export const login = async (username, password) => {
  const res = await fetch(`${API_URL}/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username, password }),
  });

  if (!res.ok) throw await res.json();
  return res.json();
};
