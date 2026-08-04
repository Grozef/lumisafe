// Type Result — rend explicite le succès/échec des use cases sans exceptions.
// Le domaine ne dépend d'aucune erreur d'infrastructure : il renvoie un Result.

import type { AppError } from './errors'

export type Result<T> =
  | { readonly ok: true; readonly value: T }
  | { readonly ok: false; readonly error: AppError }

export const ok = <T>(value: T): Result<T> => ({ ok: true, value })
export const err = <T = never>(error: AppError): Result<T> => ({ ok: false, error })
