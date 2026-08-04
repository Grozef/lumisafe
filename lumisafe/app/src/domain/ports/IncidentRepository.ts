import type { Incident } from '@/domain/entities/Incident'
import type { Result } from '@/shared/result'

export interface IncidentRepository {
  list(): Promise<Result<Incident[]>>
  acquitter(id: string): Promise<Result<Incident>>
}
