// Test authentication and attendance API
const axios = require('axios');

async function testWithAuth() {
  try {
    console.log('🔐 Testing authentication and attendance API...\n');

    // Step 1: Login as Mr jari to get a token
    console.log('1️⃣ Logging in as Mr jari...');
    const loginResponse = await axios.post('http://localhost:4000/api/auth/login', {
      email: 'jari@example.com',
      password: 'password123' // Default password
    });

    console.log('Login response:', JSON.stringify(loginResponse.data, null, 2));
    
    if (!loginResponse.data.success) {
      console.log('❌ Login failed:', loginResponse.data.message);
      return;
    }

    const token = loginResponse.data.data?.accessToken || loginResponse.data.accessToken;
    if (!token) {
      console.log('❌ No token in response');
      return;
    }
    console.log('✅ Login successful, got token');

    // Step 2: Test attendance API with authentication
    console.log('\n2️⃣ Testing GET /api/attendance with auth...');
    const attendanceResponse = await axios.get('http://localhost:4000/api/attendance', {
      headers: {
        'Authorization': `Bearer ${token}`
      }
    });

    console.log(`✅ Found ${attendanceResponse.data.data.length} attendance records`);
    
    if (attendanceResponse.data.data.length > 0) {
      console.log('📋 Sample record:');
      const sample = attendanceResponse.data.data[0];
      console.log(`   Student: ${sample.Student?.user?.name || 'Unknown'}`);
      console.log(`   Marked By: ${sample.markedBy}`);
      console.log(`   Present: ${sample.present}`);
      console.log(`   Date: ${sample.date}`);
    }

    // Step 3: Test teacher-specific attendance
    console.log('\n3️⃣ Testing teacher-specific attendance...');
    const teacherAttendanceResponse = await axios.get('http://localhost:4000/api/attendance?teacherId=cmh80xrfk0000vutg5plkwf2a', {
      headers: {
        'Authorization': `Bearer ${token}`
      }
    });

    console.log(`✅ Found ${teacherAttendanceResponse.data.data.length} records for Mr jari`);
    
    if (teacherAttendanceResponse.data.data.length > 0) {
      console.log('📋 Mr jari\'s records:');
      teacherAttendanceResponse.data.data.slice(0, 3).forEach((record, index) => {
        console.log(`   ${index + 1}. ${record.Student?.user?.name || 'Unknown'} - ${record.present ? 'Present' : 'Absent'} (${record.date})`);
      });
    }

  } catch (error) {
    console.error('❌ Error:', error.response?.data || error.message);
    
    if (error.response?.status === 401) {
      console.log('\n💡 This suggests an authentication issue. Check:');
      console.log('   - Is the teacher logged in?');
      console.log('   - Is the token valid?');
      console.log('   - Is the token being sent in the request?');
    }
  }
}

testWithAuth();
