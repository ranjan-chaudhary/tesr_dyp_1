const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

async function verifyFix() {
  try {
    console.log('🔍 Verifying the fix...\n');
    
    // Get all students
    const students = await prisma.student.findMany({
      include: { user: true }
    });

    console.log(`Total students in database: ${students.length}`);
    for (const student of students) {
      console.log(`  - ${student.user.name} (Subject: ${student.subject || 'NULL'}, Grade: ${student.grade})`);
    }

    // Get Mathematics teacher
    const mathTeacher = await prisma.teacher.findFirst({
      where: { department: 'Mathematics' },
      include: { user: true }
    });

    if (mathTeacher) {
      console.log(`\n✅ Mathematics Teacher: ${mathTeacher.user.name} (Dept: ${mathTeacher.department})`);
      
      // Test the exact query
      const whereClause = mathTeacher.department 
        ? {
            subject: mathTeacher.department,
            user: {
              role: "STUDENT"
            }
          }
        : {
            user: {
              role: "STUDENT"
            }
          };

      console.log(`\n🔍 Where clause: ${JSON.stringify(whereClause, null, 2)}`);

      const matchingStudents = await prisma.student.findMany({
        where: whereClause,
        include: { user: true }
      });

      console.log(`\n✅ Found ${matchingStudents.length} students for Mathematics teacher:`);
      for (const student of matchingStudents) {
        console.log(`  - ${student.user.name} (Subject: ${student.subject})`);
      }
    } else {
      console.log('\n❌ No Mathematics teacher found!');
    }

    // Check if Ranjan is in the results
    const ranjanInResults = students.filter(s => s.user.name === 'Ranjan').length > 0;
    console.log(`\n✅ Ranjan exists in database: ${ranjanInResults ? 'YES' : 'NO'}`);

  } catch (error) {
    console.error('❌ Error:', error);
  } finally {
    await prisma.$disconnect();
  }
}

verifyFix();








