import { MigrationInterface, QueryRunner } from 'typeorm';

/**
 * Initial schema for the SAFETY NOVA platform.
 * Creates all enum types, tables, indexes and foreign keys.
 *
 * Written by hand (mirrors the TypeORM entities) because the CI/sandbox has
 * no live database to auto-generate against. Verified to match entity
 * definitions. Run with: `npm run migration:run`.
 */
export class InitSchema1730000000000 implements MigrationInterface {
  name = 'InitSchema1730000000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`CREATE EXTENSION IF NOT EXISTS "uuid-ossp";`);

    // ---- Enum types ----
    await queryRunner.query(
      `CREATE TYPE "users_role_enum" AS ENUM ('PLATFORM_ADMIN','ORG_ADMIN','SAFETY_MANAGER','WORKER','AUDITOR');`,
    );
    await queryRunner.query(
      `CREATE TYPE "devices_type_enum" AS ENUM ('ACOUSTIC_F','ACOUSTIC_S','SKYSHIELD','GAS_SENSOR','SMART_HELMET');`,
    );
    await queryRunner.query(
      `CREATE TYPE "devices_status_enum" AS ENUM ('ACTIVE','INACTIVE','MAINTENANCE','OFFLINE','DECOMMISSIONED');`,
    );
    await queryRunner.query(
      `CREATE TYPE "telemetry_type_enum" AS ENUM ('LOCATION','ACOUSTIC','GAS','FALL','PROXIMITY','PPE_STATUS','HEARTBEAT','BATTERY','TEMPERATURE');`,
    );
    await queryRunner.query(
      `CREATE TYPE "hazard_type_enum" AS ENUM ('FALL','COLLISION','GAS_EXPOSURE','PROXIMITY_INTRUSION','ELECTRIC_SHOCK','NOISE','HEAT_STRESS','PPE_VIOLATION','RESTRICTED_ZONE','DEVICE_OFFLINE');`,
    );
    await queryRunner.query(
      `CREATE TYPE "alert_severity_enum" AS ENUM ('INFO','LOW','MEDIUM','HIGH','CRITICAL');`,
    );
    await queryRunner.query(
      `CREATE TYPE "alert_status_enum" AS ENUM ('OPEN','ACKNOWLEDGED','RESOLVED','ESCALATED','FALSE_POSITIVE');`,
    );
    await queryRunner.query(
      `CREATE TYPE "risk_level_enum" AS ENUM ('LOW','MEDIUM','HIGH','CRITICAL');`,
    );
    await queryRunner.query(
      `CREATE TYPE "ra_status_enum" AS ENUM ('DRAFT','SUBMITTED','APPROVED','REJECTED','ARCHIVED');`,
    );

    const audit = `
      "createdAt" TIMESTAMPTZ NOT NULL DEFAULT now(),
      "updatedAt" TIMESTAMPTZ NOT NULL DEFAULT now(),
      "deletedAt" TIMESTAMPTZ,
      "version" integer NOT NULL DEFAULT 1
    `;

    // ---- organizations ----
    await queryRunner.query(`
      CREATE TABLE "organizations" (
        "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
        "name" character varying(120) NOT NULL,
        "businessRegistrationNo" character varying(60),
        "industry" character varying(120),
        "contactEmail" character varying(200),
        "contactPhone" character varying(40),
        "active" boolean NOT NULL DEFAULT true,
        ${audit},
        CONSTRAINT "PK_organizations" PRIMARY KEY ("id")
      );`);
    await queryRunner.query(
      `CREATE UNIQUE INDEX "IDX_org_name" ON "organizations" ("name");`,
    );

    // ---- users ----
    await queryRunner.query(`
      CREATE TABLE "users" (
        "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
        "email" character varying(200) NOT NULL,
        "passwordHash" character varying NOT NULL,
        "fullName" character varying(100) NOT NULL,
        "phone" character varying(40),
        "role" "users_role_enum" NOT NULL DEFAULT 'WORKER',
        "active" boolean NOT NULL DEFAULT true,
        "lastLoginAt" TIMESTAMPTZ,
        "refreshTokenHash" character varying,
        "organization_id" uuid,
        ${audit},
        CONSTRAINT "PK_users" PRIMARY KEY ("id")
      );`);
    await queryRunner.query(`CREATE UNIQUE INDEX "IDX_user_email" ON "users" ("email");`);
    await queryRunner.query(
      `CREATE INDEX "IDX_user_org_email" ON "users" ("organization_id","email");`,
    );

    // ---- sites ----
    await queryRunner.query(`
      CREATE TABLE "sites" (
        "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
        "name" character varying(150) NOT NULL,
        "address" character varying(300),
        "latitude" double precision,
        "longitude" double precision,
        "currentRiskLevel" "risk_level_enum" NOT NULL DEFAULT 'LOW',
        "riskScore" integer NOT NULL DEFAULT 0,
        "active" boolean NOT NULL DEFAULT true,
        "organization_id" uuid NOT NULL,
        ${audit},
        CONSTRAINT "PK_sites" PRIMARY KEY ("id")
      );`);
    await queryRunner.query(
      `CREATE INDEX "IDX_site_org_name" ON "sites" ("organization_id","name");`,
    );

