import axios from 'axios';

const API_BASE_URL = process.env.REACT_APP_API_URL || 'http://localhost:5000/api';

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

export const getAssets = () => api.get('/assets');
export const createAsset = (data) => api.post('/assets', data);
export const getBudget = () => api.get('/budget');
export const updateBudget = (data) => api.put('/budget', data);
export const getAttacks = () => api.get('/attacks');
export const createAttack = (data) => api.post('/attacks', data);
export const progressAttack = (attackId) => api.post(`/attacks/${attackId}/progress`);
export const getIncidents = () => api.get('/incidents');
export const respondToIncident = (incidentId, actionType) => api.post(`/incidents/${incidentId}/respond`, { action_type: actionType });
export const getDashboard = () => api.get('/dashboard');
export const getRiskAnalysis = () => api.get('/risk-analysis');

// Multiplayer endpoints
export const createGameSession = (data) => api.post('/game/create', data);
export const getGameSession = (sessionCode) => api.get(`/game/${sessionCode}`);
export const joinGame = (sessionCode, data) => api.post(`/game/${sessionCode}/join`, data);
export const startGame = (sessionCode) => api.post(`/game/${sessionCode}/start`);
export const nextRound = (sessionCode) => api.post(`/game/${sessionCode}/round/next`);
export const getScores = (sessionCode) => api.get(`/game/${sessionCode}/score`);

// Role-specific endpoints
export const getViolations = (gameSessionId) => api.get(`/regulator/violations?game_session_id=${gameSessionId}`);
export const createViolation = (data) => api.post('/regulator/violations', data);
export const getPolicies = (gameSessionId) => api.get(`/insurance/policies?game_session_id=${gameSessionId}`);
export const createPolicy = (data) => api.post('/insurance/policies', data);
export const getScenarios = () => api.get('/scenarios');
export const createScenario = (data) => api.post('/scenarios', data);

export default api;
