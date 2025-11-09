const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcrypt');

const prisma = new PrismaClient();

async function createUsers() {
  try {
    console.log('Creating users...');

    // Create Admin user
    const existingAdmin = await prisma.user.findFirst({
      where: { email: 'admin@example.com' }
    });

    if (!existingAdmin) {
      const adminPasswordHash = await bcrypt.hash('password123', 10);
      const adminUser = await prisma.user.create({
        data: {
          email: 'admin@example.com',
          passwordHash: adminPasswordHash,
          name: 'Admin User',
          role: 'ADMIN'
        }
      });
      console.log('✅ Admin user created:', {
        id: adminUser.id,
        email: adminUser.email,
        role: adminUser.role
      });
    } else {
      console.log('✅ Admin user already exists');
    }

    // Create Teacher user
    const existingTeacher = await prisma.user.findFirst({
      where: { email: 'teacher@example.com' }
    });

    if (!existingTeacher) {
      const teacherPasswordHash = await bcrypt.hash('password123', 10);
      const teacherUser = await prisma.user.create({
        data: {
          email: 'teacher@example.com',
          passwordHash: teacherPasswordHash,
          name: 'Teacher User',
          role: 'TEACHER'
        }
      });

      // Create Teacher profile
      await prisma.teacher.create({
        data: {
          userId: teacherUser.id,
          department: 'Mathematics'
        }
      });

      console.log('✅ Teacher user created:', {
        id: teacherUser.id,
        email: teacherUser.email,
        role: teacherUser.role
      });
    } else {
      console.log('✅ Teacher user already exists');
    }

    // Create Student user
    const existingStudent = await prisma.user.findFirst({
      where: { email: 'student@example.com' }
    });

    if (!existingStudent) {
      const studentPasswordHash = await bcrypt.hash('password123', 10);
      const studentUser = await prisma.user.create({
        data: {
          email: 'student@example.com',
          passwordHash: studentPasswordHash,
          name: 'Student User',
          role: 'STUDENT'
        }
      });

      // Create Student profile
      await prisma.student.create({
        data: {
          userId: studentUser.id,
          rollNo: 'STU001',
          grade: '10A',
          subject: 'Mathematics'
        }
      });

      console.log('✅ Student user created:', {
        id: studentUser.id,
        email: studentUser.email,
        role: studentUser.role
      });
    } else {
      console.log('✅ Student user already exists');
    }

    console.log('\n🎉 All users created successfully!');
    console.log('\n📋 Login Credentials:');
    console.log('Admin:  admin@example.com    / password123');
    console.log('Teacher: teacher@example.com / password123');
    console.log('Student: student@example.com / password123');

  } catch (error) {
    console.error('❌ Error creating users:', error);
  } finally {
    await prisma.$disconnect();
  }
}

createUsers();

