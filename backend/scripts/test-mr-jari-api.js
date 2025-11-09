const axios = require('axios');

async function testAPI() {
  try {
    console.log('🔍 Testing API for Mr jari...\n');
    
    // Login as Mr jari (assuming his email is jari@example.com based on the admin panel)
    const loginResponse = await axios.post('http://localhost:4000/api/auth/login', {
      email: 'jari@example.com',
      password: 'password123'
    });
    
    const token = loginResponse.data.accessToken;
    const user = loginResponse.data.user;
    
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
    
    if (response.data.data.length > 0) {
      console.log('✅ SUCCESS! Students are now visible!');
    } else {
      console.log('❌ Still no students found');
    }
    
  } catch (error) {
    console.error('❌ Error:', error.message);
    if (error.response) {
      console.error('Response Status:', error.response.status);
      console.error('Response Data:', error.response.data);
    }
  }
}

testAPI();








