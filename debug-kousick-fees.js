// Debug script to check kousick's fee allocation
const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

async function debugKousickFees() {
  try {
    console.log('🔍 Debugging kousick\'s fee allocation...\n');

    // 1. Find kousick user
    const kousickUser = await prisma.user.findFirst({
      where: { 
        OR: [
          { name: { contains: 'kousick', mode: 'insensitive' } },
          { email: { contains: 'kousick', mode: 'insensitive' } }
        ]
      }
    });

    if (!kousickUser) {
      console.log('❌ User kousick not found');
      return;
    }

    console.log('👤 Found kousick user:');
    console.log('   User ID:', kousickUser.id);
    console.log('   Name:', kousickUser.name);
    console.log('   Email:', kousickUser.email);
    console.log('   Role:', kousickUser.role);

    // 2. Find kousick student record
    const kousickStudent = await prisma.student.findUnique({
      where: { userId: kousickUser.id },
      include: { user: true }
    });

    if (!kousickStudent) {
      console.log('❌ Student record not found for kousick');
      return;
    }

    console.log('\n🎓 Found kousick student record:');
    console.log('   Student ID:', kousickStudent.id);
    console.log('   Name:', kousickStudent.name);
    console.log('   Roll No:', kousickStudent.rollNo);
    console.log('   Grade:', kousickStudent.grade);

    // 3. Check fee allocations
    const feeAllocations = await prisma.feeAllocation.findMany({
      where: { studentId: kousickStudent.id },
      include: { 
        fee: true,
        payments: true,
        FeeAlert: true
      }
    });

    console.log('\n💰 Fee allocations for kousick:');
    console.log('   Count:', feeAllocations.length);
    
    feeAllocations.forEach((allocation, index) => {
      console.log(`\n   Allocation ${index + 1}:`);
      console.log('     ID:', allocation.id);
      console.log('     Fee:', allocation.fee.title);
      console.log('     Amount:', allocation.totalAmount);
      console.log('     Due Date:', allocation.dueDate);
      console.log('     Status:', allocation.status);
      console.log('     Payments:', allocation.payments.length);
      console.log('     Alerts:', allocation.FeeAlert.length);
    });

    // 4. Check fee alerts
    const feeAlerts = await prisma.feeAlert.findMany({
      where: { studentId: kousickStudent.id },
      include: { allocation: { include: { fee: true } } }
    });

    console.log('\n🚨 Fee alerts for kousick:');
    console.log('   Count:', feeAlerts.length);
    
    feeAlerts.forEach((alert, index) => {
      console.log(`\n   Alert ${index + 1}:`);
      console.log('     ID:', alert.id);
      console.log('     Type:', alert.alertType);
      console.log('     Message:', alert.message);
      console.log('     Amount:', alert.amount);
      console.log('     Due Date:', alert.dueDate);
      console.log('     Acknowledged:', alert.acknowledged);
    });

    // 5. Check all fee structures
    const feeStructures = await prisma.fee.findMany();
    console.log('\n📋 All fee structures:');
    console.log('   Count:', feeStructures.length);
    
    feeStructures.forEach((fee, index) => {
      console.log(`\n   Fee ${index + 1}:`);
      console.log('     ID:', fee.id);
      console.log('     Title:', fee.title);
      console.log('     Amount:', fee.totalAmount);
      console.log('     Academic Year:', fee.academicYear);
    });

  } catch (error) {
    console.error('❌ Error:', error);
  } finally {
    await prisma.$disconnect();
  }
}

debugKousickFees();