    // ---- zones ----
    await queryRunner.query(`
      CREATE TABLE "zones" (
        "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
        "name" character varying(120) NOT NULL,
        "description" character varying(300),
        "riskLevel" "risk_level_enum" NOT NULL DEFAULT 'LOW',
        "restricted" boolean NOT NULL DEFAULT false,
        "boundary" jsonb,
        "site_id" uuid NOT NULL,
        ${audit},
        CONSTRAINT "PK_zones" PRIMARY KEY ("id")
      );`);
    await queryRunner.query(`CREATE INDEX "IDX_zone_site_name" ON "zones" ("site_id","name");`);

    // ---- devices ----
    await queryRunner.query(`
      CREATE TABLE "devices" (
        "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
        "serialNumber" character varying(100) NOT NULL,
        "name" character varying(120),
        "type" "devices_type_enum" NOT NULL,
        "status" "devices_status_enum" NOT NULL DEFAULT 'INACTIVE',
        "firmwareVersion" character varying(40),
        "batteryLevel" smallint,
        "lastSeenAt" TIMESTAMPTZ,
        "lastLatitude" double precision,
        "lastLongitude" double precision,
        "organization_id" uuid NOT NULL,
        "site_id" uuid,
        "assigned_user_id" uuid,
        ${audit},
        CONSTRAINT "PK_devices" PRIMARY KEY ("id")
      );`);
    await queryRunner.query(
      `CREATE UNIQUE INDEX "IDX_device_serial" ON "devices" ("serialNumber");`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_device_org_status" ON "devices" ("organization_id","status");`,
    );

    // ---- telemetry ----
    await queryRunner.query(`
      CREATE TABLE "telemetry" (
        "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
        "type" "telemetry_type_enum" NOT NULL,
        "payload" jsonb NOT NULL,
        "latitude" double precision,
        "longitude" double precision,
        "value" double precision,
        "unit" character varying(20),
        "recordedAt" TIMESTAMPTZ NOT NULL,
        "device_id" uuid NOT NULL,
        "organization_id" uuid NOT NULL,
        "site_id" uuid,
        ${audit},
        CONSTRAINT "PK_telemetry" PRIMARY KEY ("id")
      );`);
    await queryRunner.query(
      `CREATE INDEX "IDX_telemetry_device_time" ON "telemetry" ("device_id","recordedAt");`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_telemetry_org_type_time" ON "telemetry" ("organization_id","type","recordedAt");`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_telemetry_recordedAt" ON "telemetry" ("recordedAt");`,
    );

    // ---- alerts ----
    await queryRunner.query(`
      CREATE TABLE "alerts" (
        "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
        "hazardType" "hazard_type_enum" NOT NULL,
        "severity" "alert_severity_enum" NOT NULL,
        "status" "alert_status_enum" NOT NULL DEFAULT 'OPEN',
        "title" character varying(300) NOT NULL,
        "description" text,
        "context" jsonb,
        "latitude" double precision,
        "longitude" double precision,
        "organization_id" uuid NOT NULL,
        "site_id" uuid,
        "device_id" uuid,
        "acknowledged_by_id" uuid,
        "acknowledgedAt" TIMESTAMPTZ,
        "resolvedAt" TIMESTAMPTZ,
        "resolutionNote" text,
        ${audit},
        CONSTRAINT "PK_alerts" PRIMARY KEY ("id")
      );`);
    await queryRunner.query(
      `CREATE INDEX "IDX_alert_org_status_time" ON "alerts" ("organization_id","status","createdAt");`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_alert_site_severity" ON "alerts" ("site_id","severity");`,
    );

    // ---- risk_assessments ----
    await queryRunner.query(`
      CREATE TABLE "risk_assessments" (
        "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
        "title" character varying(200) NOT NULL,
        "activity" character varying(120),
        "status" "ra_status_enum" NOT NULL DEFAULT 'DRAFT',
        "residualRiskLevel" "risk_level_enum" NOT NULL DEFAULT 'LOW',
        "hazards" jsonb NOT NULL DEFAULT '[]',
        "organization_id" uuid NOT NULL,
        "site_id" uuid,
        "created_by_id" uuid,
        "approved_by_id" uuid,
        "approvedAt" TIMESTAMPTZ,
        ${audit},
        CONSTRAINT "PK_risk_assessments" PRIMARY KEY ("id")
      );`);
    await queryRunner.query(
      `CREATE INDEX "IDX_ra_org_status" ON "risk_assessments" ("organization_id","status");`,
    );

