const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

async function checkAndFix() {
  try {
    console.log('🔍 Checking teachers and students...\n');
    
    // Get all teachers
    const teachers = await prisma.teacher.findMany({
      include: { user: true }
    });

    console.log('📋 Teachers:');
    for (const teacher of teachers) {
      console.log(`  - ${teacher.user.name} (Dept: ${teacher.department})`);
    }

    // Get all students
    const students = await prisma.student.findMany({
      include: { user: true }
    });

    console.log('\n📋 Students:');
    for (const student of students) {
      console.log(`  - ${student.user.name} (Subject: ${student.subject})`);
    }

    // Find Mr jari
    const mrJari = teachers.find(t => t.user.name === 'Mr jari');
    
    if (mrJari && mrJari.department === 'Computer Science') {
      console.log(`\n🔧 Updating Mr jari's department from Computer Science to Mathematics...`);
      
      await prisma.teacher.update({
        where: { id: mrJari.id },
        data: { department: 'Mathematics' }
      });
      
      console.log('✅ Updated successfully!\n');
    }

    // Verify the fix
    const updatedMrJari = await prisma.teacher.findUnique({
      where: { id: mrJari.id },
      include: { user: true }
    });

    console.log('📋 Updated Mr jari:');
    console.log(`  - ${updatedMrJari.user.name} (Dept: ${updatedMrJari.department})\n`);

    // Test the query for Mr jari
    console.log('🔍 Testing query for Mr jari...');
    
    const whereClause = updatedMrJari.department 
      ? {
          subject: updatedMrJari.department,
          user: {
            role: "STUDENT"
          }
        }
      : {
          user: {
            role: "STUDENT"
          }
        };

    const matchingStudents = await prisma.student.findMany({
      where: whereClause,
      include: { user: true }
    });

    console.log(`✅ Mr jari should now see ${matchingStudents.length} students:`);
    for (const student of matchingStudents) {
      console.log(`  - ${student.user.name}`);
    }

  } catch (error) {
    console.error('❌ Error:', error);
  } finally {
    await prisma.$disconnect();
  }
}

checkAndFix();








