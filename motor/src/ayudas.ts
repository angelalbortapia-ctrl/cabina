import type { Anillo, Marco } from './suelo';
export function midCaja(v: any, a: Anillo, m: Marco) { v.set(a.caja.value.x - m.o.value.x, m.o.value.y - a.caja.value.y, a.caja.value.z, 1); }
export const cl = (x: number, a: number, b: number) => Math.min(b, Math.max(a, x));
