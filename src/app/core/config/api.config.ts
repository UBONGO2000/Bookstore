interface BookstoreRuntimeConfig {
  apiBaseUrl?: string;
}

const runtimeConfig = (
  globalThis as typeof globalThis & { __BOOKSTORE_CONFIG__?: BookstoreRuntimeConfig }
).__BOOKSTORE_CONFIG__;

const configuredBaseUrl = runtimeConfig?.apiBaseUrl?.trim();

export const API_BASE_URL = (configuredBaseUrl || '/api').replace(/\/+$/, '') || '/api';
