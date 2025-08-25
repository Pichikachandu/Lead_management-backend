const express = require('express');
const router = express.Router();
const Lead = require('../models/Lead');
const { protect } = require('../middleware/auth');

// @desc    Get all leads with pagination and filtering
// @route   GET /api/leads
// @access  Private
router.get('/lead', protect, async (req, res) => {
  try {
    // Pagination
    const page = parseInt(req.query.page, 10) || 1;
    const limit = Math.min(parseInt(req.query.limit, 10) || 20, 100);
    const skip = (page - 1) * limit;

    // Build filter object
    const filter = { user: req.user.id };
    const { status, source, search, score, lead_value, created_at, last_activity_at, is_qualified } = req.query;

    // String search
    if (search) {
      filter.$or = [
        { email: { $regex: search, $options: 'i' } },
        { company: { $regex: search, $options: 'i' } },
        { city: { $regex: search, $options: 'i' } }
      ];
    }

    // Status filter
    if (status) {
      if (status.includes(',')) {
        filter.status = { $in: status.split(',') };
      } else {
        filter.status = status;
      }
    }

    // Source filter
    if (source) {
      if (source.includes(',')) {
        filter.source = { $in: source.split(',') };
      } else {
        filter.source = source;
      }
    }

    // Score filter
    if (score) {
      const scoreFilter = JSON.parse(score);
      if (scoreFilter.eq) filter.score = parseFloat(scoreFilter.eq);
      if (scoreFilter.gt) filter.score = { ...filter.score, $gt: parseFloat(scoreFilter.gt) };
      if (scoreFilter.lt) filter.score = { ...filter.score, $lt: parseFloat(scoreFilter.lt) };
      if (scoreFilter.between) {
        const [min, max] = scoreFilter.between.split(',').map(Number);
        filter.score = { $gte: min, $lte: max };
      }
    }

    // Lead value filter
    if (lead_value) {
      const valueFilter = JSON.parse(lead_value);
      if (valueFilter.eq) filter.lead_value = parseFloat(valueFilter.eq);
      if (valueFilter.gt) filter.lead_value = { ...filter.lead_value, $gt: parseFloat(valueFilter.gt) };
      if (valueFilter.lt) filter.lead_value = { ...filter.lead_value, $lt: parseFloat(valueFilter.lt) };
      if (valueFilter.between) {
        const [min, max] = valueFilter.between.split(',').map(Number);
        filter.lead_value = { $gte: min, $lte: max };
      }
    }

    // Date filters
    if (created_at) {
      const dateFilter = JSON.parse(created_at);
      if (dateFilter.on) filter.created_at = new Date(dateFilter.on);
      if (dateFilter.before) filter.created_at = { ...filter.created_at, $lt: new Date(dateFilter.before) };
      if (dateFilter.after) filter.created_at = { ...filter.created_at, $gt: new Date(dateFilter.after) };
      if (dateFilter.between) {
        const [start, end] = dateFilter.between.split(',').map(d => new Date(d));
        filter.created_at = { $gte: start, $lte: end };
      }
    }

    if (last_activity_at) {
      const dateFilter = JSON.parse(last_activity_at);
      if (dateFilter.on) filter.last_activity_at = new Date(dateFilter.on);
      if (dateFilter.before) filter.last_activity_at = { ...filter.last_activity_at, $lt: new Date(dateFilter.before) };
      if (dateFilter.after) filter.last_activity_at = { ...filter.last_activity_at, $gt: new Date(dateFilter.after) };
      if (dateFilter.between) {
        const [start, end] = dateFilter.between.split(',').map(d => new Date(d));
        filter.last_activity_at = { $gte: start, $lte: end };
      }
    }

    // Boolean filter
    if (is_qualified !== undefined) {
      filter.is_qualified = is_qualified === 'true';
    }

    // Execute query with pagination
    const [leads, total] = await Promise.all([
      Lead.find(filter)
        .sort({ created_at: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      Lead.countDocuments(filter)
    ]);

    const totalPages = Math.ceil(total / limit);

    res.json({
      success: true,
      data: leads,
      page,
      limit,
      total,
      totalPages
    });
  } catch (error) {
    console.error('Error fetching leads:', error);
    res.status(500).json({ success: false, error: 'Server error' });
  }
});

module.exports = router;
