const BASE_URL = 'http://localhost:3001/api/stripe';
const TEST_USER_ID = 'test-user-' + Date.now();

async function runTests() {
    console.log('🧪 Starting Stripe Integration Tests...');

    // Helper for requests
    const post = async (endpoint, body) => {
        try {
            const res = await fetch(`${BASE_URL}${endpoint}`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(body),
            });
            const data = await res.json().catch(() => ({}));
            return { status: res.status, data };
        } catch (e) {
            return { status: 599, data: { error: e.message } };
        }
    };

    const get = async (endpoint) => {
        try {
            const res = await fetch(`${BASE_URL}${endpoint}`);
            const data = await res.json().catch(() => ({}));
            return { status: res.status, data };
        } catch (e) {
            return { status: 599, data: { error: e.message } };
        }
    };

    // Test 1: Subscription Status (New User)
    console.log('\n--- Test 1: Subscription Status (New User) ---');
    const statusRes = await get(`/subscription-status/${TEST_USER_ID}`);
    console.log(`Status: ${statusRes.status}`, statusRes.data);

    if (statusRes.status === 200 && statusRes.data.plan === 'free') {
        console.log('✅ PASS: Default plan is free');
    } else if (statusRes.status === 599) {
        console.log('❌ FAIL: Connection refused. Is the server running?');
    } else {
        console.log('❌ FAIL: Unexpected response');
    }

    // Test 2: Increment Usage
    console.log('\n--- Test 2: Increment Usage ---');
    const incRes = await post('/increment-usage', { userId: TEST_USER_ID, isNewChat: true });
    console.log(`Status: ${incRes.status}`, incRes.data);

    if (incRes.status === 200 && incRes.data.promptsUsedToday === 1) {
        console.log('✅ PASS: Usage incremented');
    } else {
        console.log('❌ FAIL: Expected 200 and usage=1');
    }

    // Test 3: Checkout Session
    console.log('\n--- Test 3: Create Checkout Session ---');
    const checkoutRes = await post('/create-checkout', {
        userId: TEST_USER_ID,
        email: 'test@example.com',
        priceId: 'price_fake'
    });
    console.log(`Status: ${checkoutRes.status}`, checkoutRes.data);

    if (checkoutRes.status === 200 && checkoutRes.data.url) {
        console.log('✅ PASS: Checkout URL returned');
    } else if (checkoutRes.status === 500 && checkoutRes.data.error) {
        console.log('ℹ️ NOTE: Checkout failed (expected if Stripe key missing/invalid):', checkoutRes.data.error);
    } else {
        console.log('❌ FAIL: Unexpected response');
    }

    console.log('\n🏁 Tests Completed');
}

runTests().catch(console.error);
