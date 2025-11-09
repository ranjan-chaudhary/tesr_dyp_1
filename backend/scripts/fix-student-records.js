const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

async function fixStudentRecords() {
  try {
    console.log('🔍 Checking for users with STUDENT role but no Student record...');

    // Find all users with STUDENT role
    const studentUsers = await prisma.user.findMany({
      where: { role: 'STUDENT' }
    });

    console.log(`Found ${studentUsers.length} users with STUDENT role`);

    for (const user of studentUsers) {
      // Check if they have a Student record
      const studentRecord = await prisma.student.findUnique({
        where: { userId: user.id }
      });

      if (!studentRecord) {
        console.log(`⚠️  User ${user.email} (${user.id}) has STUDENT role but no Student record. Creating...`);
        
        // Create Student record
        await prisma.student.create({
          data: {
            userId: user.id,
            name: user.name || 'Student',
            rollNo: `STU${Date.now().toString().slice(-4)}`,
            grade: '10A',
            subject: 'General'
          }
        });
        
        console.log(`✅ Created Student record for ${user.email}`);
      } else {
        console.log(`✅ User ${user.email} already has Student record`);
      }
    }

    console.log('\n🎉 Student records check completed!');

  } catch (error) {
    console.error('❌ Error fixing student records:', error);
  } finally {
    await prisma.$disconnect();
  }
}

fixStudentRecords();
