const API_BASE_URL = (import.meta.env.VITE_API_URL || 'http://localhost:5000').replace(
  /\/$/,
  ''
);

export class ApiError extends Error {
  constructor(message, status, data = null) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.data = data;
  }
}

async function request(path, { method = 'GET', body, token } = {}) {
  const headers = {
    'Content-Type': 'application/json',
  };

  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const response = await fetch(`${API_BASE_URL}${path}`, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new ApiError(
      data.message || `Request failed with status ${response.status}`,
      response.status,
      data
    );
  }

  return {
    data,
    cacheStatus: response.headers.get('X-Cache'),
  };
}

export async function registerCustomer(payload) {
  const { data } = await request('/api/v1/auth/register', {
    method: 'POST',
    body: payload,
  });
  return data;
}

export async function loginCustomer(payload) {
  const { data } = await request('/api/v1/auth/login', {
    method: 'POST',
    body: payload,
  });
  return data;
}

export async function fetchHubs() {
  const { data, cacheStatus } = await request('/api/v1/hubs');
  return {
    hubs: data.data || [],
    cacheStatus: cacheStatus || 'UNKNOWN',
  };
}

export async function updateHub(hubId, payload, token) {
  const { data } = await request(`/api/v1/hubs/${hubId}`, {
    method: 'PATCH',
    body: payload,
    token,
  });
  return data.data;
}

export async function bookParcel(payload, token) {
  const { data } = await request('/api/v1/parcels', {
    method: 'POST',
    body: payload,
    token,
  });
  return data.data;
}

export async function fetchMyParcels(token) {
  const { data } = await request('/api/v1/parcels/my', {
    method: 'GET',
    token,
  });
  return data.data || [];
}

export async function cancelParcel(parcelId, token) {
  const { data } = await request(`/api/v1/parcels/${parcelId}/cancel`, {
    method: 'PATCH',
    token,
  });
  return data.data;
}

export async function updateParcelStatus(parcelId, status, token) {
  const { data } = await request(`/api/v1/parcels/${parcelId}/status`, {
    method: 'PATCH',
    body: { status },
    token,
  });
  return data.data;
}
