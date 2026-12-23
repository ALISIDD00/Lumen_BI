const express = require('express');
const router = express.Router();
const User = require('../models/User');
const { verifyToken } = require('../middleware/auth');

/**
 * Pricing matrix (USD)
 */
const PRICING = {
  Free: { monthly: 0, annual: 0 },
  Pro: { monthly: 29, annual: 290 },
  Enterprise: { monthly: 99, annual: 990 },
};

/**
 * POST /api/billing/upgrade
 * Upgrades the authenticated user's subscription plan.
 * Returns a mock invoice object.
 */
router.post('/upgrade', verifyToken, async (req, res) => {
  try {
    const { planName, billingCycle = 'monthly' } = req.body;

    const validPlans = ['Free', 'Pro', 'Enterprise'];
    const validCycles = ['monthly', 'annual'];

    if (!planName || !validPlans.includes(planName)) {
      return res.status(400).json({
        error: `Invalid plan. Choose one of: ${validPlans.join(', ')}`,
      });
    }

    if (!validCycles.includes(billingCycle)) {
      return res.status(400).json({
        error: `Invalid billing cycle. Choose 'monthly' or 'annual'.`,
      });
    }

    // Update user subscription in MongoDB
    const user = await User.findByIdAndUpdate(
      req.user._id,
      {
        subscriptionPlan: planName,
        subscriptionStatus: 'Active',
      },
      { new: true }
    );

    if (!user) {
      return res.status(404).json({ error: 'User account not found.' });
    }

    const amount = PRICING[planName][billingCycle];

    // Build mock invoice
    const invoice = {
      invoiceId: `INV-${Date.now()}`,
      customer: {
        name: user.name,
        email: user.email,
        company: user.companyName || user.company || 'SME Workspace',
      },
      plan: planName,
      billingCycle,
      amount,
      currency: 'USD',
      date: new Date().toISOString(),
      status: amount === 0 ? 'No Charge' : 'Paid (Mock Gateway)',
      nextBillingDate: new Date(
        Date.now() + (billingCycle === 'annual' ? 365 : 30) * 24 * 60 * 60 * 1000
      ).toISOString(),
      description: `Lumen BI ${planName} Plan — ${
        billingCycle === 'annual' ? 'Annual (20% off)' : 'Monthly'
      }`,
    };

    res.status(200).json({
      message: `Successfully upgraded to ${planName} plan.`,
      invoice,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        subscriptionPlan: user.subscriptionPlan,
        subscriptionStatus: user.subscriptionStatus,
      },
    });
  } catch (err) {
    console.error('Billing upgrade error:', err);
    res.status(500).json({ error: 'Billing upgrade failed', details: err.message });
  }
});

/**
 * GET /api/billing/status
 * Returns the current user's subscription info.
 */
router.get('/status', verifyToken, async (req, res) => {
  try {
    const user = await User.findById(req.user._id).select(
      'name email subscriptionPlan subscriptionStatus createdAt'
    );

    if (!user) {
      return res.status(404).json({ error: 'User not found.' });
    }

    res.json({
      subscriptionPlan: user.subscriptionPlan || 'Free',
      subscriptionStatus: user.subscriptionStatus || 'Active',
      user: {
        name: user.name,
        email: user.email,
        memberSince: user.createdAt,
      },
    });
  } catch (err) {
    console.error('Billing status error:', err);
    res.status(500).json({ error: 'Could not fetch billing status', details: err.message });
  }
});

module.exports = router;
