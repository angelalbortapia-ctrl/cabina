import { createContext, useContext, type Dispatch, type SetStateAction } from 'react';
import type { TelemetryStore } from './telemetry';
import type { ViewportControlStore } from './viewport-controls';

export interface FlightContextValue {
  readonly telemetry: TelemetryStore;
  readonly viewportControls: ViewportControlStore;
  readonly chrome: {
    cleanCaptureMode: boolean;
    hudVisible: boolean;
    controlsOpen: boolean;
    isFullscreen: boolean;
    setHudVisible: Dispatch<SetStateAction<boolean>>;
    setControlsOpen: Dispatch<SetStateAction<boolean>>;
    toggleFullscreen: () => void;
  };
}

export const FlightContext = createContext<FlightContextValue | null>(null);

export function useFlightContext(): FlightContextValue {
  const ctx = useContext(FlightContext);
  if (!ctx) {
    throw new Error('useFlightContext() must be called inside the flight runtime.');
  }
  return ctx;
}
