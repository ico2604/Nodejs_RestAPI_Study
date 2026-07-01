import { Injectable } from '@nestjs/common';
import { AlertSeverity, HazardType, TelemetryType } from 'src/common/enums';
import { TelemetryReadingDto } from './dto/telemetry.dto';

export interface DetectedHazard {
  hazardType: HazardType;
  severity: AlertSeverity;
  title: string;
  description: string;
  context: Record<string, unknown>;
}

/**
 * Deterministic hazard-detection rule engine.
 *
 * Evaluates a single telemetry reading against configurable thresholds and
 * event triggers derived from the SAFETY NOVA product scope:
 *  - Fall detection (SkyShield)
 *  - Collision / proximity intrusion (Acoustic F blind-spot)
 *  - Gas exposure, noise, heat stress, PPE violation, low battery.
 *
 * This is intentionally rule-based and side-effect free so it can be unit
 * tested and later swapped for / augmented by an ML scoring service without
 * touching the ingest pipeline.
 */
@Injectable()
export class HazardRulesEngine {
  // Threshold configuration. In production these would be per-org/site config.
  private static readonly GAS_PPM_WARN = 50;
  private static readonly GAS_PPM_CRITICAL = 100;
  private static readonly NOISE_DB_WARN = 85;
  private static readonly NOISE_DB_CRITICAL = 100;
  private static readonly PROXIMITY_WARN_M = 3;
  private static readonly PROXIMITY_CRITICAL_M = 1.5;
  private static readonly HEAT_INDEX_WARN = 31;
  private static readonly HEAT_INDEX_CRITICAL = 38;
  private static readonly BATTERY_LOW = 15;

  evaluate(reading: TelemetryReadingDto): DetectedHazard[] {
    const hazards: DetectedHazard[] = [];
    const p = reading.payload ?? {};

    switch (reading.type) {
      case TelemetryType.FALL: {
        // Any fall event is critical - immediate rescue response required.
        const impact = Number(p.impactG ?? reading.value ?? 0);
        hazards.push({
          hazardType: HazardType.FALL,
          severity: AlertSeverity.CRITICAL,
          title: 'Fall detected',
          description: `SkyShield detected a fall${impact ? ` (impact ${impact}G)` : ''}. Immediate rescue response required.`,
          context: { impactG: impact, ...p },
        });
        break;
      }

      case TelemetryType.GAS: {
        const ppm = Number(reading.value ?? p.ppm ?? 0);
        if (ppm >= HazardRulesEngine.GAS_PPM_CRITICAL) {
          hazards.push(
            this.hazard(
              HazardType.GAS_EXPOSURE,
              AlertSeverity.CRITICAL,
              'Critical gas concentration',
              `Gas level ${ppm}${reading.unit ?? 'ppm'} exceeds critical threshold.`,
              { ppm, gas: p.gas },
            ),
          );
        } else if (ppm >= HazardRulesEngine.GAS_PPM_WARN) {
          hazards.push(
            this.hazard(
              HazardType.GAS_EXPOSURE,
              AlertSeverity.HIGH,
              'Elevated gas concentration',
              `Gas level ${ppm}${reading.unit ?? 'ppm'} exceeds warning threshold.`,
              { ppm, gas: p.gas },
            ),
          );
        }
        break;
      }

      case TelemetryType.PROXIMITY: {
        const dist = Number(reading.value ?? p.distanceM ?? Infinity);
        if (dist <= HazardRulesEngine.PROXIMITY_CRITICAL_M) {
          hazards.push(
            this.hazard(
              HazardType.COLLISION,
              AlertSeverity.CRITICAL,
              'Imminent collision risk',
              `Object detected within ${dist}m (Acoustic F blind-spot).`,
              { distanceM: dist, bearing: p.bearing },
            ),
          );
        } else if (dist <= HazardRulesEngine.PROXIMITY_WARN_M) {
          hazards.push(
            this.hazard(
              HazardType.PROXIMITY_INTRUSION,
              AlertSeverity.HIGH,
              'Proximity warning',
              `Object approaching within ${dist}m.`,
              { distanceM: dist, bearing: p.bearing },
            ),
          );
        }
        break;
      }

      case TelemetryType.ACOUSTIC: {
        const db = Number(reading.value ?? p.db ?? 0);
        if (db >= HazardRulesEngine.NOISE_DB_CRITICAL) {
          hazards.push(
            this.hazard(
              HazardType.NOISE,
              AlertSeverity.HIGH,
              'Hazardous noise level',
              `Sustained noise ${db}dB exceeds critical exposure limit.`,
              { db },
            ),
          );
        } else if (db >= HazardRulesEngine.NOISE_DB_WARN) {
          hazards.push(
            this.hazard(
              HazardType.NOISE,
              AlertSeverity.MEDIUM,
              'Elevated noise level',
              `Noise ${db}dB exceeds warning threshold.`,
              { db },
            ),
          );
        }
        break;
      }

      case TelemetryType.TEMPERATURE: {
        const heat = Number(reading.value ?? p.heatIndex ?? p.tempC ?? 0);
        if (heat >= HazardRulesEngine.HEAT_INDEX_CRITICAL) {
          hazards.push(
            this.hazard(
              HazardType.HEAT_STRESS,
              AlertSeverity.CRITICAL,
              'Critical heat stress',
              `Heat index ${heat}°C indicates high risk of heat illness.`,
              { heatIndex: heat },
            ),
          );
        } else if (heat >= HazardRulesEngine.HEAT_INDEX_WARN) {
          hazards.push(
            this.hazard(
              HazardType.HEAT_STRESS,
              AlertSeverity.MEDIUM,
              'Elevated heat stress',
              `Heat index ${heat}°C - monitor worker for heat illness.`,
              { heatIndex: heat },
            ),
          );
        }
        break;
      }

      case TelemetryType.PPE_STATUS: {
        // payload example: { helmet: false, vest: true, harness: true }
        const missing = Object.entries(p)
          .filter(([, worn]) => worn === false)
          .map(([item]) => item);
        if (missing.length > 0) {
          hazards.push(
            this.hazard(
              HazardType.PPE_VIOLATION,
              AlertSeverity.HIGH,
              'Required PPE not detected',
              `Missing protective equipment: ${missing.join(', ')}.`,
              { missing },
            ),
          );
        }
        break;
      }

      case TelemetryType.BATTERY: {
        const level = Number(reading.value ?? p.level ?? 100);
        if (level <= HazardRulesEngine.BATTERY_LOW) {
          hazards.push(
            this.hazard(
              HazardType.DEVICE_OFFLINE,
              AlertSeverity.LOW,
              'Device battery low',
              `Device battery at ${level}% - safety coverage at risk.`,
              { level },
            ),
          );
        }
        break;
      }

      default:
        break;
    }

    return hazards;
  }

  private hazard(
    hazardType: HazardType,
    severity: AlertSeverity,
    title: string,
    description: string,
    context: Record<string, unknown>,
  ): DetectedHazard {
    return { hazardType, severity, title, description, context };
  }
}