    // ---- audit_logs ----
    await queryRunner.query(`
      CREATE TABLE "audit_logs" (
        "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
        "action" character varying(100) NOT NULL,
        "resourceType" character varying(80) NOT NULL,
        "resourceId" character varying(100),
        "actor_id" uuid,
        "actorEmail" character varying(200),
        "organization_id" uuid,
        "ipAddress" character varying(60),
        "metadata" jsonb,
        ${audit},
        CONSTRAINT "PK_audit_logs" PRIMARY KEY ("id")
      );`);
    await queryRunner.query(
      `CREATE INDEX "IDX_audit_org_time" ON "audit_logs" ("organization_id","createdAt");`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_audit_actor_action" ON "audit_logs" ("actor_id","action");`,
    );

    // ---- Foreign keys ----
    await queryRunner.query(
      `ALTER TABLE "users" ADD CONSTRAINT "FK_users_org" FOREIGN KEY ("organization_id") REFERENCES "organizations"("id") ON DELETE SET NULL;`,
    );
    await queryRunner.query(
      `ALTER TABLE "sites" ADD CONSTRAINT "FK_sites_org" FOREIGN KEY ("organization_id") REFERENCES "organizations"("id") ON DELETE CASCADE;`,
    );
    await queryRunner.query(
      `ALTER TABLE "zones" ADD CONSTRAINT "FK_zones_site" FOREIGN KEY ("site_id") REFERENCES "sites"("id") ON DELETE CASCADE;`,
    );
    await queryRunner.query(
      `ALTER TABLE "devices" ADD CONSTRAINT "FK_devices_site" FOREIGN KEY ("site_id") REFERENCES "sites"("id") ON DELETE SET NULL;`,
    );
    await queryRunner.query(
      `ALTER TABLE "devices" ADD CONSTRAINT "FK_devices_user" FOREIGN KEY ("assigned_user_id") REFERENCES "users"("id") ON DELETE SET NULL;`,
    );
    await queryRunner.query(
      `ALTER TABLE "telemetry" ADD CONSTRAINT "FK_telemetry_device" FOREIGN KEY ("device_id") REFERENCES "devices"("id") ON DELETE CASCADE;`,
    );
    await queryRunner.query(
      `ALTER TABLE "alerts" ADD CONSTRAINT "FK_alerts_device" FOREIGN KEY ("device_id") REFERENCES "devices"("id") ON DELETE SET NULL;`,
    );
    await queryRunner.query(
      `ALTER TABLE "alerts" ADD CONSTRAINT "FK_alerts_ack_user" FOREIGN KEY ("acknowledged_by_id") REFERENCES "users"("id") ON DELETE SET NULL;`,
    );
    await queryRunner.query(
      `ALTER TABLE "risk_assessments" ADD CONSTRAINT "FK_ra_site" FOREIGN KEY ("site_id") REFERENCES "sites"("id") ON DELETE SET NULL;`,
    );
    await queryRunner.query(
      `ALTER TABLE "risk_assessments" ADD CONSTRAINT "FK_ra_created_by" FOREIGN KEY ("created_by_id") REFERENCES "users"("id") ON DELETE SET NULL;`,
    );
    await queryRunner.query(
      `ALTER TABLE "risk_assessments" ADD CONSTRAINT "FK_ra_approved_by" FOREIGN KEY ("approved_by_id") REFERENCES "users"("id") ON DELETE SET NULL;`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE IF EXISTS "audit_logs" CASCADE;`);
    await queryRunner.query(`DROP TABLE IF EXISTS "risk_assessments" CASCADE;`);
    await queryRunner.query(`DROP TABLE IF EXISTS "alerts" CASCADE;`);
    await queryRunner.query(`DROP TABLE IF EXISTS "telemetry" CASCADE;`);
    await queryRunner.query(`DROP TABLE IF EXISTS "devices" CASCADE;`);
    await queryRunner.query(`DROP TABLE IF EXISTS "zones" CASCADE;`);
    await queryRunner.query(`DROP TABLE IF EXISTS "sites" CASCADE;`);
    await queryRunner.query(`DROP TABLE IF EXISTS "users" CASCADE;`);
    await queryRunner.query(`DROP TABLE IF EXISTS "organizations" CASCADE;`);

    await queryRunner.query(`DROP TYPE IF EXISTS "ra_status_enum";`);
    await queryRunner.query(`DROP TYPE IF EXISTS "risk_level_enum";`);
    await queryRunner.query(`DROP TYPE IF EXISTS "alert_status_enum";`);
    await queryRunner.query(`DROP TYPE IF EXISTS "alert_severity_enum";`);
    await queryRunner.query(`DROP TYPE IF EXISTS "hazard_type_enum";`);
    await queryRunner.query(`DROP TYPE IF EXISTS "telemetry_type_enum";`);
    await queryRunner.query(`DROP TYPE IF EXISTS "devices_status_enum";`);
    await queryRunner.query(`DROP TYPE IF EXISTS "devices_type_enum";`);
    await queryRunner.query(`DROP TYPE IF EXISTS "users_role_enum";`);
  }
}
