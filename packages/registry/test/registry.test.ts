import { describe, it, expect } from 'vitest';
import {
  AIRCRAFT,
  FIRST_FLIGHT_YEAR,
  LATEST_YEAR,
  byYear,
  byArchitecture,
  byCategory,
  milestones,
  sortedByYear,
  groupByEra,
  searchRecords,
  DERIVED_FLEET,
  DOSSIERS,
  REGISTRY_398,
  buildDossier,
  ERA_TECH,
  SPECIFICS,
} from '../src/index';

describe('Historical aircraft registry', () => {
  it('starts at the Wright Flyer (1903) and reaches the present', () => {
    expect(FIRST_FLIGHT_YEAR).toBe(1903);
    expect(LATEST_YEAR).toBeGreaterThanOrEqual(2025);
    const first = sortedByYear()[0];
    expect(first.id).toBe('wright-flyer-i');
    expect(first.milestone).toContain('First powered');
  });

  it('has records across all eras', () => {
    const groups = groupByEra(AIRCRAFT);
    expect(groups.length).toBe(7);
    for (const g of groups) {
      expect(g.records.length).toBeGreaterThan(0);
    }
  });

  it('covers both fixed-wing and rotary-wing', () => {
    expect(byCategory('airplane').length).toBeGreaterThan(10);
    expect(byCategory('rotorcraft').length).toBeGreaterThan(0);
    expect(byArchitecture('flying-wing').some((a) => a.id === 'b-2-spirit')).toBe(true);
    expect(byArchitecture('supersonic-delta').some((a) => a.id === 'concorde')).toBe(true);
    expect(byArchitecture('tandem-rotor').length).toBeGreaterThan(0);
  });

  it('records treatise world-record holders', () => {
    const ms = milestones();
    const ids = ms.map((m) => m.id);
    expect(ids).toContain('sr-71-blackbird');
    expect(ids).toContain('x-15');
    expect(ids).toContain('an-225-mriya');
    expect(ids).toContain('stratolaunch-roc');
    expect(ids).toContain('cessna-172');
  });

  it('year and text search work', () => {
    expect(byYear(1903).map((a) => a.id)).toEqual(['wright-flyer-i']);
    expect(searchRecords(AIRCRAFT, 'stealth').length).toBeGreaterThan(0);
    expect(searchRecords(AIRCRAFT, 'Wright').some((a) => a.id === 'wright-flyer-i')).toBe(true);
  });

  it('links to flight physics specs where available', () => {
    const linked = AIRCRAFT.filter((a) => a.physicsSpecId);
    expect(linked.length).toBeGreaterThan(0);
    expect(linked.some((a) => a.physicsSpecId === 'cessna-172')).toBe(true);
  });

  it('derives ALL 398 registry aircraft into flyable specs and 3D models', () => {
    expect(DERIVED_FLEET.length).toBe(398);
    for (const d of DERIVED_FLEET) {
      expect(d.record.id).toBeTruthy();
      expect(d.record.year).toBeGreaterThanOrEqual(1903);
      expect(d.physics.massKg).toBeGreaterThan(0);
      expect(d.physics.wingAreaM2).toBeGreaterThan(0);
      expect(d.model.spanM).toBeGreaterThan(0);
      expect(d.model.wingCount).toBeGreaterThanOrEqual(1);
      expect(d.model.engineCount).toBeGreaterThanOrEqual(1);
    }
    expect(DERIVED_FLEET[0].record.year).toBe(1903);
    expect(DERIVED_FLEET[DERIVED_FLEET.length - 1].record.year).toBeGreaterThanOrEqual(2025);
  });

  it('builds a complete research dossier for all 398 aircraft', () => {
    expect(DOSSIERS.length).toBe(398);
    for (const d of DOSSIERS) {
      expect(d.structure).toBeTruthy();
      expect(d.operations).toBeTruthy();
      expect(d.handling).toBeTruthy();
      expect(d.mechanism).toBeTruthy();
      expect(d.power).toBeTruthy();
      expect(d.systems.length).toBeGreaterThan(0);
      expect(d.abilities.length).toBeGreaterThan(0);
      expect(d.barriers.length).toBeGreaterThan(0);
      expect(d.eraContext.label).toBeTruthy();
      expect(d.performance.massKg).toBeGreaterThan(0);
      expect(d.records).toBeTruthy();
    }
  });

  it('covers every technology era and has curated iconic specifics', () => {
    const eras = new Set(DOSSIERS.map((d) => d.eraContext.label));
    expect(eras.size).toBe(Object.keys(ERA_TECH).length);
    expect(Object.keys(SPECIFICS).length).toBeGreaterThanOrEqual(398);
    expect(DOSSIERS.every((d) => Boolean(SPECIFICS[d.id]))).toBe(true);
    const wright = DOSSIERS.find((d) => d.id === 'wright-flyer-i')!;
    expect(wright.records).toContain('12 seconds');
    const sr71 = DOSSIERS.find((d) => d.name.includes('SR-71'))!;
    expect(sr71.structure).toContain('Titanium');
  });

  it('builds a dossier from any registry tuple directly', () => {
    const d = buildDossier(REGISTRY_398[0], DERIVED_FLEET[0]);
    expect(d.id).toBe('wright-flyer-i');
    expect(d.year).toBe(1903);
  });
});
