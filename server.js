// ============================================================================
// QuotoraX Backend Server
// Express + Mongoose + JWT auth
// ============================================================================
require('dotenv').config();
const express  = require('express');
const cors     = require('cors');
const mongoose = require('mongoose');
const bcrypt   = require('bcryptjs');
const jwt      = require('jsonwebtoken');
const path     = require('path');

const { User, Company, Vendor, Product, Quotation, Activity } = require('./models');

const app = express();
const PORT = process.env.PORT || 5000;
const JWT_SECRET = process.env.JWT_SECRET || 'change-me';
const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/quotorax';

// ── Middleware ─────────────────────────────────────────────────────────────
app.use(cors());
app.use(express.json({ limit: '2mb' }));

// Serve the frontend index.html from the same server (single-origin deploy)
app.use(express.static(path.join(__dirname, 'public')));

// ── JWT auth middleware ────────────────────────────────────────────────────
function requireAuth(req, res, next) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;
  if (!token) return res.status(401).json({ error: 'No token provided' });
  try {
    req.user = jwt.verify(token, JWT_SECRET); // { id, name, role }
    next();
  } catch (e) {
    return res.status(401).json({ error: 'Invalid or expired token' });
  }
}

// Role gate (admin-only endpoints)
function requireRole(...roles) {
  return (req, res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      return res.status(403).json({ error: 'Forbidden — insufficient role' });
    }
    next();
  };
}

// ── Helpers ────────────────────────────────────────────────────────────────
function nowStamp() {
  const d = new Date();
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.toISOString().slice(0,10)} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
}
async function logActivity(type, text, actor) {
  try {
    await Activity.create({ type, text, actor: actor || 'System', time: nowStamp() });
  } catch (e) {
    console.error('Activity log error:', e.message);
  }
}
function todayStr() { return new Date().toISOString().slice(0,10); }

// ============================================================================
// HEALTH
// ============================================================================
app.get('/api/health', (req, res) => {
  res.json({
    ok: true,
    db: mongoose.connection.readyState === 1 ? 'connected' : 'disconnected',
    time: new Date().toISOString(),
  });
});

