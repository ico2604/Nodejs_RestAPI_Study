import { HazardRulesEngine } from './hazard-rules.engine';
import { AlertSeverity, HazardType, TelemetryType } from 'src/common/enums';
import { TelemetryReadingDto } from './dto/telemetry.dto';

const base = (over: Partial<TelemetryReadingDto>): TelemetryReadingDto => ({
  type: TelemetryType.HEARTBEAT,
  payload: {},
  recordedAt: new Date().toISOString(),
  ...over,
});

describe('HazardRulesEngine', () => {
  const engine = new HazardRulesEngine();

  it('raises a CRITICAL fall hazard for FALL telemetry', () => {
    const hazards = engine.evaluate(base({ type: TelemetryType.FALL, value: 6 }));
    expect(hazards).toHaveLength(1);
    expect(hazards[0].hazardType).toBe(HazardType.FALL);
    expect(hazards[0].severity).toBe(AlertSeverity.CRITICAL);
  });

  it('classifies gas concentration by threshold', () => {
    expect(engine.evaluate(base({ type: TelemetryType.GAS, value: 40 }))).toHaveLength(0);
    expect(engine.evaluate(base({ type: TelemetryType.GAS, value: 60 }))[0].severity).toBe(
      AlertSeverity.HIGH,
    );
    expect(engine.evaluate(base({ type: TelemetryType.GAS, value: 120 }))[0].severity).toBe(
      AlertSeverity.CRITICAL,
    );
  });

  it('flags imminent collision for very close proximity', () => {
    const hazards = engine.evaluate(base({ type: TelemetryType.PROXIMITY, value: 1 }));
    expect(hazards[0].hazardType).toBe(HazardType.COLLISION);
    expect(hazards[0].severity).toBe(AlertSeverity.CRITICAL);
  });

  it('detects missing PPE', () => {
    const hazards = engine.evaluate(
      base({ type: TelemetryType.PPE_STATUS, payload: { helmet: false, vest: true } }),
    );
    expect(hazards[0].hazardType).toBe(HazardType.PPE_VIOLATION);
    expect((hazards[0].context.missing as string[])).toContain('helmet');
  });

  it('returns no hazards for a healthy heartbeat', () => {
    expect(engine.evaluate(base({ type: TelemetryType.HEARTBEAT }))).toHaveLength(0);
  });

  it('raises low-severity alert for low battery', () => {
    const hazards = engine.evaluate(base({ type: TelemetryType.BATTERY, value: 10 }));
    expect(hazards[0].severity).toBe(AlertSeverity.LOW);
  });
});
