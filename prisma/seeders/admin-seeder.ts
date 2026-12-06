import bcrypt from 'bcryptjs';
import { prisma, log } from './client';

/**
 * Default system administrator — phone: 09120000000 / password: admin123
 * Only created when missing: re-running the seeder never resets a changed password.
 * ⚠ change this password right after the first login on a production server.
 */
export async function adminSeeder() {
  const phone = '09120000000';
  const existing = await prisma.admin.findUnique({ where: { phone }, select: { id: true } });
  if (existing) {
    log('AdminSeeder', `admin ${phone} already exists (unchanged)`);
    return;
  }
  await prisma.admin.create({ data: { name: 'Admin', phone, password: await bcrypt.hash('admin123', 12), isActive: true } });
  log('AdminSeeder', `admin ${phone} created`);
}
