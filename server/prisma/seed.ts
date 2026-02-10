import { PrismaClient } from '@prisma/client';
import { password } from './src/utils/auth.js';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Seeding database...');

  // Clear existing data
  console.log('Clearing existing data...');
  await prisma.device.deleteMany({});
  await prisma.policyResource.deleteMany({});
  await prisma.policy.deleteMany({});
  await prisma.resource.deleteMany({});
  await prisma.gateway.deleteMany({});
  await prisma.site.deleteMany({});
  await prisma.session.deleteMany({});
  await prisma.user.deleteMany({});
  await prisma.auditLog.deleteMany({});

  // Create admin user
  console.log('Creating admin user...');
  const adminPassword = process.env.ADMIN_PASSWORD || 'changeme';
  const adminEmail = process.env.ADMIN_EMAIL || 'admin@eha.local';

  const adminPasswordHash = await password.hash(adminPassword);

  const admin = await prisma.user.create({
    data: {
      email: adminEmail,
      name: 'Administrator',
      passwordHash: adminPasswordHash,
      role: 'ADMIN',
      status: 'ACTIVE',
    },
  });

  console.log(`✅ Created admin user: ${adminEmail}`);

  // Create sample user
  console.log('Creating sample user...');
  const userPassword = await password.hash('user-password');

  const user = await prisma.user.create({
    data: {
      email: 'user@eha.local',
      name: 'John Doe',
      passwordHash: userPassword,
      role: 'USER',
      status: 'ACTIVE',
    },
  });

  console.log('✅ Created sample user: user@eha.local');

  // Create sites
  console.log('Creating sites...');
  const sites = await Promise.all([
    prisma.site.create({
      data: {
        name: 'Abuja',
        description: 'Abuja data center',
        vpnCidr: '100.64.10.0/24',
        dnsServers: ['8.8.8.8', '8.8.4.4'],
      },
    }),
    prisma.site.create({
      data: {
        name: 'Kano',
        description: 'Kano regional office',
        vpnCidr: '100.64.20.0/24',
        dnsServers: ['8.8.8.8', '8.8.4.4'],
      },
    }),
    prisma.site.create({
      data: {
        name: 'Borno',
        description: 'Borno regional office',
        vpnCidr: '100.64.30.0/24',
        dnsServers: ['8.8.8.8', '8.8.4.4'],
      },
    }),
  ]);

  console.log(`✅ Created ${sites.length} sites`);

  // Create resources
  console.log('Creating resources...');
  const resources = await Promise.all([
    // Abuja resources
    prisma.resource.create({
      data: {
        siteId: sites[0].id,
        name: 'Abuja Network',
        description: 'Main network for Abuja office',
        address: '10.10.0.0/16',
        resourceType: 'network',
      },
    }),
    prisma.resource.create({
      data: {
        siteId: sites[0].id,
        name: 'Abuja Database',
        description: 'Database server in Abuja',
        address: '10.10.50.0/24',
        resourceType: 'database',
      },
    }),
    // Kano resources
    prisma.resource.create({
      data: {
        siteId: sites[1].id,
        name: 'Kano Network',
        description: 'Main network for Kano office',
        address: '10.20.0.0/16',
        resourceType: 'network',
      },
    }),
    // Borno resources
    prisma.resource.create({
      data: {
        siteId: sites[2].id,
        name: 'Borno Network',
        description: 'Main network for Borno office',
        address: '10.30.0.0/16',
        resourceType: 'network',
      },
    }),
  ]);

  console.log(`✅ Created ${resources.length} resources`);

  // Create policies
  console.log('Creating policies...');
  const policies = await Promise.all([
    // Admin can access everything in Abuja
    prisma.policy.create({
      data: {
        siteId: sites[0].id,
        name: 'Admin Abuja Access',
        description: 'Admin can access all Abuja resources',
        userEmails: [adminEmail],
        resources: {
          connect: resources
            .filter((r) => r.siteId === sites[0].id)
            .map((r) => ({ id: r.id })),
        },
        priority: 100,
        enabled: true,
        effect: 'ALLOW',
      },
    }),
    // User can access Kano network
    prisma.policy.create({
      data: {
        siteId: sites[1].id,
        name: 'User Kano Access',
        description: 'Users can access Kano network',
        userEmails: ['user@eha.local'],
        resources: {
          connect: resources
            .filter((r) => r.siteId === sites[1].id)
            .map((r) => ({ id: r.id })),
        },
        priority: 100,
        enabled: true,
        effect: 'ALLOW',
      },
    }),
  ]);

  console.log(`✅ Created ${policies.length} policies`);

  console.log('');
  console.log('✨ Database seeding completed!');
  console.log('');
  console.log('Credentials:');
  console.log(`  Admin Email: ${adminEmail}`);
  console.log(`  Admin Password: ${adminPassword}`);
  console.log(`  User Email: user@eha.local`);
  console.log(`  User Password: user-password`);
  console.log('');
  console.log('Next steps:');
  console.log('  1. Set DATABASE_URL in .env');
  console.log('  2. Run: npm run db:migrate');
  console.log('  3. Run: npm run db:seed');
  console.log('  4. Start server: npm run dev');
}

main()
  .catch((err) => {
    console.error('Seed script failed:', err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
