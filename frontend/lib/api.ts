import axios, {
  AxiosError,
  InternalAxiosRequestConfig,
} from 'axios';

const API_URL =
  process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:5000/api';

export interface ApiError {
  status?: number;
  message: string;
}

const api = axios.create({
  baseURL: API_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

api.interceptors.request.use(
  (config: InternalAxiosRequestConfig) => {
    if (typeof window !== 'undefined') {
      const token = localStorage.getItem('auth_token');
      if (token) {
        config.headers.Authorization = `Bearer ${token}`;
      }
    }
    return config;
  }
);


api.interceptors.response.use(
  (response) => response,
  (error: AxiosError<any>) => {
    const apiError: ApiError = {
      status: error.response?.status,
      message:
        error.response?.data?.message ||
        error.message ||
        'Server error',
    };

    if (apiError.status === 401 && typeof window !== 'undefined') {
      localStorage.removeItem('auth_token');
    }

    return Promise.reject(apiError);
  }
);

export default api;
