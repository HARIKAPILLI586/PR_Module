const axios = require('axios');

async function testBackend() {
  try {
    console.log('Testing backend connection...');
    
    // Test health endpoint
    const healthResponse = await axios.get('http://localhost:5000/health');
    console.log('✅ Health check passed:', healthResponse.data);
    
    // Test auth endpoint (should return 401 for unauthenticated request)
    try {
      await axios.get('http://localhost:5000/api/v1/auth/profile');
    } catch (error) {
      if (error.response?.status === 401) {
        console.log('✅ Auth middleware working correctly');
      } else {
        console.log('❌ Unexpected auth response:', error.response?.status);
      }
    }
    
    console.log('\n🎉 Backend is running correctly!');
    console.log('You can now start your frontend application.');
    
  } catch (error) {
    console.error('❌ Backend test failed:', error.message);
    console.log('\nMake sure:');
    console.log('1. Backend is running on port 5000');
    console.log('2. Database is properly configured');
    console.log('3. All dependencies are installed');
  }
}

testBackend(); 