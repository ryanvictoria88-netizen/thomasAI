import axios from 'axios';

async function verifyHealth() {
  const port = process.env.PORT || 3000;
  const baseUrl = `http://localhost:${port}`;
  
  console.log('--- Verifying System Health API ---');
  try {
    const response = await axios.get(`${baseUrl}/api/admin/health`);
    console.log('Status:', response.status);
    console.log('Data:', JSON.stringify(response.data, null, 2));
    
    if (response.data.overall) {
      console.log('✅ Health API returned overall status:', response.data.overall);
    } else {
      console.log('❌ Health API response missing overall status');
    }
  } catch (error) {
    console.error('❌ Health API verification failed:', (error as Error).message);
    if ((error as any).response) {
       console.error('Response Data:', (error as any).response.data);
    }
  }

  console.log('\n--- Verifying Admin Dashboard HTML ---');
  try {
    const response = await axios.get(`${baseUrl}/admin/dashboard`);
    console.log('Status:', response.status);
    if (response.data.includes('System Health Dashboard')) {
      console.log('✅ Admin Dashboard HTML verified');
    } else {
      console.log('❌ Admin Dashboard HTML missing title');
    }
  } catch (error) {
    console.error('❌ Admin Dashboard verification failed:', (error as Error).message);
  }
}

verifyHealth();