// ============================================================================
// AUTH
// ============================================================================
app.post('/api/auth/signup', async (req, res) => {
  try {
    const { name, email, password, role } = req.body;
    if (!name || !email || !password) return res.status(400).json({ error: 'Missing required fields' });
    if (password.length < 6)            return res.status(400).json({ error: 'Password must be at least 6 characters' });

    const exists = await User.findOne({ email: email.toLowerCase() });
    if (exists) return res.status(409).json({ error: 'Email already registered' });

    const hash = await bcrypt.hash(password, 10);
    const validRole = ['admin','manager','analyst','viewer'].includes(role) ? role : 'viewer';
    const user = await User.create({
      name, email: email.toLowerCase(), password: hash, role: validRole,
      status: 'active', joined: todayStr(),
    });

    const token = jwt.sign({ id: user.id, name: user.name, role: user.role }, JWT_SECRET, { expiresIn: '7d' });
    await logActivity('signup', `New user signed up: ${name} (${validRole})`, name);

    res.json({ token, user: user.toJSON() });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

app.post('/api/auth/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) return res.status(400).json({ error: 'Missing email or password' });

    const user = await User.findOne({ email: email.toLowerCase() });
    if (!user) return res.status(401).json({ error: 'No account found for that email' });
    if (user.status !== 'active') return res.status(403).json({ error: 'Account is inactive — contact admin' });

    const ok = await bcrypt.compare(password, user.password);
    if (!ok) return res.status(401).json({ error: 'Incorrect password' });

    const token = jwt.sign({ id: user.id, name: user.name, role: user.role }, JWT_SECRET, { expiresIn: '7d' });
    await logActivity('login', `${user.name} signed in`, user.name);

    res.json({ token, user: user.toJSON() });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

app.get('/api/auth/me', requireAuth, async (req, res) => {
  const user = await User.findById(req.user.id);
  if (!user) return res.status(404).json({ error: 'User not found' });
  res.json({ user: user.toJSON() });
});

// ============================================================================
// COMPANIES (CRUD)
// ============================================================================
app.get('/api/companies', requireAuth, async (req, res) => {
  const docs = await Company.find().sort({ createdAt: -1 });
  res.json(docs);
});
app.post('/api/companies', requireAuth, async (req, res) => {
  try {
    const c = await Company.create({ ...req.body, created: todayStr() });
    await logActivity('add-company', `Onboarded new company: ${c.name}`, req.user.name);
    res.json(c);
  } catch (e) { res.status(400).json({ error: e.message }); }
});
app.put('/api/companies/:id', requireAuth, async (req, res) => {
  try {
    const c = await Company.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true });
    if (!c) return res.status(404).json({ error: 'Company not found' });
    await logActivity('edit', `Updated company: ${c.name}`, req.user.name);
    res.json(c);
  } catch (e) { res.status(400).json({ error: e.message }); }
});
app.delete('/api/companies/:id', requireAuth, async (req, res) => {
  try {
    const usedBy = await Quotation.countDocuments({ companyId: req.params.id });
    if (usedBy > 0) return res.status(409).json({ error: 'Cannot delete — company has quotations attached' });
    const c = await Company.findByIdAndDelete(req.params.id);
    if (!c) return res.status(404).json({ error: 'Company not found' });
    await logActivity('delete', `Deleted company: ${c.name}`, req.user.name);
    res.json({ ok: true });
  } catch (e) { res.status(400).json({ error: e.message }); }
});

// ============================================================================
// VENDORS (CRUD)
// ============================================================================
app.get('/api/vendors', requireAuth, async (req, res) => {
  const docs = await Vendor.find().sort({ createdAt: -1 });
  res.json(docs);
});
app.post('/api/vendors', requireAuth, async (req, res) => {
  try {
    const v = await Vendor.create({ ...req.body, since: todayStr() });
    await logActivity('add-vendor', `Added new vendor: ${v.name} (${v.category} category)`, req.user.name);
    res.json(v);
  } catch (e) { res.status(400).json({ error: e.message }); }
});
app.put('/api/vendors/:id', requireAuth, async (req, res) => {
  try {
    const v = await Vendor.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true });
    if (!v) return res.status(404).json({ error: 'Vendor not found' });
    await logActivity('edit', `Updated vendor: ${v.name}`, req.user.name);
    res.json(v);
  } catch (e) { res.status(400).json({ error: e.message }); }
});
app.delete('/api/vendors/:id', requireAuth, async (req, res) => {
  try {
    const usedBy = await Quotation.countDocuments({ vendorId: req.params.id });
    if (usedBy > 0) return res.status(409).json({ error: 'Cannot delete — vendor has quotations attached' });
    const v = await Vendor.findByIdAndDelete(req.params.id);
    if (!v) return res.status(404).json({ error: 'Vendor not found' });
    await logActivity('delete', `Deleted vendor: ${v.name}`, req.user.name);
    res.json({ ok: true });
  } catch (e) { res.status(400).json({ error: e.message }); }
});

// ============================================================================
// PRODUCTS (CRUD)
// ============================================================================
app.get('/api/products', requireAuth, async (req, res) => {
  const docs = await Product.find().sort({ createdAt: -1 });
  res.json(docs);
});
app.post('/api/products', requireAuth, async (req, res) => {
  try {
    const p = await Product.create(req.body);
    await logActivity('add-product', `Added new product: ${p.name} to catalog`, req.user.name);
    res.json(p);
  } catch (e) { res.status(400).json({ error: e.message }); }
});
app.put('/api/products/:id', requireAuth, async (req, res) => {
  try {
    const p = await Product.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true });
    if (!p) return res.status(404).json({ error: 'Product not found' });
    await logActivity('edit', `Updated product: ${p.name}`, req.user.name);
    res.json(p);
  } catch (e) { res.status(400).json({ error: e.message }); }
});
app.delete('/api/products/:id', requireAuth, async (req, res) => {
  try {
    const usedBy = await Quotation.countDocuments({ productId: req.params.id });
    if (usedBy > 0) return res.status(409).json({ error: 'Cannot delete — product has quotations attached' });
    const p = await Product.findByIdAndDelete(req.params.id);
    if (!p) return res.status(404).json({ error: 'Product not found' });
    await logActivity('delete', `Deleted product: ${p.name}`, req.user.name);
    res.json({ ok: true });
  } catch (e) { res.status(400).json({ error: e.message }); }
});

