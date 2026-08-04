// Données de démonstration pour les adaptateurs mockés (VITE_USE_MOCKS=true).
// Alignées sur le CDC : lampadaires, capteurs présence/son/vibration, incidents.

import type { Lampadaire } from '@/domain/entities/Lampadaire'
import type { MesureCapteur } from '@/domain/entities/Capteur'
import type { Incident } from '@/domain/entities/Incident'

const now = () => new Date().toISOString()

export const lampadairesFixture: Lampadaire[] = [
  { id: 'lamp-1', deviceId: 'dev-1', nom: 'Rue des Lilas #12', etat: 'eteint', derniereMaj: now() },
  { id: 'lamp-2', deviceId: 'dev-2', nom: 'Parking Nord', etat: 'allume', derniereMaj: now() },
  { id: 'lamp-3', deviceId: 'dev-3', nom: 'Allée du Parc', etat: 'eteint', derniereMaj: now() },
]

export const capteursFixture: Record<string, MesureCapteur[]> = {
  'dev-1': [
    { deviceId: 'dev-1', type: 'presence', valeur: 0, unite: 'bool', horodatage: now() },
    { deviceId: 'dev-1', type: 'distance', valeur: 420, unite: 'cm', horodatage: now() },
    { deviceId: 'dev-1', type: 'son', valeur: 38, unite: 'dB', horodatage: now() },
    { deviceId: 'dev-1', type: 'vibration', valeur: 0, unite: 'bool', horodatage: now() },
  ],
  'dev-2': [
    { deviceId: 'dev-2', type: 'presence', valeur: 1, unite: 'bool', horodatage: now() },
    { deviceId: 'dev-2', type: 'distance', valeur: 85, unite: 'cm', horodatage: now() },
    { deviceId: 'dev-2', type: 'son', valeur: 44, unite: 'dB', horodatage: now() },
    { deviceId: 'dev-2', type: 'vibration', valeur: 0, unite: 'bool', horodatage: now() },
  ],
}

export const incidentsFixture: Incident[] = [
  {
    id: 'inc-1',
    deviceId: 'dev-2',
    type: 'son_anormal',
    severite: 'critique',
    message: 'Seuil de décibels dépassé (bruit de casse)',
    horodatage: now(),
    acquitte: false,
    mediaHash: 'sha256:8f3a...c1',
  },
  {
    id: 'inc-2',
    deviceId: 'dev-1',
    type: 'vibration',
    severite: 'avertissement',
    message: 'Vibration détectée sur le mât',
    horodatage: new Date(Date.now() - 3600_000).toISOString(),
    acquitte: true,
  },
]
