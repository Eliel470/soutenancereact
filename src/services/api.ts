const API_URL = '/api';

async function handleResponse(response: Response, endpoint: string) {
  if (!response.ok) {
    const text = await response.text();
    let errorMessage = 'Something went wrong';
    try {
      const error = JSON.parse(text);
      errorMessage = error.message || errorMessage;
    } catch (e) {
      // Not JSON, likely HTML error page
      console.error('Non-JSON error response:', text);
      errorMessage = `Error ${response.status} (${endpoint}): ${response.statusText}`;
    }
    throw new Error(errorMessage);
  }
  return response.json();
}

export const api = {
  async get(endpoint: string) {
    const token = localStorage.getItem('token');
    const headers: Record<string, string> = {};
    if (token) headers['Authorization'] = `Bearer ${token}`;

    const response = await fetch(`${API_URL}${endpoint}`, {
      headers,
    });
    return handleResponse(response, endpoint);
  },

  async post(endpoint: string, data: any) {
    const token = localStorage.getItem('token');
    const isFormData = data instanceof FormData;
    
    const headers: Record<string, string> = {};
    if (token) headers['Authorization'] = `Bearer ${token}`;

    if (!isFormData) {
      headers['Content-Type'] = 'application/json';
    }

    const response = await fetch(`${API_URL}${endpoint}`, {
      method: 'POST',
      headers,
      body: isFormData ? data : JSON.stringify(data),
    });
    return handleResponse(response, endpoint);
  },

  async put(endpoint: string, data: any) {
    const token = localStorage.getItem('token');
    const isFormData = data instanceof FormData;

    const headers: Record<string, string> = {};
    if (token) headers['Authorization'] = `Bearer ${token}`;

    if (!isFormData) {
      headers['Content-Type'] = 'application/json';
    }

    const response = await fetch(`${API_URL}${endpoint}`, {
      method: 'PUT',
      headers,
      body: isFormData ? data : JSON.stringify(data),
    });
    return handleResponse(response, endpoint);
  },

  async delete(endpoint: string) {
    const token = localStorage.getItem('token');
    const headers: Record<string, string> = {};
    if (token) headers['Authorization'] = `Bearer ${token}`;

    const response = await fetch(`${API_URL}${endpoint}`, {
      method: 'DELETE',
      headers,
    });
    return handleResponse(response, endpoint);
  },
};
