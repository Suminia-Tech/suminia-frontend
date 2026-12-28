/* El contrato con el backend: POST /public/ecosystem-interest. */
export type InitiativeId = 'circular' | 'education' | 'tech' | 'insights';

export interface EcosystemInterestRequest {
  initiative: InitiativeId;
  email: string;
  /** Autorizacion de tratamiento de datos: el backend rechaza la peticion sin ella. */
  consent: true;
}
