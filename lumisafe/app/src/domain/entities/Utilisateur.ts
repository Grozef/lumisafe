// Entité Utilisateur — identité et rôle (CDC 1.4, sécurité app du plan).

export type Role = 'agent_securite' | 'exploitant' | 'admin'

export interface Utilisateur {
  readonly id: string
  readonly nom: string
  readonly role: Role
}

export interface Identifiants {
  readonly login: string
  readonly motDePasse: string
}

export interface Session {
  readonly utilisateur: Utilisateur
  readonly accessToken: string
  readonly refreshToken: string
}
