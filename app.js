const express = require('express');
const app = express();
const cors = require('cors');
const mongoose = require('mongoose');
const path = require('path');
const cookieParser = require('cookie-parser');
require('dotenv').config({ path: path.resolve(__dirname, '.env') });

// Middleware
app.use(express.json());

// Trust first proxy (important if behind a proxy like nginx)
app.set('trust proxy', 1);

// Enable CORS with env-based allowlist (supports comma-separated origins)
const allowedOrigins = (process.env.CORS_ORIGIN || '')
  .split(',')
  .map(o => o.trim())
  .filter(Boolean);

const corsOptions = {
  origin: (origin, callback) => {
    const isLocalhost = !origin || /^http:\/\/(localhost|127\.0\.0\.1):\d+$/.test(origin);
    const isAllowed = allowedOrigins.length === 0 || (origin && allowedOrigins.includes(origin));
    if (isLocalhost || isAllowed) return callback(null, true);
    return callback(null, false);
  },
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With', 'X-HTTP-Method-Override'],
  exposedHeaders: ['set-cookie'],
  preflightContinue: false,
  optionsSuccessStatus: 204,
};

// Add request logging middleware
app.use((req, res, next) => {
  console.log(`${new Date().toISOString()} - ${req.method} ${req.originalUrl}`, {
    headers: req.headers,
    body: req.body,
    cookies: req.cookies
  });
  next();
});

// Apply CORS middleware
app.use(cors(corsOptions));

// Handle preflight requests
app.options('*', cors(corsOptions));

// In development you can test cookies, skip setting any test cookies in production
app.use((req, res, next) => {
  const isProduction = process.env.NODE_ENV === 'production';
  if (!isProduction) {
    res.cookie('dev-test-cookie', 'ok', {
      httpOnly: true,
      secure: false,
      sameSite: 'lax',
      maxAge: 24 * 60 * 60 * 1000,
    });
  }
  next();
});

app.use(cookieParser());

// Import routes and middleware
const authRoutes = require('./routes/auth');
const { protect } = require('./middleware/auth');
const Lead = require('./models/Lead');

const port = process.env.PORT || 8080;
const MONGODB_URI = process.env.MONGODB_URI;

if (!MONGODB_URI) {
  console.error('Error: MONGODB_URI is not defined in .env file');
  process.exit(1);
}

// MongoDB Connection
mongoose.connect(MONGODB_URI, {
  serverSelectionTimeoutMS: 5000
}).then(() => {
  console.log('Successfully connected to MongoDB');
}).catch((err) => {
  console.error('MongoDB connection error:', err.message);
  process.exit(1);
});

// Test route
app.get('/test', (req, res) => {
  res.json({ status: 'API is working', timestamp: new Date() });
});

// Mount routers
app.use('/api/auth', authRoutes);

// (Removed) Public GET /leads used for local dev. All lead routes are protected below.

// Protect all routes after this middleware
app.use(protect);

app.get('/', (req, res) => {
  res.send('Welcome to the Lead Management System');
});

// GET /leads with server-side pagination and filtering
app.get('/leads', async (req, res) => {
  try {
    // Pagination
    const page = parseInt(req.query.page, 10) || 1;
    const limit = Math.min(parseInt(req.query.limit, 10) || 20, 100);
    const skip = (page - 1) * limit;

    // Build filter object (no user scoping since Lead has no user field)
    const filter = {};
    const { status, source, search, score, lead_value, created_at, last_activity_at, is_qualified } = req.query;

    // String search (email, first_name, last_name, company, city)
    if (search) {
      filter.$or = [
        { email: { $regex: search, $options: 'i' } },
        { first_name: { $regex: search, $options: 'i' } },
        { last_name: { $regex: search, $options: 'i' } },
        { company: { $regex: search, $options: 'i' } },
        { city: { $regex: search, $options: 'i' } }
      ];
    }

    // Status filter (single or comma-separated list)
    if (status) {
      if (status.includes(',')) {
        filter.status = { $in: status.split(',') };
      } else {
        filter.status = status;
      }
    }

    // Source filter (single or comma-separated list)
    if (source) {
      if (source.includes(',')) {
        filter.source = { $in: source.split(',') };
      } else {
        filter.source = source;
      }
    }

    // Numeric: score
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

    // Numeric: lead_value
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

    // Date: createdAt (accepts query key created_at for compatibility)
    if (created_at) {
      const dateFilter = JSON.parse(created_at);
      if (dateFilter.on) filter.createdAt = new Date(dateFilter.on);
      if (dateFilter.before) filter.createdAt = { ...filter.createdAt, $lt: new Date(dateFilter.before) };
      if (dateFilter.after) filter.createdAt = { ...filter.createdAt, $gt: new Date(dateFilter.after) };
      if (dateFilter.between) {
        const [start, end] = dateFilter.between.split(',').map(d => new Date(d));
        filter.createdAt = { $gte: start, $lte: end };
      }
    }

    // Date: last_activity_at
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

    // Boolean: is_qualified
    if (is_qualified !== undefined) {
      filter.is_qualified = is_qualified === 'true';
    }

    // Execute query with pagination
    const [leads, total] = await Promise.all([
      Lead.find(filter)
        .sort({ createdAt: -1 })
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
  } catch (err) {
    console.error('Error fetching leads:', err);
    res.status(500).json({ 
      success: false,
      error: 'Error fetching leads',
      message: err.message 
    });
  }
});

// GET /leads/:id
app.get('/leads/:id', (req, res) => {
    Lead.findById(req.params.id).then((lead) => {
        if (!lead) {
            return res.status(404).json({ error: 'Lead not found' });
        }
        res.json(lead);
    }).catch((err) => {
        console.error('Error fetching lead:', err);
        res.status(500).json({ error: 'Error fetching lead' });
    });
});

// POST /leads
app.post('/leads', (req, res) => {
    const lead = new Lead(req.body);
    lead.save().then((lead) => {
        res.status(201).json(lead);
    }).catch((err) => {
        console.error('Error creating lead:', err);
        res.status(500).json({ error: 'Error creating lead' });
    });
});

// PUT /leads/:id
app.put('/leads/:id', (req, res) => {
    Lead.findByIdAndUpdate(req.params.id, req.body, { new: true }).then((lead) => {
        if (!lead) {
            return res.status(404).json({ error: 'Lead not found' });
        }
        res.json(lead);
    }).catch((err) => {
        console.error('Error updating lead:', err);
        res.status(500).json({ error: 'Error updating lead' });
    });
});

// DELETE /leads/:id
app.delete('/leads/:id', (req, res) => {
    Lead.findByIdAndDelete(req.params.id).then((lead) => {
        if (!lead) {
            return res.status(404).json({ error: 'Lead not found' });
        }
        res.json(lead);
    }).catch((err) => {
        console.error('Error deleting lead:', err);
        res.status(500).json({ error: 'Error deleting lead' });
    });
});

app.listen(port, () => {
  console.log(`Server is running on port http://localhost:${port}`);
});
