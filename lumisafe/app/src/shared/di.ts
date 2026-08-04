// Conteneur d'injection de dépendances : unique endroit qui connaît les adaptateurs concrets.
// Le domaine et les stores ne dépendent que des ports ; ici on choisit mock vs HTTP.

import { appConfig } from './config'

import type { LampadaireRepository } from '@/domain/ports/LampadaireRepository'
import type { CapteurRepository } from '@/domain/ports/CapteurRepository'
import type { IncidentRepository } from '@/domain/ports/IncidentRepository'
import type { AuthRepository } from '@/domain/ports/AuthRepository'
import type { RealtimeGateway } from '@/domain/ports/RealtimeGateway'
import type { ConnectivityResolver } from '@/domain/ports/ConnectivityResolver'
import type { SecureStore } from '@/domain/ports/SecureStore'

import { CapacitorSecureStore } from '@/infrastructure/capacitor/CapacitorSecureStore'
import { CapacitorConnectivityResolver } from '@/infrastructure/connectivity/CapacitorConnectivityResolver'
import { StaticConnectivityResolver } from '@/infrastructure/connectivity/StaticConnectivityResolver'
import { HttpClient } from '@/infrastructure/http/HttpClient'
import { HttpLampadaireRepository } from '@/infrastructure/http/HttpLampadaireRepository'
import { HttpCapteurRepository } from '@/infrastructure/http/HttpCapteurRepository'
import { HttpIncidentRepository } from '@/infrastructure/http/HttpIncidentRepository'
import { ApiKeyAuthRepository } from '@/infrastructure/http/ApiKeyAuthRepository'
import { NullRealtimeGateway } from '@/infrastructure/realtime/NullRealtimeGateway'
import { MockLampadaireRepository } from '@/infrastructure/mocks/MockLampadaireRepository'
import { MockCapteurRepository } from '@/infrastructure/mocks/MockCapteurRepository'
import { MockIncidentRepository } from '@/infrastructure/mocks/MockIncidentRepository'
import { MockAuthRepository } from '@/infrastructure/mocks/MockAuthRepository'
import { MockRealtimeGateway } from '@/infrastructure/mocks/MockRealtimeGateway'

import { SuperviserLampadaires } from '@/domain/usecases/SuperviserLampadaires'
import { ConsulterCapteurs } from '@/domain/usecases/ConsulterCapteurs'
import { ConsulterIncidents } from '@/domain/usecases/ConsulterIncidents'
import { AcquitterIncident } from '@/domain/usecases/AcquitterIncident'
import { DeclencherTest } from '@/domain/usecases/DeclencherTest'
import { Authentifier } from '@/domain/usecases/Authentifier'

interface Container {
  connectivity: ConnectivityResolver
  secureStore: SecureStore
  realtime: RealtimeGateway
  usecases: {
    superviserLampadaires: SuperviserLampadaires
    consulterCapteurs: ConsulterCapteurs
    consulterIncidents: ConsulterIncidents
    acquitterIncident: AcquitterIncident
    declencherTest: DeclencherTest
    authentifier: Authentifier
  }
}

function build(): Container {
  const secureStore: SecureStore = new CapacitorSecureStore()

  let lampRepo: LampadaireRepository
  let capteurRepo: CapteurRepository
  let incidentRepo: IncidentRepository
  let authRepo: AuthRepository
  let connectivity: ConnectivityResolver
  let realtime: RealtimeGateway

  if (appConfig.useMocks) {
    connectivity = new StaticConnectivityResolver()
    lampRepo = new MockLampadaireRepository()
    capteurRepo = new MockCapteurRepository()
    incidentRepo = new MockIncidentRepository()
    authRepo = new MockAuthRepository(secureStore)
    realtime = new MockRealtimeGateway()
  } else {
    connectivity = new CapacitorConnectivityResolver()
    const http = new HttpClient(connectivity, secureStore)
    lampRepo = new HttpLampadaireRepository(http)
    capteurRepo = new HttpCapteurRepository()
    incidentRepo = new HttpIncidentRepository(http)
    authRepo = new ApiKeyAuthRepository(http, secureStore)
    // L'API Python n'a aucun canal temps réel : on n'émet rien plutôt que d'injecter
    // les faux incidents du mock (plan Partie 3 pour un vrai WebSocket/SSE).
    realtime = new NullRealtimeGateway()
  }

  return {
    connectivity,
    secureStore,
    realtime,
    usecases: {
      superviserLampadaires: new SuperviserLampadaires(lampRepo),
      consulterCapteurs: new ConsulterCapteurs(capteurRepo),
      consulterIncidents: new ConsulterIncidents(incidentRepo),
      acquitterIncident: new AcquitterIncident(incidentRepo),
      declencherTest: new DeclencherTest(lampRepo),
      authentifier: new Authentifier(authRepo),
    },
  }
}

export const container: Container = build()
