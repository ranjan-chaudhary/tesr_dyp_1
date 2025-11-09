// Test script to debug attendance records
const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

async function debugAttendance() {
  try {
    console.log('🔍 Debugging attendance records...\n');

    // 1. Check all attendance records
    const allAttendance = await prisma.attendance.findMany({
      include: {
        Student: {
          include: {
            user: true
          }
        }
      },
      orderBy: {
        createdAt: 'desc'
      }
    });

    console.log(`📊 Total attendance records: ${allAttendance.length}`);
    
    if (allAttendance.length > 0) {
      console.log('\n📋 Recent attendance records:');
      allAttendance.slice(0, 5).forEach((record, index) => {
        console.log(`${index + 1}. ID: ${record.id}`);
        console.log(`   Student: ${record.Student?.user?.name || 'Unknown'}`);
        console.log(`   Date: ${record.date}`);
        console.log(`   Present: ${record.present}`);
        console.log(`   Marked By: ${record.markedBy}`);
        console.log(`   Created: ${record.createdAt}`);
        console.log('---');
      });
    }

    // 2. Check teachers
    const teachers = await prisma.teacher.findMany({
      include: {
        user: true
      }
    });

    console.log(`\n👨‍🏫 Total teachers: ${teachers.length}`);
    teachers.forEach((teacher, index) => {
      console.log(`${index + 1}. Teacher ID: ${teacher.id}`);
      console.log(`   User ID: ${teacher.userId}`);
      console.log(`   Name: ${teacher.user?.name || 'Unknown'}`);
      console.log('---');
    });

    // 3. Check if any attendance was marked by teachers
    const teacherAttendance = await prisma.attendance.findMany({
      where: {
        markedBy: {
          not: null
        }
      },
      include: {
        Student: {
          include: {
            user: true
          }
        }
      }
    });

    console.log(`\n✅ Attendance marked by teachers: ${teacherAttendance.length}`);
    
    if (teacherAttendance.length > 0) {
      console.log('\n📝 Teacher-marked attendance:');
      teacherAttendance.forEach((record, index) => {
        console.log(`${index + 1}. Student: ${record.Student?.user?.name || 'Unknown'}`);
        console.log(`   Marked By: ${record.markedBy}`);
        console.log(`   Date: ${record.date}`);
        console.log(`   Present: ${record.present}`);
        console.log('---');
      });
    }

    // 4. Check for specific teacher "Mr jari"
    const mrJariTeacher = await prisma.teacher.findFirst({
      where: {
        user: {
          name: {
            contains: 'jari',
            mode: 'insensitive'
          }
        }
      },
      include: {
        user: true
      }
    });

    if (mrJariTeacher) {
      console.log(`\n👤 Found Mr jari: ${mrJariTeacher.user?.name}`);
      console.log(`   Teacher ID: ${mrJariTeacher.id}`);
      console.log(`   User ID: ${mrJariTeacher.userId}`);

      // Check attendance marked by this teacher
      const jariAttendance = await prisma.attendance.findMany({
        where: {
          OR: [
            { markedBy: mrJariTeacher.id },
            { markedBy: mrJariTeacher.userId }
          ]
        },
        include: {
          Student: {
            include: {
              user: true
            }
          }
        }
      });

      console.log(`\n📚 Attendance marked by Mr jari: ${jariAttendance.length}`);
      jariAttendance.forEach((record, index) => {
        console.log(`${index + 1}. Student: ${record.Student?.user?.name || 'Unknown'}`);
        console.log(`   Date: ${record.date}`);
        console.log(`   Present: ${record.present}`);
        console.log('---');
      });
    } else {
      console.log('\n❌ Mr jari teacher not found');
    }

  } catch (error) {
    console.error('❌ Error:', error);
  } finally {
    await prisma.$disconnect();
  }
}

debugAttendance();





