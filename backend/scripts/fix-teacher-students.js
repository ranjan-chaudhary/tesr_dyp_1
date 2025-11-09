const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

async function fixTeacherStudents() {
  try {
    console.log('🔍 Checking teachers and students...\n');

    // Get all teachers
    const teachers = await prisma.teacher.findMany({
      include: { user: true }
    });

    console.log(`Found ${teachers.length} teachers:`);
    for (const teacher of teachers) {
      console.log(`  - ${teacher.user.name || 'Unknown'} (Dept: ${teacher.department || 'NULL'})`);
    }

    console.log('\n🔍 Checking students...');
    
    // Get all students
    const students = await prisma.student.findMany({
      include: { user: true }
    });

    console.log(`Found ${students.length} students:`);
    for (const student of students) {
      console.log(`  - ${student.user.name || 'Unknown'} (Subject: ${student.subject || 'NULL'}, Grade: ${student.grade})`);
    }

    console.log('\n🔧 Setting missing subjects...');
    
    // Update students with Mathematics subject if they don't have one
    let updated = 0;
    for (const student of students) {
      if (!student.subject) {
        await prisma.student.update({
          where: { id: student.id },
          data: { subject: 'Mathematics' }
        });
        console.log(`  ✅ Updated ${student.user.name || student.id} - set subject to Mathematics`);
        updated++;
      }
    }

    console.log(`\n🎉 Updated ${updated} students!`);

    // Now test the teacher query
    console.log('\n🔍 Testing teacher query...');
    const testTeacher = teachers[0];
    if (testTeacher) {
      console.log(`Testing with teacher: ${testTeacher.user.name} (Dept: ${testTeacher.department || 'NULL'})`);
      
      const whereClause = testTeacher.department 
        ? {
            subject: testTeacher.department,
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

      console.log(`Found ${matchingStudents.length} students for this teacher`);
      for (const student of matchingStudents) {
        console.log(`  - ${student.user.name} (Subject: ${student.subject})`);
      }
    }

  } catch (error) {
    console.error('❌ Error:', error);
  } finally {
    await prisma.$disconnect();
  }
}

fixTeacherStudents();








