/**
 * @aircraft/copilot — the AI ATC copilot.
 *
 * Detects pilot stress from control-telemetry patterns and guides recovery
 * using the NLR "URP" (Unload–Roll–Power) startle-management technique, plus
 * standard emergency callouts. This is the "both pilots are down, you're in
 * the cockpit" preparation system.
 */

export * from './types';
export * from './startle';
export * from './emergencies';
export * from './urp';
export * from './copilot';
