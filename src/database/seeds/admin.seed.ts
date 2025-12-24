import * as bcrypt from 'bcrypt';
import { drizzle } from 'drizzle-orm/postgres-js';
import postgres from 'postgres';

import { permissions, rolePermissions, roles, users } from '../schema';

async function seed() {
  const connectionString = process.env.DATABASE_URL;

  if (!connectionString) {
    throw new Error('DATABASE_URL is not defined');
  }

  const client = postgres(connectionString);
  const db = drizzle(client);

  console.log('🌱 Starting seed...');

  try {
    // Cria permissions
    console.log('Creating permissions...');
    const permissionsList = [
      { name: 'users:read', description: 'Can read users' },
      { name: 'users:write', description: 'Can create/update users' },
      { name: 'users:delete', description: 'Can delete users' },
      { name: 'roles:manage', description: 'Can manage roles' },
      { name: 'permissions:manage', description: 'Can manage permissions' },
    ];

    const createdPermissions = await db
      .insert(permissions)
      .values(permissionsList)
      .onConflictDoNothing()
      .returning();

    // Cria roles
    console.log('Creating roles...');
    const rolesList = [
      { name: 'admin', description: 'Administrator with full access' },
      { name: 'user', description: 'Regular user with limited access' },
    ];

    const createdRoles = await db
      .insert(roles)
      .values(rolesList)
      .onConflictDoNothing()
      .returning();

    const adminRole = createdRoles.find((r) => r.name === 'admin');

    // Associa todas as permissions ao admin
    if (adminRole && createdPermissions.length > 0) {
      console.log('Associating permissions to admin role...');
      await db
        .insert(rolePermissions)
        .values(
          createdPermissions.map((perm) => ({
            roleId: adminRole.id,
            permissionId: perm.id,
          })),
        )
        .onConflictDoNothing();
    }

    // Cria usuário admin
    if (adminRole) {
      console.log('Creating admin user...');
      const hashedPassword = await bcrypt.hash('Admin@123456', 10);

      await db
        .insert(users)
        .values({
          email: 'admin@example.com',
          password: hashedPassword,
          name: 'Admin',
          roleId: adminRole.id,
          isActive: true,
        })
        .onConflictDoNothing();
    }

    console.log('✅ Seed completed successfully!');
    console.log('📧 Admin email: admin@example.com');
    console.log('🔑 Admin password: Admin@123456');
  } catch (error) {
    console.error('❌ Seed failed:', error);
    throw error;
  } finally {
    await client.end();
  }
}

void seed();
