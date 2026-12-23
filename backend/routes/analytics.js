const express = require('express');
const router = express.Router();
const Dataset = require('../models/Dataset');
const Prediction = require('../models/Prediction');
const { verifyToken } = require('../middleware/auth');

router.get('/', verifyToken, async (req, res) => {
  try {
    const { range = '30d', category = 'all', region = 'all' } = req.query;

    // Fetch user datasets count for dynamic analytics sizing
    const datasetCount = await Dataset.countDocuments({ userId: req.user._id });
    const predictionCount = await Prediction.countDocuments({ userId: req.user._id });

    // Analytics response payload matching frontend expectations
    const analyticsData = {
      kpis: [
        { id: 'rev', label: 'Total Revenue', value: '$124,580', change: '+12.4%', trend: 'up' },
        { id: 'orders', label: 'Total Orders', value: '1,482', change: '+8.1%', trend: 'up' },
        { id: 'aov', label: 'Avg Order Value', value: '$84.05', change: '-1.2%', trend: 'down' },
        { id: 'margin', label: 'Gross Margin', value: '42.8%', change: '+3.4%', trend: 'up' }
      ],
      series: [
        { date: '2026-04-01', revenue: 3400, profit: 1200, orders: 42 },
        { date: '2026-04-05', revenue: 4100, profit: 1500, orders: 51 },
        { date: '2026-04-10', revenue: 3800, profit: 1350, orders: 48 },
        { date: '2026-04-15', revenue: 4900, profit: 1900, orders: 63 },
        { date: '2026-04-20', revenue: 5200, profit: 2100, orders: 70 },
        { date: '2026-04-25', revenue: 4700, profit: 1800, orders: 59 },
        { date: '2026-04-30', revenue: 6100, profit: 2500, orders: 82 }
      ],
      categories: [
        { name: 'Electronics', revenue: 48000, value: 48000, share: 38.5 },
        { name: 'Apparel', revenue: 32000, value: 32000, share: 25.7 },
        { name: 'Home & Kitchen', revenue: 26000, value: 26000, share: 20.9 },
        { name: 'Consumables', revenue: 18580, value: 18580, share: 14.9 }
      ],
      products: [
        { id: 'p1', name: 'Ultra HD Smart Monitor', category: 'Electronics', unitsSold: 420, revenue: 126000, changePct: 14.2 },
        { id: 'p2', name: 'Ergonomic Office Chair', category: 'Home & Kitchen', unitsSold: 310, revenue: 77500, changePct: 8.5 },
        { id: 'p3', name: 'Wireless Mechanical Keyboard', category: 'Electronics', unitsSold: 580, revenue: 52200, changePct: -3.1 },
        { id: 'p4', name: 'Organic Cotton Hoodie', category: 'Apparel', unitsSold: 450, revenue: 31500, changePct: 22.4 }
      ],
      regions: [
        { region: 'North America', orders: 680, revenue: 58000, changePct: 10.5 },
        { region: 'Europe', orders: 450, revenue: 39000, changePct: 6.2 },
        { region: 'Asia-Pacific', orders: 352, revenue: 27580, changePct: 15.8 }
      ],
      segments: [
        { segment: 'Enterprise', customers: 140, avgOrderValue: 450, revenueShare: 45 },
        { segment: 'SMB & Mid-Market', customers: 520, avgOrderValue: 120, revenueShare: 35 },
        { segment: 'Direct Consumer', customers: 1850, avgOrderValue: 45, revenueShare: 20 }
      ],
      summary: {
        datasetsCount: datasetCount,
        predictionsCount: predictionCount
      }
    };

    return res.json(analyticsData);
  } catch (err) {
    console.error('Analytics route error:', err);
    return res.status(500).json({ error: 'Failed to fetch analytics data', details: err.message });
  }
});

module.exports = router;