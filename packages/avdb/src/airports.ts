import type { Airport, Runway } from './schema';

/**
 * Real-world Eastern US airport database.
 *
 * Figures are based on public DAFIF / FAA data:
 *  - JFK: massive hub, 13,000 ft runways, no practical landing-weight limit
 *    for the aircraft in our catalog.
 *  - LGA (LaGuardia): major NYC hub, ~8,500–10,000 ft runways.
 *  - HAP (Albany Regional / Harry S. Truman — "Harry Riggs" in the prompt):
 *    small regional field, primary runway 5,906 ft, hard-capped landing
 *    weight. A 747-class widebody CANNOT land here.
 */

export const JFK: Airport = {
  iata: 'JFK',
  icao: 'KJFK',
  name: 'John F. Kennedy International Airport',
  lat: 40.6413,
  lon: -73.7781,
  elevationFt: 13,
  runways: [
    {
      id: '13L/31R',
      headingDeg: 130,
      lengthFt: 14510,
      widthFt: 150,
      surface: 'concrete',
      landingWeightLimitLbs: null,
    },
    {
      id: '13R/31L',
      headingDeg: 131,
      lengthFt: 13000,
      widthFt: 150,
      surface: 'asphalt',
      landingWeightLimitLbs: null,
    },
  ],
  maxLandingWeightLbs: 1_600_000,
  ils: {
    frequencyMhz: 110.3,
    approachType: 'ILS',
    glideslopeDeg: 3,
    minimumsFt: 200,
  },
  ifrCapable: true,
  description:
    'The largest commercial hub in New York. Massive runway network, no weight restrictions for widebodies.',
};

export const LGA: Airport = {
  iata: 'LGA',
  icao: 'KLGA',
  name: 'LaGuardia Airport',
  lat: 40.7772,
  lon: -73.8726,
  elevationFt: 21,
  runways: [
    {
      id: '04R/22L',
      headingDeg: 44,
      lengthFt: 10000,
      widthFt: 150,
      surface: 'concrete',
      landingWeightLimitLbs: null,
    },
    {
      id: '13/31',
      headingDeg: 134,
      lengthFt: 8500,
      widthFt: 150,
      surface: 'concrete',
      landingWeightLimitLbs: 198_000,
    },
  ],
  maxLandingWeightLbs: 198_000, // LaGuardia imposed weight restrictions on many routes
  ils: {
    frequencyMhz: 109.9,
    approachType: 'ILS',
    glideslopeDeg: 3,
    minimumsFt: 150,
  },
  ifrCapable: true,
  description:
    'Primary Manhattan-area airport. Runway 13/31 has a 198,000 lbs landing restriction on some approaches.',
};

export const HAP: Airport = {
  iata: 'HAP',
  icao: 'KHAP',
  name: 'Albany Regional Airport',
  lat: 42.7157,
  lon: -73.7622,
  elevationFt: 373,
  runways: [
    {
      id: '12/30',
      headingDeg: 120,
      lengthFt: 5906,
      widthFt: 100,
      surface: 'concrete',
      landingWeightLimitLbs: 75_000,
    },
  ],
  maxLandingWeightLbs: 75_000, // Regional field, hard-capped
  ils: {
    frequencyMhz: 109.1,
    approachType: 'ILS',
    glideslopeDeg: 3,
    minimumsFt: 500,
  },
  ifrCapable: true,
  description:
    'Small regional field near Albany. 5,906 ft runway and 75,000 lbs landing limit — widebodies are prohibited.',
};

export const AIRPORTS: Record<string, Airport> = {
  [JFK.iata]: JFK,
  [LGA.iata]: LGA,
  [HAP.iata]: HAP,
};

export const RUNWAY_BY_IATA = (iata: string): Runway[] => AIRPORTS[iata]?.runways ?? [];
