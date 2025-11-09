// Test the attendance API directly
const axios = require('axios');

async function testAttendanceAPI() {
  try {
    console.log('🧪 Testing attendance API...\n');

    // Test 1: Get all attendance records
    console.log('1️⃣ Testing GET /api/attendance (all records)');
    const allResponse = await axios.get('http://localhost:4000/api/attendance');
    console.log(`✅ Found ${allResponse.data.data.length} attendance records`);
    
    if (allResponse.data.data.length > 0) {
      console.log('📋 Sample record:');
      const sample = allResponse.data.data[0];
      console.log(`   Student: ${sample.Student?.user?.name || 'Unknown'}`);
      console.log(`   Marked By: ${sample.markedBy}`);
      console.log(`   Present: ${sample.present}`);
      console.log(`   Date: ${sample.date}`);
    }

    // Test 2: Get attendance by teacher ID (Mr jari's user ID)
    console.log('\n2️⃣ Testing GET /api/attendance?teacherId=cmh80xrfk0000vutg5plkwf2a');
    const teacherResponse = await axios.get('http://localhost:4000/api/attendance?teacherId=cmh80xrfk0000vutg5plkwf2a');
    console.log(`✅ Found ${teacherResponse.data.data.length} records for Mr jari`);
    
    if (teacherResponse.data.data.length > 0) {
      console.log('📋 Mr jari\'s records:');
      teacherResponse.data.data.slice(0, 3).forEach((record, index) => {
        console.log(`   ${index + 1}. ${record.Student?.user?.name || 'Unknown'} - ${record.present ? 'Present' : 'Absent'} (${record.date})`);
      });
    }

    // Test 3: Get attendance by markedBy
    console.log('\n3️⃣ Testing GET /api/attendance?markedBy=cmh80xrfk0000vutg5plkwf2a');
    const markedByResponse = await axios.get('http://localhost:4000/api/attendance?markedBy=cmh80xrfk0000vutg5plkwf2a');
    console.log(`✅ Found ${markedByResponse.data.data.length} records marked by Mr jari`);

  } catch (error) {
    console.error('❌ Error testing API:', error.response?.data || error.message);
  }
}

testAttendanceAPI();
