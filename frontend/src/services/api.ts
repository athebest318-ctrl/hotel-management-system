import axios from 'axios';

const API_URL = import.meta.env.VITE_API_URL
    ?? 'http://127.0.0.1:8000';

export const api = axios.create({
    baseURL: `${API_URL}/api/v1`,
    withCredentials: true,
    withXSRFToken: true,
    headers: {
        Accept: 'application/json',
    },
});

export const csrfClient = axios.create({
    baseURL: API_URL,
    withCredentials: true,
    withXSRFToken: true,
    headers: {
        Accept: 'application/json',
    },
});