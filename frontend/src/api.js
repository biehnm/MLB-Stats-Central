async function getCollection(resource, signal) {
  const response = await fetch(`/api/${resource}`, { signal });
  if (!response.ok) {
    throw new Error(`Failed to retrieve ${resource}.`);
  }
  return response.json();
}

export const getTeams = signal => getCollection('teams', signal);

async function getCollectionWithTeams(resource, signal) {
  const [rows, teams] = await Promise.all([
    getCollection(resource, signal),
    getTeams(signal),
  ]);

  return { rows, teams };
}

export const getPlayersWithTeams = signal => getCollectionWithTeams('players', signal);
export const getGamesWithTeams = signal => getCollectionWithTeams('games', signal);

export async function getPlayerStats(id, signal) {
  const response = await fetch(
      `/api/players/${id}/stats`, { signal }
  );

  if (!response.ok) {
    throw new Error('Failed to retrieve player statistics.');
  }

  return response.json();
}

async function authRequest(endpoint, method = 'GET', body) {
  const response = await fetch(`/api/auth/${endpoint}`, {
    method,
    credentials: 'same-origin',
    headers: {
      'Content-Type': 'application/json'
    },
    body: body ? JSON.stringify(body) : undefined
  });

  if (endpoint === 'me' && response.status === 401) {
    return null;
  }

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.error || 'Authentication request failed.');
  }

  return data;
}

export function registerUser(username, email, password) {
  return authRequest('register', 'POST', {
    username,
    email,
    password
  });
}

export function loginUser(username, password) {
  return authRequest('login', 'POST', {
    username,
    password
  });
}

export function logoutUser() {
  return authRequest('logout', 'POST');
}

export function getCurrentUser() {
  return authRequest('me');
}
