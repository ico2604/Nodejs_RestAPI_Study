export * from './role.enum';

/** Device product families from the SAFETY NOVA hardware line-up. */
export enum DeviceType {
  /** Acoustic F - driving environment detection (forklift/vehicle blind-spot). */
  ACOUSTIC_F = 'ACOUSTIC_F',
  /** Acoustic S - precision acoustic transmitter / location tag. */
  ACOUSTIC_S = 'ACOUSTIC_S',
  /** SkyShield - fall detection wearable for high-altitude work. */
  SKYSHIELD = 'SKYSHIELD',
  /** Generic gas / environmental sensor. */
  GAS_SENSOR = 'GAS_SENSOR',
  /** Smart helmet / PPE sensor. */
  SMART_HELMET = 'SMART_HELMET',
}

export enum DeviceStatus {
  ACTIVE = 'ACTIVE',
  INACTIVE = 'INACTIVE',
  MAINTENANCE = 'MAINTENANCE',
  OFFLINE = 'OFFLINE',
  DECOMMISSIONED = 'DECOMMISSIONED',
}

/** Kind of telemetry payload emitted by field devices. */
export enum TelemetryType {
  LOCATION = 'LOCATION',
  ACOUSTIC = 'ACOUSTIC',
  GAS = 'GAS',
  FALL = 'FALL',
  PROXIMITY = 'PROXIMITY',
  PPE_STATUS = 'PPE_STATUS',
  HEARTBEAT = 'HEARTBEAT',
  BATTERY = 'BATTERY',
  TEMPERATURE = 'TEMPERATURE',
}

/** Categories of hazard the platform detects. */
export enum HazardType {
  FALL = 'FALL',
  COLLISION = 'COLLISION',
  GAS_EXPOSURE = 'GAS_EXPOSURE',
  PROXIMITY_INTRUSION = 'PROXIMITY_INTRUSION',
  ELECTRIC_SHOCK = 'ELECTRIC_SHOCK',
  NOISE = 'NOISE',
  HEAT_STRESS = 'HEAT_STRESS',
  PPE_VIOLATION = 'PPE_VIOLATION',
  RESTRICTED_ZONE = 'RESTRICTED_ZONE',
  DEVICE_OFFLINE = 'DEVICE_OFFLINE',
}

export enum AlertSeverity {
  INFO = 'INFO',
  LOW = 'LOW',
  MEDIUM = 'MEDIUM',
  HIGH = 'HIGH',
  CRITICAL = 'CRITICAL',
}

export enum AlertStatus {
  OPEN = 'OPEN',
  ACKNOWLEDGED = 'ACKNOWLEDGED',
  RESOLVED = 'RESOLVED',
  ESCALATED = 'ESCALATED',
  FALSE_POSITIVE = 'FALSE_POSITIVE',
}

export enum IncidentStatus {
  REPORTED = 'REPORTED',
  INVESTIGATING = 'INVESTIGATING',
  ACTION_TAKEN = 'ACTION_TAKEN',
  CLOSED = 'CLOSED',
}

/** Risk levels used across risk assessments and site risk scoring. */
export enum RiskLevel {
  LOW = 'LOW',
  MEDIUM = 'MEDIUM',
  HIGH = 'HIGH',
  CRITICAL = 'CRITICAL',
}

export enum RiskAssessmentStatus {
  DRAFT = 'DRAFT',
  SUBMITTED = 'SUBMITTED',
  APPROVED = 'APPROVED',
  REJECTED = 'REJECTED',
  ARCHIVED = 'ARCHIVED',
}
