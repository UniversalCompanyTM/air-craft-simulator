/**
 * @aircraft/shared — cross-package contracts: careers, certificates,
 * multiplayer events, and the progression/economy model.
 */

export interface UserProfile {
  uid: string;
  email: string;
  displayName: string;
  createdAt: number;
  totalFlightHours: number; // seconds
  totalFlights: number;
  totalLandings: number;
  xp: number;
  credits: number; // in-sim currency
  ownedAircraftIds: string[];
  unlockedCertificates: string[];
  /** Skills the pilot has demonstrated (drives certificate unlocks). */
  earnedSkills: SkillKey[];
}

export type CertificateLevel = 'basic' | 'intermediate' | 'advanced' | 'professional';

export interface CertificateTemplate {
  id: string;
  title: string;
  subtitle: string;
  level: CertificateLevel;
  description: string;
  requirements: {
    minimumHoursSeconds: number;
    requiredSkillKeys: SkillKey[];
  };
  skillChecklist: string[];
}

export interface IssuedCertificate {
  certificateId: string; // unique hash e.g. AC-9F3K2L
  templateId: string;
  recipientUid: string;
  recipientName: string;
  issuedAt: number;
  totalHoursAtIssue: number;
  verificationUrl: string;
  qrPayload: string;
}

export type SkillKey =
  | 'basic_takeoff'
  | 'basic_landing'
  | 'radio_mayday'
  | 'autopilot_engagement'
  | 'ils_landing'
  | 'stall_recovery'
  | 'crosswind_landing'
  | 'multi_engine'
  | 'helicopter_hover'
  | 'fighter_combat_maneuver';

/** Server → client telemetry snapshot for a networked aircraft. */
export interface NetAircraftSnapshot {
  sessionId: string;
  aircraftId: string;
  ownerUid: string;
  position: { x: number; y: number; z: number };
  attitude: { x: number; y: number; z: number; w: number };
  velocityBody: { x: number; y: number; z: number };
  t: number; // epoch ms
}

export type ServerEvent =
  | { type: 'join'; sessionId: string; uid: string }
  | { type: 'leave'; sessionId: string; uid: string }
  | { type: 'state'; snapshot: NetAircraftSnapshot }
  | { type: 'chat'; uid: string; message: string; t: number };

export const CERTIFICATE_TEMPLATES: CertificateTemplate[] = [
  {
    id: 'student-pilot',
    title: 'Student Pilot Certificate',
    subtitle: 'Air Craft Flight Academy',
    level: 'basic',
    description: 'Demonstrated safe control of a single-engine trainer in visual conditions.',
    requirements: { minimumHoursSeconds: 0, requiredSkillKeys: ['basic_takeoff', 'basic_landing'] },
    skillChecklist: ['Straight and level flight', 'Standard-rate turns', 'Basic takeoff', 'Basic landing', 'Pre-flight walk-around'],
  },
  {
    id: 'radio-operator',
    title: 'Aviation Radio Operator',
    subtitle: 'Communication & Emergency Signals',
    level: 'basic',
    description: 'Mastered radio telephony and the international emergency frequency 121.5 MHz.',
    requirements: { minimumHoursSeconds: 3600, requiredSkillKeys: ['radio_mayday'] },
    skillChecklist: ['Set COM frequency', 'Transmit Mayday call', 'Squawk 7700', 'Readback ATC instructions'],
  },
];
