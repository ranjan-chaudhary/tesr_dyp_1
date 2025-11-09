// Check users in the database
const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

async function checkUsers() {
  try {
    console.log('👥 Checking users in database...\n');

    // Get all users
    const users = await prisma.user.findMany();

    console.log(`📊 Total users: ${users.length}\n`);

    users.forEach((user, index) => {
      console.log(`${index + 1}. User ID: ${user.id}`);
      console.log(`   Email: ${user.email}`);
      console.log(`   Name: ${user.name}`);
      console.log(`   Role: ${user.role}`);
      console.log(`   Student: ${user.Student ? 'Yes' : 'No'}`);
      console.log(`   Teacher: ${user.Teacher ? 'Yes' : 'No'}`);
      console.log('---');
    });

    // Find Mr jari specifically
    const mrJari = users.find(user => 
      user.name && user.name.toLowerCase().includes('jari')
    );

    if (mrJari) {
      console.log('\n👤 Found Mr jari:');
      console.log(`   User ID: ${mrJari.id}`);
      console.log(`   Email: ${mrJari.email}`);
      console.log(`   Name: ${mrJari.name}`);
      console.log(`   Role: ${mrJari.role}`);
    } else {
      console.log('\n❌ Mr jari not found in users');
    }

  } catch (error) {
    console.error('❌ Error:', error);
  } finally {
    await prisma.$disconnect();
  }
}

checkUsers();
