const axios = require('axios');

async function testAPI() {
  try {
    console.log('Testing API call to get teacher students...\n');
    
    // First, login to get token
    const loginResponse = await axios.post('http://localhost:3001/api/auth/login', {
      email: 'teacher@example.com',
      password: 'password123'
    });
    
    const token = loginResponse.data.token;
    console.log('✅ Logged in successfully\n');
    
    // Get the user info
    const user = loginResponse.data.user;
    console.log(`User ID: ${user.id}`);
    console.log(`User Name: ${user.name}\n`);
    
    // Test the API endpoint
    const studentsResponse = await axios.get(`http://localhost:3001/api/teachers/${user.id}/students`, {
      headers: {
        Authorization: `Bearer ${token}`
      }
    });
    
    console.log('✅ API call successful!');
    console.log(`Found ${studentsResponse.data.data.length} students:`);
    
    studentsResponse.data.data.forEach(student => {
      console.log(`  - ${student.user.name} (Subject: ${student.subject})`);
    });
    
  } catch (error) {
    console.error('❌ Error:', error.response?.data || error.message);
    if (error.response?.status === 404) {
      console.error('\n⚠️  Backend server might not be running or route not found');
    }
  }
}

testAPI();








