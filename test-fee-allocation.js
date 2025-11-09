// Test script to verify fee allocation
const axios = require('axios');

const BASE_URL = 'http://localhost:5000/api';

async function testFeeAllocation() {
  try {
    console.log('Testing fee allocation...');
    
    // First, let's check if we can get fee structures
    console.log('\n1. Getting fee structures...');
    const feesResponse = await axios.get(`${BASE_URL}/fees`);
    console.log('Fee structures:', feesResponse.data);
    
    // Check if we can get students
    console.log('\n2. Getting students...');
    const studentsResponse = await axios.get(`${BASE_URL}/students`);
    console.log('Students:', studentsResponse.data);
    
    // If we have both, try to allocate a fee
    if (feesResponse.data.success && feesResponse.data.data.length > 0 && 
        studentsResponse.data.success && studentsResponse.data.data.length > 0) {
      
      const fee = feesResponse.data.data[0];
      const student = studentsResponse.data.data[0];
      
      console.log('\n3. Allocating fee to student...');
      console.log('Fee:', fee.title);
      console.log('Student:', student.name);
      
      const allocationData = {
        studentId: student.id,
        feeId: fee.id,
        totalAmount: fee.totalAmount,
        dueDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(), // 7 days from now
        installments: 1,
        notes: 'Test allocation'
      };
      
      const allocationResponse = await axios.post(`${BASE_URL}/fees/allocate`, allocationData);
      console.log('Allocation result:', allocationResponse.data);
      
      // Check if alerts were created
      console.log('\n4. Checking fee alerts...');
      const alertsResponse = await axios.get(`${BASE_URL}/fees/alerts/my`);
      console.log('Student alerts:', alertsResponse.data);
      
    } else {
      console.log('No fee structures or students found. Please create them first.');
    }
    
  } catch (error) {
    console.error('Error:', error.response?.data || error.message);
  }
}

testFeeAllocation();








