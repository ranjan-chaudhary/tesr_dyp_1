const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

async function updateSubjects() {
  try {
    console.log('📝 Updating student subjects...\n');
    
    const result = await prisma.student.updateMany({
      where: { 
        OR: [
          { subject: 'All' },
          { subject: null }
        ]
      },
      data: { subject: 'Mathematics' }
    });

    console.log(`✅ Updated ${result.count} students!`);

    console.log('\n📋 Current students:');
    const students = await prisma.student.findMany({
      include: { user: true }
    });

    for (const student of students) {
      console.log(`  - ${student.user.name} (Subject: ${student.subject || 'NULL'})`);
    }

  } catch (error) {
    console.error('❌ Error:', error);
  } finally {
    await prisma.$disconnect();
  }
}

updateSubjects();








