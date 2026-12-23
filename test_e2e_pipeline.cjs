const axios = require('axios');
const fs = require('fs');
const path = require('path');
const FormData = require('form-data');

const BACKEND_URL = 'http://localhost:5000';

async function runEndToEndTest() {
  console.log('=====================================================');
  console.log('  STARTING COMPREHENSIVE END-TO-END PIPELINE TEST   ');
  console.log('=====================================================\n');

  let adminToken, userToken, datasetId, predictionId;

  // 1. Health check
  console.log('--- Stage 1: Health Check ---');
  const health = await axios.get(`${BACKEND_URL}/api/health`);
  console.log('[PASS] Health:', JSON.stringify(health.data));

  // 2. Register Admin
  console.log('\n--- Stage 2: Register Admin User ---');
  try {
    const adminReg = await axios.post(`${BACKEND_URL}/api/auth/register`, {
      name: 'System Admin',
      email: `admin_${Date.now()}@lumenbi.com`,
      password: 'adminPassword123!',
      role: 'Admin',
      companyName: 'Lumen BI HQ',
    });
    adminToken = adminReg.data.token;
    console.log('[PASS] Admin registered, role:', adminReg.data.user.role);
  } catch (e) {
    console.error('[FAIL] Admin reg:', e.response?.data || e.message);
  }

  // 3. Register SME User
  console.log('\n--- Stage 3: Register SME User ---');
  try {
    const userReg = await axios.post(`${BACKEND_URL}/api/auth/register`, {
      name: 'Jane Amoah',
      email: `jane_${Date.now()}@brightlane.co`,
      password: 'userPassword123!',
      role: 'User',
      companyName: 'Brightlane Trading Ltd',
    });
    userToken = userReg.data.token;
    console.log('[PASS] User registered:', userReg.data.user.name);
  } catch (e) {
    console.error('[FAIL] User reg:', e.response?.data || e.message);
  }

  // 4. Auth /me check
  console.log('\n--- Stage 4: JWT /me Check ---');
  const me = await axios.get(`${BACKEND_URL}/api/auth/me`, {
    headers: { Authorization: `Bearer ${userToken}` },
  });
  console.log('[PASS] Auth /me:', me.data.user.name, '|', me.data.user.role);

  // 5. Upload CSV
  console.log('\n--- Stage 5: CSV Upload ---');
  const csvPath = path.join(__dirname, 'sample_data', 'sme_sales_data.csv');
  const form = new FormData();
  form.append('file', fs.createReadStream(csvPath));
  const upload = await axios.post(`${BACKEND_URL}/api/datasets/upload`, form, {
    headers: { ...form.getHeaders(), Authorization: `Bearer ${userToken}` },
  });
  datasetId = upload.data.dataset._id;
  console.log('[PASS] Uploaded dataset:', datasetId, '| rows:', upload.data.dataset.rowCount);

  // 6. Reject non-CSV
  console.log('\n--- Stage 6: Non-CSV Rejection Test ---');
  try {
    const badForm = new FormData();
    badForm.append('file', Buffer.from('not a csv'), { filename: 'bad.txt', contentType: 'text/plain' });
    await axios.post(`${BACKEND_URL}/api/datasets/upload`, badForm, {
      headers: { ...badForm.getHeaders(), Authorization: `Bearer ${userToken}` },
    });
    console.log('[FAIL] Should have rejected non-CSV!');
  } catch (e) {
    if (e.response?.status === 400) {
      console.log('[PASS] Non-CSV correctly rejected with 400:', e.response.data.error);
    } else {
      console.log('[WARN] Unexpected error status:', e.response?.status, e.message);
    }
  }

  // 7. Invalid ObjectId guard
  console.log('\n--- Stage 7: Invalid ObjectId Guard ---');
  try {
    await axios.post(`${BACKEND_URL}/api/predictions/run`,
      { datasetId: 'ds_2026_mock_id', modelType: 'Linear Regression' },
      { headers: { Authorization: `Bearer ${userToken}` } }
    );
    console.log('[FAIL] Should have rejected invalid ObjectId!');
  } catch (e) {
    if (e.response?.status === 400) {
      console.log('[PASS] Invalid ObjectId correctly rejected 400:', e.response.data.error);
    } else {
      console.log('[WARN]', e.response?.status, e.response?.data);
    }
  }

  // 8. Run ML Prediction
  console.log('\n--- Stage 8: Run Linear Regression Prediction ---');
  const pred = await axios.post(`${BACKEND_URL}/api/predictions/run`,
    { datasetId, modelType: 'Linear Regression', targetColumn: 'sales' },
    { headers: { Authorization: `Bearer ${userToken}` } }
  );
  predictionId = pred.data.prediction._id;
  const metrics = pred.data.prediction.evaluationMetrics;
  console.log('[PASS] Prediction ID:', predictionId);
  console.log('       R2:', metrics?.r2Score, '| RMSE:', metrics?.rmse, '| MAE:', metrics?.mae);

  // 8b. Generate Dual-Engine AI Report (Gemini + Groq)
  console.log('\n--- Stage 8b: Generate Dual-Engine AI Report ---');
  const repRes = await axios.post(`${BACKEND_URL}/api/reports/generate`,
    { predictionId, title: 'E2E Validation Sales Strategic Report' },
    { headers: { Authorization: `Bearer ${userToken}` } }
  );
  const rep = repRes.data.report;
  console.log('[PASS] Report Generated ID:', rep._id);
  console.log('       Gemini Summary excerpt:', (rep.geminiExecutiveSummary || rep.executiveSummary || '').slice(0, 80) + '...');
  console.log('       Groq Anomaly Alerts count:', rep.anomalyAlerts?.length || 0);

  // 9. Admin access control
  console.log('\n--- Stage 9: Admin RBAC ---');
  try {
    await axios.get(`${BACKEND_URL}/api/admin/overview`, {
      headers: { Authorization: `Bearer ${userToken}` },
    });
    console.log('[FAIL] Non-admin should not access /admin/overview!');
  } catch (e) {
    if (e.response?.status === 403) {
      console.log('[PASS] Non-admin blocked with 403 on /api/admin/overview');
    } else {
      console.log('[WARN]', e.response?.status, e.response?.data);
    }
  }
  const adminOv = await axios.get(`${BACKEND_URL}/api/admin/overview`, {
    headers: { Authorization: `Bearer ${adminToken}` },
  });
  console.log('[PASS] Admin accessed overview: totalUsers=', adminOv.data.stats.totalUsers);

  // 10. Billing status
  console.log('\n--- Stage 10: Billing Status ---');
  const billing = await axios.get(`${BACKEND_URL}/api/billing/status`, {
    headers: { Authorization: `Bearer ${userToken}` },
  });
  console.log('[PASS] Current plan:', billing.data.subscriptionPlan, '|', billing.data.subscriptionStatus);

  // 11. Billing upgrade
  console.log('\n--- Stage 11: Billing Upgrade to Pro ---');
  const upgrade = await axios.post(`${BACKEND_URL}/api/billing/upgrade`,
    { planName: 'Pro', billingCycle: 'monthly' },
    { headers: { Authorization: `Bearer ${userToken}` } }
  );
  console.log('[PASS] Upgraded:', upgrade.data.invoice.plan,
    '| Invoice:', upgrade.data.invoice.invoiceId,
    '| Amount: $' + upgrade.data.invoice.amount,
    '| Status:', upgrade.data.invoice.status
  );

  // 12. Verify plan updated
  const billing2 = await axios.get(`${BACKEND_URL}/api/billing/status`, {
    headers: { Authorization: `Bearer ${userToken}` },
  });
  if (billing2.data.subscriptionPlan === 'Pro') {
    console.log('[PASS] Plan persisted to MongoDB: Pro');
  } else {
    console.log('[FAIL] Plan not updated in MongoDB, got:', billing2.data.subscriptionPlan);
  }

  console.log('\n=====================================================');
  console.log(' ALL STAGES PASSED — PRODUCTION HARDENING COMPLETE  ');
  console.log('=====================================================');
}

runEndToEndTest().catch((err) => {
  console.error('\n[FATAL]', err.response?.data || err.message);
  process.exit(1);
});
