// Test script to verify kousick's fee alerts API
const axios = require('axios');

const BASE_URL = 'http://localhost:5000/api';

async function testKousickAlerts() {
  try {
    console.log('🔍 Testing kousick\'s fee alerts API...\n');

    // First, let's login as kousick to get a token
    console.log('1. Logging in as kousick...');
    const loginResponse = await axios.post(`${BASE_URL}/auth/login`, {
      email: 'kousick@gmail.com',
      password: 'password123' // Assuming this is the password
    });

    if (!loginResponse.data.success) {
      console.log('❌ Login failed:', loginResponse.data.message);
      return;
    }

    const token = loginResponse.data.data.accessToken;
    console.log('✅ Login successful');

    // Now test the fee alerts endpoint
    console.log('\n2. Getting fee alerts...');
    const alertsResponse = await axios.get(`${BASE_URL}/fees/alerts/my`, {
      headers: {
        'Authorization': `Bearer ${token}`
      },
      params: { daysAhead: 7 }
    });

    console.log('Fee alerts response:', JSON.stringify(alertsResponse.data, null, 2));

    if (alertsResponse.data.success && alertsResponse.data.data.length > 0) {
      console.log('\n✅ Fee alerts found!');
      alertsResponse.data.data.forEach((alert, index) => {
        console.log(`\nAlert ${index + 1}:`);
        console.log('  Type:', alert.alertType);
        console.log('  Message:', alert.message);
        console.log('  Amount:', alert.amount);
        console.log('  Due Date:', alert.dueDate);
        console.log('  Fee Title:', alert.allocation?.fee?.title);
      });
    } else {
      console.log('\n❌ No fee alerts found');
    }

  } catch (error) {
    console.error('❌ Error:', error.response?.data || error.message);
  }
}

testKousickAlerts();








