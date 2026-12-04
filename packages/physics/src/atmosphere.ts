/**
 * International Standard Atmosphere (ISA) model.
 *
 * Provides air density, pressure, temperature, and speed of sound as a
 * function of geometric altitude. Used to compute lift, drag, engine
 * performance, and true-airspeed vs. indicated-airspeed conversions.
 *
 * Reference: ISO 2533:1975 "Standard Atmosphere" (troposphere + lower
 * stratosphere), which is sufficient for commercial, helicopter, and most
 * fighter operations (up to ~20 km geometric altitude).
 */

export interface Atmosphere {
  /** Geometric altitude above mean sea level, meters. */
  altitude: number;
  /** Static air temperature, Kelvin. */
  temperature: number;
  /** Static pressure, Pascals. */
  pressure: number;
  /** Air density, kg/m³. */
  density: number;
  /** Speed of sound, m/s. */
  speedOfSound: number;
  /** Dynamic viscosity, Pa·s (Sutherland). */
  dynamicViscosity: number;
}

// ISA constants (troposphere 0 → 11 km, and strato layers).
const G0 = 9.80665; // standard gravity, m/s²
const R = 287.05287; // specific gas constant for dry air, J/(kg·K)
const T0 = 288.15; // sea-level standard temperature, K
const P0 = 101325; // sea-level standard pressure, Pa
const RHO0 = 1.225; // sea-level standard density, kg/m³
const SUTHERLAND_S = 110.4; // Sutherland constant, K
const SUTHERLAND_MU0 = 1.716e-5; // reference viscosity at T0, Pa·s

/**
 * ISA temperature lapse layers: [baseAltitude (m), lapseRate (K/m), baseTemp (K)].
 * Layers: troposphere (0→11km, -6.5 K/km), and the 11→20km isothermal
 * lower stratosphere (-56.5°C). Above 20km we clamp to the 20km values
 * (beyond typical operational envelopes; a full model would extend here).
 */
const LAYERS: Array<[number, number, number]> = [
  [-5000, -6.5e-3, 320.65], // extended down to -5km for use at Death Valley etc.
  [0, -6.5e-3, 288.15],
  [11000, 0, 216.65],
  [20000, 1e-3, 216.65],
  [32000, 2.8e-3, 228.65],
];

// Standard reference pressures at each layer base (ISO 2533), keyed by the
// base altitude in LAYERS. Computed once at module load.
const LAYER_BASE_PRESSURE = new Map<number, number>([
  [-5000, 177681.0],
  [0, 101325.0],
  [11000, 22632.06],
  [20000, 5474.89],
  [32000, 868.02],
  [47000, 110.91],
]);

export function atmosphere(altitudeMeters: number): Atmosphere {
  const h = Math.max(-5000, Math.min(altitudeMeters, 47000));

  // Find the governing base layer.
  let baseAlt = LAYERS[0][0];
  let lapse = LAYERS[0][1];
  let baseTemp = LAYERS[0][2];
  for (let i = 1; i < LAYERS.length; i++) {
    if (h >= LAYERS[i][0]) {
      baseAlt = LAYERS[i][0];
      lapse = LAYERS[i][1];
      baseTemp = LAYERS[i][2];
    } else {
      break;
    }
  }

  const basePressure = LAYER_BASE_PRESSURE.get(baseAlt) ?? P0;
  const dh = h - baseAlt;
  let temperature: number;
  let pressure: number;

  if (Math.abs(lapse) < 1e-9) {
    // Isothermal layer.
    temperature = baseTemp;
    pressure = basePressure * Math.exp((-G0 * dh) / (R * baseTemp));
  } else {
    // Gradient layer.
    temperature = baseTemp + lapse * dh;
    const ratio = baseTemp / temperature;
    pressure = basePressure * Math.pow(ratio, G0 / (R * lapse));
  }

  const density = pressure / (R * temperature);
  const speedOfSound = Math.sqrt(1.4 * R * temperature); // γ = 1.4
  const dynamicViscosity =
    (SUTHERLAND_MU0 * Math.pow(temperature / T0, 1.5) * (T0 + SUTHERLAND_S)) /
    (temperature + SUTHERLAND_S);

  return {
    altitude: h,
    temperature,
    pressure,
    density,
    speedOfSound,
    dynamicViscosity,
  };
}

export const SEA_LEVEL = atmosphere(0);
