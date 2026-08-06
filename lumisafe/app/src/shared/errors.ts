// Erreurs de domaine — vocabulaire métier, indépendant de l'infrastructure.
// Les adaptateurs (HTTP, Capacitor...) traduisent leurs erreurs techniques vers ce type.

export type AppErrorCode =
  | 'network'
  | 'unauthorized'
  | 'forbidden'
  | 'not_found'
  | 'offline'
  | 'not_implemented'
  /** Requête rejetée par la validation de l'API (paramètre hors contrat). */
  | 'validation'
  | 'unknown'

export interface AppError {
  readonly code: AppErrorCode
  readonly message: string
  readonly cause?: unknown
}

export const appError = (code: AppErrorCode, message: string, cause?: unknown): AppError => ({
  code,
  message,
  ...(cause !== undefined ? { cause } : {}),
})
