const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

async function fixTeacherRecords() {
  try {
    console.log('🔍 Checking for users with TEACHER role but no Teacher record...');

    // Find all users with TEACHER role
    const teacherUsers = await prisma.user.findMany({
      where: { role: 'TEACHER' }
    });

    console.log(`Found ${teacherUsers.length} users with TEACHER role`);

    for (const user of teacherUsers) {
      // Check if they have a Teacher record
      const teacherRecord = await prisma.teacher.findUnique({
        where: { userId: user.id }
      });

      if (!teacherRecord) {
        console.log(`⚠️  User ${user.email} (${user.id}) has TEACHER role but no Teacher record. Creating...`);
        
        // Create Teacher record
        await prisma.teacher.create({
          data: {
            userId: user.id,
            name: user.name || 'Teacher',
            department: 'General'
          }
        });
        
        console.log(`✅ Created Teacher record for ${user.email}`);
      } else {
        console.log(`✅ User ${user.email} already has Teacher record`);
      }
    }

    console.log('\n🎉 Teacher records check completed!');

  } catch (error) {
    console.error('❌ Error fixing teacher records:', error);
  } finally {
    await prisma.$disconnect();
  }
}

fixTeacherRecords();
