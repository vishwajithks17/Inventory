import { Configuration, AdminApi, AuthApi, CustomerApi } from '../api';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8089';

const apiConfig = new Configuration({
  basePath: API_BASE_URL,
});

export const adminApi = new AdminApi(apiConfig);
export const authApi = new AuthApi(apiConfig);
export const customerApi = new CustomerApi(apiConfig);

export function setAuthToken(token: string) {
  apiConfig.accessToken = token;
}

export function clearAuthToken() {
  apiConfig.accessToken = undefined;
}

export function getApiConfig() {
  return apiConfig;
}

export function getApiBaseUrl() {
  return API_BASE_URL;
}
