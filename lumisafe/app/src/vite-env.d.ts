/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_LAN_API_URL: string
  readonly VITE_CLOUD_API_URL: string
  readonly VITE_USE_MOCKS: string
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}