// ============================================================================
// QUOTATIONS (CRUD + approve/reject)
// ============================================================================
app.get('/api/quotations', requireAuth, async (req, res) => {
  const docs = await Quotation.find().sort({ createdAt: -1 });
  res.json(docs);
});
app.post('/api/quotations', requireAuth, async (req, res) => {
  try {
    const q = await Quotation.create({ ...req.body, created: todayStr() });
    const v = await Vendor.findById(q.vendorId);
    const p = await Product.findById(q.productId);
    await logActivity('create', `Created new quotation for ${p?.name || 'product'} from ${v?.name || 'vendor'}`, req.user.name);
    res.json(q);
  } catch (e) { res.status(400).json({ error: e.message }); }
});
app.put('/api/quotations/:id', requireAuth, async (req, res) => {
  try {
    const q = await Quotation.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true });
    if (!q) return res.status(404).json({ error: 'Quotation not found' });
    const v = await Vendor.findById(q.vendorId);
    const p = await Product.findById(q.productId);
    await logActivity('edit', `Updated quotation (${v?.name || ''} / ${p?.name || ''})`, req.user.name);
    res.json(q);
  } catch (e) { res.status(400).json({ error: e.message }); }
});
app.delete('/api/quotations/:id', requireAuth, async (req, res) => {
  try {
    const q = await Quotation.findByIdAndDelete(req.params.id);
    if (!q) return res.status(404).json({ error: 'Quotation not found' });
    await logActivity('delete', `Deleted quotation`, req.user.name);
    res.json({ ok: true });
  } catch (e) { res.status(400).json({ error: e.message }); }
});

// Approve / Reject — sets status and logs richer activity
app.post('/api/quotations/:id/approve', requireAuth, async (req, res) => {
  try {
    const q = await Quotation.findByIdAndUpdate(req.params.id, { status: 'approved' }, { new: true });
    if (!q) return res.status(404).json({ error: 'Quotation not found' });
    const v = await Vendor.findById(q.vendorId);
    const p = await Product.findById(q.productId);
    await logActivity('approve', `Approved quotation from ${v?.name || 'vendor'} (₹${q.unitPrice}/${p?.unit || 'unit'} for ${p?.name || 'product'})`, req.user.name);
    res.json(q);
  } catch (e) { res.status(400).json({ error: e.message }); }
});
app.post('/api/quotations/:id/reject', requireAuth, async (req, res) => {
  try {
    const q = await Quotation.findByIdAndUpdate(req.params.id, { status: 'rejected' }, { new: true });
    if (!q) return res.status(404).json({ error: 'Quotation not found' });
    const v = await Vendor.findById(q.vendorId);
    await logActivity('reject', `Rejected quotation from ${v?.name || 'vendor'}`, req.user.name);
    res.json(q);
  } catch (e) { res.status(400).json({ error: e.message }); }
});

