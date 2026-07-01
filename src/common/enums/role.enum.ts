/**
 * Role-based access control roles for the SAFETY NOVA platform.
 * Mirrors the personas described in the SAFETY NOVA product deck:
 * - Safety Managers (site risk management, compliance, audit)
 * - Workers (safe work environment, procedures)
 * plus platform/organization administration tiers.
 */
export enum Role {
  /** Platform-wide super administrator (LINSOL operator). */
  PLATFORM_ADMIN = 'PLATFORM_ADMIN',
  /** Organization (customer/tenant) administrator. */
  ORG_ADMIN = 'ORG_ADMIN',
  /** Safety manager responsible for one or more sites. */
  SAFETY_MANAGER = 'SAFETY_MANAGER',
  /** Front-line worker using the mobile app / wearable devices. */
  WORKER = 'WORKER',
  /** Read-only auditor / regulator access. */
  AUDITOR = 'AUDITOR',
}
