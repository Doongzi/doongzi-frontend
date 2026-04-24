import axios, { AxiosHeaders, type AxiosInstance, type InternalAxiosRequestConfig } from 'axios';
import { env } from '../config/env';

type AccessTokenResolver = () => string | null | undefined;
type TokenRefreshHandler = () => Promise<string | null>;
type RetryableConfig = InternalAxiosRequestConfig & { _retried?: boolean };

let accessTokenResolver: AccessTokenResolver | null = null;
let tokenRefreshHandler: TokenRefreshHandler | null = null;
let refreshPromise: Promise<string | null> | null = null;

export const setAccessTokenResolver = (resolver: AccessTokenResolver | null) => {
  accessTokenResolver = resolver;
};

export const setTokenRefreshHandler = (handler: TokenRefreshHandler | null) => {
  tokenRefreshHandler = handler;
};

const formatUrl = (config: InternalAxiosRequestConfig) => {
  const base = config.baseURL || '';
  const url = config.url || '';

  return `${base}${url}`;
};

const attachAuthorizationHeader = (config: InternalAxiosRequestConfig) => {
  const token = accessTokenResolver?.();

  if (!token) {
    return config;
  }

  const headers = AxiosHeaders.from(config.headers);
  headers.set('Authorization', `Bearer ${token}`);
  config.headers = headers;

  return config;
};

const applySharedInterceptors = (client: AxiosInstance, label: string) => {
  client.interceptors.request.use(
    (config) => {
      attachAuthorizationHeader(config);

      if (env.debug) {
        console.log(`[${label}] request`, config.method?.toUpperCase(), formatUrl(config));
      }

      return config;
    },
    (error) => {
      if (env.debug) {
        console.error(`[${label}] request error`, error);
      }

      return Promise.reject(error);
    }
  );

  client.interceptors.response.use(
    (response) => {
      if (env.debug) {
        console.log(`[${label}] response`, response.status, response.config.url);
      }

      return response;
    },
    async (error) => {
      if (env.debug) {
        console.error(
          `[${label}] response error`,
          error.response?.status,
          error.message,
          error.response?.data
        );
      }

      const config = error.config as RetryableConfig | undefined;

      if (error.response?.status === 401 && config && !config._retried && tokenRefreshHandler) {
        config._retried = true;

        if (!refreshPromise) {
          refreshPromise = tokenRefreshHandler().finally(() => { refreshPromise = null; });
        }
        const newToken = await refreshPromise;

        if (newToken) {
          const headers = AxiosHeaders.from(config.headers);
          headers.set('Authorization', `Bearer ${newToken}`);
          config.headers = headers;
          return client(config);
        }
      }

      return Promise.reject(error);
    }
  );
};

const createClient = (baseURL: string | undefined, label: string) => {
  const client = axios.create({
    baseURL,
    timeout: env.apiTimeout,
    headers: {
      'Content-Type': 'application/json',
    },
  });

  applySharedInterceptors(client, label);

  return client;
};

export const apiClient = createClient(env.apiBaseUrl, 'api');
