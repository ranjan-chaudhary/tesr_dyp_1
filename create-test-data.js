// Test script to create test data for fee allocation
const axios = require('axios');

const BASE_URL = 'http://localhost:5000/api';

async function createTestData() {
  try {
    console.log('Creating test data for fee allocation...');
    
    // Create a fee structure
    console.log('\n1. Creating fee structure...');
    const feeData = {
      title: 'Grade 10 Standard Fee',
      description: 'Standard fee structure for Grade 10 students',
      academicYear: '2024-2025',
      totalAmount: 50000,
      breakdown: {
        tuition: 35000,
        library: 3000,
        laboratory: 5000,
        sports: 2000,
        transport: 3000,
        other: 2000
      }
    };
    
    const feeResponse = await axios.post(`${BASE_URL}/fees`, feeData);
    console.log('Fee structure created:', feeResponse.data);
    
    // Create a student
    console.log('\n2. Creating student...');
    const studentData = {
      email: 'teststudent@example.com',
      password: 'password123',
      name: 'Test Student',
      rollNumber: 'ST001',
      class: '10A',
      subject: 'Science',
      phone: '1234567890',
      address: 'Test Address',
      parentName: 'Test Parent',
      parentPhone: '0987654321',
      dateOfBirth: '2005-01-01'
    };
    
    const studentResponse = await axios.post(`${BASE_URL}/students`, studentData);
    console.log('Student created:', studentResponse.data);
    
    console.log('\nTest data created successfully!');
    console.log('You can now test fee allocation in the admin interface.');
    
  } catch (error) {
    console.error('Error:', error.response?.data || error.message);
  }
}

createTestData();








