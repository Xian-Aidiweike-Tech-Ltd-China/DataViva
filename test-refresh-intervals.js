// Test script to verify refresh intervals are working
const puppeteer = require('puppeteer');

async function testRefreshIntervals() {
  console.log('🚀 Starting refresh interval test...');
  
  const browser = await puppeteer.launch({ 
    headless: false,
    devtools: true,
    args: ['--no-sandbox', '--disable-setuid-sandbox']
  });
  
  const page = await browser.newPage();
  
  // Listen to console logs
  const logs = [];
  page.on('console', msg => {
    const text = msg.text();
    if (text.includes('Polling') || text.includes('refreshInterval') || text.includes('DataSourceManager')) {
      logs.push(`[${new Date().toISOString()}] ${text}`);
      console.log(`[${new Date().toISOString()}] ${text}`);
    }
  });
  
  try {
    console.log('📱 Navigating to dashboard...');
    await page.goto('http://localhost:3004/', { waitUntil: 'networkidle0' });
    
    console.log('⏱️ Waiting for polling to start (10 seconds)...');
    await page.waitForTimeout(10000);
    
    console.log('📊 Checking polling logs...');
    const pollingLogs = logs.filter(log => log.includes('Polling'));
    console.log(`Found ${pollingLogs.length} polling logs`);
    
    if (pollingLogs.length > 0) {
      console.log('✅ Refresh intervals are working!');
      console.log('Sample polling logs:');
      pollingLogs.slice(0, 5).forEach(log => console.log(log));
    } else {
      console.log('❌ No polling logs found - refresh intervals may not be working');
    }
    
  } catch (error) {
    console.error('❌ Test failed:', error);
  } finally {
    await browser.close();
  }
}

// Run the test
testRefreshIntervals().catch(console.error);
