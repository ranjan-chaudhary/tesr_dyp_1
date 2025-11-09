const axios = require('axios');

async function testEndpoint() {
  try {
    console.log('🔍 Testing API endpoint...\n');
    
    // Login to get token
    const loginResponse = await axios.post('http://localhost:4000/api/auth/login', {
      email: 'teacher@example.com',
      password: 'password123'
    });
    
    console.log('Login Response:', JSON.stringify(loginResponse.data, null, 2));
    
    const token = loginResponse.data.accessToken || loginResponse.data.data?.token || loginResponse.data.token;
    const user = loginResponse.data.user || loginResponse.data.data?.user;
    
    console.log(`✅ Logged in as: ${user.name} (ID: ${user.id})\n`);
    
    // Call the API endpoint
    const response = await axios.get(`http://localhost:4000/api/teachers/${user.id}/students`, {
      headers: {
        Authorization: `Bearer ${token}`
      }
    });
    
    console.log(`✅ API Response Status: ${response.status}`);
    console.log(`✅ Found ${response.data.data.length} students:\n`);
    
    response.data.data.forEach((student, index) => {
      console.log(`  ${index + 1}. ${student.user.name}`);
      console.log(`     Subject: ${student.subject}`);
      console.log(`     Grade: ${student.grade}`);
      console.log(`     Roll No: ${student.rollNo}`);
      console.log('');
    });
    
    // Check if Ranjan is in the results
    const ranjanInResults = response.data.data.some(s => s.user.name === 'Ranjan');
    console.log(`✅ Ranjan in results: ${ranjanInResults ? 'YES ✅' : 'NO ❌'}`);
    
  } catch (error) {
    console.error('❌ Error:', error.message);
    if (error.response) {
      console.error('Response Status:', error.response.status);
      console.error('Response Data:', error.response.data);
    }
    if (error.code === 'ECONNREFUSED') {
      console.error('\n⚠️  Backend server is not running on port 4000');
      console.error('Please start the server with: npm start');
    }
  }
}

testEndpoint();

