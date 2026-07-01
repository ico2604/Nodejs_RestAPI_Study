import * as argon2 from 'argon2';
import dataSource from '../data-source';
import { Organization } from 'src/modules/organizations/entities/organization.entity';
import { User } from 'src/modules/users/entities/user.entity';
import { Site } from 'src/modules/sites/entities/site.entity';
import { Device } from 'src/modules/devices/entities/device.entity';
import { DeviceStatus, DeviceType, Role } from 'src/common/enums';

/**
 * Idempotent-ish seed for local development / demos.
 * Run with: `npm run seed`
 */
async function run() {
  await dataSource.initialize();
  const orgRepo = dataSource.getRepository(Organization);
  const userRepo = dataSource.getRepository(User);
  const siteRepo = dataSource.getRepository(Site);
  const deviceRepo = dataSource.getRepository(Device);

  let org = await orgRepo.findOne({ where: { name: 'LINSOL Demo Corp' } });
  if (!org) {
    org = await orgRepo.save(
      orgRepo.create({ name: 'LINSOL Demo Corp', industry: 'Construction' }),
    );
  }

  const passwordHash = await argon2.hash('ChangeMe!123', { type: argon2.argon2id });
  const users: Array<{ email: string; role: Role; fullName: string }> = [
    { email: 'admin@linsol.kr', role: Role.PLATFORM_ADMIN, fullName: 'Platform Admin' },
    { email: 'manager@linsol.kr', role: Role.SAFETY_MANAGER, fullName: 'Safety Manager' },
    { email: 'worker@linsol.kr', role: Role.WORKER, fullName: 'Field Worker' },
  ];
  for (const u of users) {
    const exists = await userRepo.findOne({ where: { email: u.email } });
    if (!exists) {
      await userRepo.save(
        userRepo.create({ ...u, passwordHash, organizationId: org.id }),
      );
    }
  }

  let site = await siteRepo.findOne({ where: { name: 'Site A - Daejeon' } });
  if (!site) {
    site = await siteRepo.save(
      siteRepo.create({
        name: 'Site A - Daejeon',
        organizationId: org.id,
        latitude: 36.374,
        longitude: 127.386,
      }),
    );
  }

  const devices = [
    { serialNumber: 'ACF-0001', type: DeviceType.ACOUSTIC_F },
    { serialNumber: 'ACS-0001', type: DeviceType.ACOUSTIC_S },
    { serialNumber: 'SKY-0001', type: DeviceType.SKYSHIELD },
  ];
  for (const d of devices) {
    const exists = await deviceRepo.findOne({ where: { serialNumber: d.serialNumber } });
    if (!exists) {
      await deviceRepo.save(
        deviceRepo.create({
          ...d,
          organizationId: org.id,
          siteId: site.id,
          status: DeviceStatus.ACTIVE,
        }),
      );
    }
  }

  // eslint-disable-next-line no-console
  console.log('Seed complete. Login: admin@linsol.kr / ChangeMe!123');
  await dataSource.destroy();
}

run().catch((err) => {
  // eslint-disable-next-line no-console
  console.error(err);
  process.exit(1);
});
