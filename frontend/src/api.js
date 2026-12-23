const configuredBaseUrl = import.meta.env.VITE_API_URL;
const baseUrl = (configuredBaseUrl === undefined
  ? (import.meta.env.PROD ? '' : 'http://localhost:5000')
  : configuredBaseUrl).replace(/\/$/, '');
const endpoint = `${baseUrl}/api/tasks`;

async function request(path = '', options = {}) {
  let response;
  try {
    response = await fetch(`${endpoint}${path}`, {
      ...options,
      headers: { 'Content-Type': 'application/json', ...options.headers },
    });
  } catch {
    throw new Error('Could not connect to the server. Check that the backend is running and try again.');
  }
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.message || 'Something went wrong. Please try again.');
  return data;
}

export const tasksApi = {
  list: () => request(),
  create: (task) => request('', { method: 'POST', body: JSON.stringify(task) }),
  update: (id, task) => request(`/${id}`, { method: 'PUT', body: JSON.stringify(task) }),
  remove: (id) => request(`/${id}`, { method: 'DELETE' }),
};
