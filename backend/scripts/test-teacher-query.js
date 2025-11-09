const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

async function testQuery() {
  try {
    console.log('🔍 Finding Ranjan...\n');
    
    const ranjan = await prisma.student.findMany({
      where: { 
        OR: [
          { name: { contains: 'Ranjan' } },
          { user: { name: { contains: 'Ranjan' } } }
        ]
      },
      include: { user: true }
    });

    console.log(`Found ${ranjan.length} students named Ranjan:`);
    for (const s of ranjan) {
      console.log(`  Name: ${s.name}, User Name: ${s.user.name}, Subject: ${s.subject}, Grade: ${s.grade}`);
    }

    console.log('\n🔍 Finding Mathematics teachers...\n');
    
    const mathTeachers = await prisma.teacher.findMany({
      where: { department: 'Mathematics' },
      include: { user: true }
    });

    console.log(`Found ${mathTeachers.length} Mathematics teachers:`);
    for (const t of mathTeachers) {
      console.log(`  Name: ${t.user.name}, Dept: ${t.department}`);
    }

    if (mathTeachers.length > 0 && ranjan.length > 0) {
      console.log('\n🔍 Testing the query...\n');
      
      const teacher = mathTeachers[0];
      const student = ranjan[0];
      
      console.log(`Testing with teacher: ${teacher.user.name} (Dept: ${teacher.department})`);
      console.log(`Student: ${student.user.name} (Subject: ${student.subject})`);
      
      const whereClause = teacher.department 
        ? {
            subject: teacher.department,
            user: {
              role: "STUDENT"
            }
          }
        : {
            user: {
              role: "STUDENT"
            }
          };

      console.log(`\nWhere clause: ${JSON.stringify(whereClause, null, 2)}`);

      const matchingStudents = await prisma.student.findMany({
        where: whereClause,
        include: { user: true }
      });

      console.log(`\nFound ${matchingStudents.length} matching students:`);
      for (const s of matchingStudents) {
        console.log(`  - ${s.user.name} (Subject: ${s.subject})`);
      }

      const ranjanMatches = matchingStudents.filter(s => 
        s.user.name.toLowerCase().includes('ranjan')
      );
      
      console.log(`\nRanjan in results: ${ranjanMatches.length > 0 ? 'YES ✅' : 'NO ❌'}`);
    }

  } catch (error) {
    console.error('❌ Error:', error);
  } finally {
    await prisma.$disconnect();
  }
}

testQuery();