// ============================================================================
// COMPARE — get all quotes for one product with computed scores
// ============================================================================
app.get('/api/compare/:productId', requireAuth, async (req, res) => {
  try {
    const product = await Product.findById(req.params.productId);
    if (!product) return res.status(404).json({ error: 'Product not found' });

    const quotes = await Quotation.find({ productId: product.id });
    if (!quotes.length) return res.json({ product, quotes: [], scored: [] });

    const vendors = await Vendor.find({ _id: { $in: quotes.map(q => q.vendorId) } });
    const vendorMap = {};
    vendors.forEach(v => vendorMap[v.id] = v);

    const prices = quotes.map(q => q.unitPrice);
    const leads  = quotes.map(q => q.leadDays);
    const minP = Math.min(...prices), maxP = Math.max(...prices);
    const minL = Math.min(...leads),  maxL = Math.max(...leads);

    const scored = quotes.map(q => {
      const v = vendorMap[q.vendorId.toString()];
      const rating = v ? v.rating : 4;
      const pNorm = maxP === minP ? 1 : 1 - (q.unitPrice - minP) / (maxP - minP);
      const lNorm = maxL === minL ? 1 : 1 - (q.leadDays - minL) / (maxL - minL);
      const rNorm = (rating - 1) / 4;
      const score = Math.round((pNorm * 0.5 + lNorm * 0.25 + rNorm * 0.25) * 100);
      return { quote: q.toJSON(), vendor: v ? v.toJSON() : null, score };
    }).sort((a, b) => b.score - a.score);

    await logActivity('compare', `Compared ${quotes.length} quotations for ${product.name}`, req.user.name);

    res.json({ product: product.toJSON(), scored });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

// ============================================================================
// USERS (admin-only management)
// ============================================================================
app.get('/api/users', requireAuth, async (req, res) => {
  const users = await User.find().sort({ createdAt: -1 });
  res.json(users.map(u => u.toJSON()));
});
app.post('/api/users', requireAuth, requireRole('admin'), async (req, res) => {
  try {
    const { name, email, password, role, status } = req.body;
    if (!name || !email || !password) return res.status(400).json({ error: 'Missing required fields' });
    if (password.length < 6) return res.status(400).json({ error: 'Password must be at least 6 characters' });
    const exists = await User.findOne({ email: email.toLowerCase() });
    if (exists) return res.status(409).json({ error: 'Email already in use' });

    const hash = await bcrypt.hash(password, 10);
    const user = await User.create({
      name, email: email.toLowerCase(), password: hash,
      role: ['admin','manager','analyst','viewer'].includes(role) ? role : 'viewer',
      status: status || 'active',
      joined: todayStr(),
    });
    await logActivity('signup', `Added new user: ${name} (${role})`, req.user.name);
    res.json(user.toJSON());
  } catch (e) { res.status(400).json({ error: e.message }); }
});
app.put('/api/users/:id', requireAuth, requireRole('admin'), async (req, res) => {
  try {
    const update = { ...req.body };
    if (update.password && update.password.length > 0) {
      update.password = await bcrypt.hash(update.password, 10);
    } else {
      delete update.password; // don't overwrite with empty
    }
    const user = await User.findByIdAndUpdate(req.params.id, update, { new: true, runValidators: true });
    if (!user) return res.status(404).json({ error: 'User not found' });
    await logActivity('edit', `Updated user: ${user.name}`, req.user.name);
    res.json(user.toJSON());
  } catch (e) { res.status(400).json({ error: e.message }); }
});
app.delete('/api/users/:id', requireAuth, requireRole('admin'), async (req, res) => {
  try {
    if (req.params.id === req.user.id) return res.status(400).json({ error: "Can't delete your own account" });
    const user = await User.findByIdAndDelete(req.params.id);
    if (!user) return res.status(404).json({ error: 'User not found' });
    await logActivity('delete', `Deleted user: ${user.name}`, req.user.name);
    res.json({ ok: true });
  } catch (e) { res.status(400).json({ error: e.message }); }
});

// ============================================================================
// ACTIVITY LOG
// ============================================================================
app.get('/api/activities', requireAuth, async (req, res) => {
  const limit = Math.min(parseInt(req.query.limit) || 200, 500);
  const docs = await Activity.find().sort({ createdAt: -1 }).limit(limit);
  res.json(docs);
});
app.delete('/api/activities', requireAuth, requireRole('admin'), async (req, res) => {
  await Activity.deleteMany({});
  res.json({ ok: true });
});

// ============================================================================
// FALLBACK — serve index.html for any non-API route (SPA-style)
// ============================================================================
app.get('*', (req, res) => {
  if (req.path.startsWith('/api/')) return res.status(404).json({ error: 'Not found' });
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// ============================================================================
// BOOT
// ============================================================================
mongoose.connect(MONGODB_URI)
  .then(() => {
    console.log('✓ MongoDB connected:', MONGODB_URI.replace(/\/\/[^:]+:[^@]+@/, '//***:***@'));
    app.listen(PORT, () => {
      console.log(`✓ QuotoraX server listening on http://localhost:${PORT}`);
      console.log(`  → Open http://localhost:${PORT} in your browser`);
    });
  })
  .catch((err) => {
    console.error('✗ MongoDB connection failed:', err.message);
    console.error('  Make sure MongoDB is running and MONGODB_URI is correct in .env');
    process.exit(1);
  });
