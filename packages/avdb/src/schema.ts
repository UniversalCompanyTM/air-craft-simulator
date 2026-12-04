/**
 * Aviation infrastructure data model — runways, weight limits, and approach
 * cones, derived from open DAFIF / OpenFlight sources. This is the "non-magical
 * infrastructure" that keeps the simulation physically honest: a heavy widebody
 * simply cannot land on a 5,900 ft regional field.
 */

export interface Runway {
  id: string; // e.g. "13R"
  headingDeg: number; // magnetic heading of the runway
  lengthFt: number;
  widthFt: number;
  surface: 'asphalt' | 'concrete' | 'grass' | 'turf';
  /** Max landing weight in lbs this runway can support (or null if unrestricted). */
  landingWeightLimitLbs: number | null;
}

export type ApproachType = 'ILS' | 'VOR' | 'RNAV' | 'VISUAL' | 'NON-ILS';

export interface Airport {
  iata: string;
  icao: string;
  name: string;
  /** WGS84 coordinates (decimal degrees). */
  lat: number;
  lon: number;
  /** Elevation above sea level, feet. */
  elevationFt: number;
  runways: Runway[];
  /**
   * Maximum landing weight (lbs) the airport can legally/physically accept.
   * Small regional fields are hard-capped well below a widebody's weight.
   */
  maxLandingWeightLbs: number;
  /** ILS localizer / glideslope frequencies for the primary approach. */
  ils: {
    frequencyMhz: number;
    approachType: ApproachType;
    glideslopeDeg: number;
    /** Min approach altitude (feet) before the runway threshold. */
    minimumsFt: number;
  };
  /** Whether the field is IFR-equipped (instrument approaches available). */
  ifrCapable: boolean;
  description: string;
}

export interface FlightLeg {
  fromIata: string;
  toIata: string;
  /** Great-circle distance, nautical miles. */
  distanceNm: number;
  /** Initial bearing from 'from' to 'to', degrees. */
  initialBearingDeg: number;
}

export interface AircraftLimits {
  /** Maximum takeoff / landing weight, lbs. */
  maxLandingWeightLbs: number;
  /** Best approach speed (lbs) — used to compute required runway length. */
  vRefKt: number;
  /** Minimum range, nm. */
  minRangeNm: number;
}
