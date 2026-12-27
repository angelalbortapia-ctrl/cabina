// Cabina solo usa su avión: aquí quedan las medidas que piden el cielo, la sombra y la lluvia.
import type { CameraMode } from '@/contracts';
export type AircraftId = 'sr22t';
export type RiderId = string;
export type AircraftCommand = string;
export type FlightSystems = string;
export const DEFAULT_AIRCRAFT: AircraftId = 'sr22t';
const avion = {
  camera: { formationSpanM: 11.0, cockpit: { pitchDeg: -4.5, fov: 60, shadowHalfExtentM: 2.6, eyeOffsetM: [0, 0, 0] as const } },
  effects: { shadowHalfExtentM: 7, wingLights: null as { rightM: number; upM: number; aftM: number } | null },
};
export type AircraftDefinition = typeof avion;
export const FLEET: Record<AircraftId, AircraftDefinition> = { sr22t: avion };
export const flightDefaults = (id: AircraftId) => ({ aircraft: id, targetAltitudeMeters: 2900, autopilot: false });
export function cockpitView(id: AircraftId | null, mode: CameraMode) {
  return id !== null && mode === 'cockpit' ? FLEET[id].camera.cockpit : null;
}
