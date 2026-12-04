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
});
