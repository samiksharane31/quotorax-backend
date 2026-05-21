// ============================================================================
// MONGOOSE MODELS — QuotoraX
// All 6 collections in one file for easier reading.
// ============================================================================
const mongoose = require('mongoose');

// ── Helper: schema options used everywhere ─────────────────────────────────
const schemaOpts = {
  timestamps: { createdAt: 'createdAt', updatedAt: 'updatedAt' },
  toJSON: {
    virtuals: true,
    transform(_doc, ret) {
      ret.id = ret._id.toString();
      delete ret._id;
      delete ret.__v;
      if (ret.password) delete ret.password; // never expose passwords
      return ret;
    }
  }
};

// ── USER ───────────────────────────────────────────────────────────────────
const userSchema = new mongoose.Schema({
  name:     { type: String, required: true, trim: true },
  email:    { type: String, required: true, unique: true, lowercase: true, trim: true },
  password: { type: String, required: true },     // hashed (bcrypt)
  role:     { type: String, enum: ['admin','manager','analyst','viewer'], default: 'viewer' },
  status:   { type: String, enum: ['active','inactive'], default: 'active' },
  joined:   { type: String }, // YYYY-MM-DD for display
}, schemaOpts);

// ── COMPANY ────────────────────────────────────────────────────────────────
const companySchema = new mongoose.Schema({
  name:     { type: String, required: true, trim: true },
  industry: { type: String, default: 'Other' },
  city:     { type: String, default: '—' },
  country:  { type: String, default: 'India' },
  contact:  { type: String, required: true, trim: true },
  phone:    { type: String, default: '—' },
  created:  { type: String }, // YYYY-MM-DD
}, schemaOpts);

// ── VENDOR ─────────────────────────────────────────────────────────────────
const vendorSchema = new mongoose.Schema({
  name:     { type: String, required: true, trim: true },
  contact:  { type: String, required: true, trim: true },
  email:    { type: String, required: true, trim: true, lowercase: true },
  phone:    { type: String, default: '—' },
  city:     { type: String, default: '—' },
  state:    { type: String, default: '—' },
  category: { type: String, default: 'Other' },
  rating:   { type: Number, default: 4.0, min: 1, max: 5 },
  since:    { type: String },
}, schemaOpts);

// ── PRODUCT ────────────────────────────────────────────────────────────────
const productSchema = new mongoose.Schema({
  name:     { type: String, required: true, trim: true },
  category: { type: String, default: 'Other' },
  unit:     { type: String, default: 'pcs' },
  spec:     { type: String, default: '' },
}, schemaOpts);

// ── QUOTATION ──────────────────────────────────────────────────────────────
const quotationSchema = new mongoose.Schema({
  companyId:  { type: mongoose.Schema.Types.ObjectId, ref: 'Company', required: true },
  vendorId:   { type: mongoose.Schema.Types.ObjectId, ref: 'Vendor',  required: true },
  productId:  { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true },
  qty:        { type: Number, required: true, min: 1 },
  unitPrice:  { type: Number, required: true, min: 0 },
  leadDays:   { type: Number, default: 0 },
  validUntil: { type: String, default: '' },
  status:     { type: String, enum: ['pending','reviewed','approved','rejected','expired'], default: 'pending' },
  notes:      { type: String, default: '' },
  created:    { type: String },
}, schemaOpts);

// ── ACTIVITY ───────────────────────────────────────────────────────────────
const activitySchema = new mongoose.Schema({
  type:  { type: String, required: true },     // approve, reject, create, compare, etc.
  text:  { type: String, required: true },
  actor: { type: String, default: 'System' },
  time:  { type: String, required: true },     // "YYYY-MM-DD HH:MM"
}, schemaOpts);

activitySchema.index({ createdAt: -1 });

// ── EXPORTS ────────────────────────────────────────────────────────────────
module.exports = {
  User:      mongoose.model('User',      userSchema),
  Company:   mongoose.model('Company',   companySchema),
  Vendor:    mongoose.model('Vendor',    vendorSchema),
  Product:   mongoose.model('Product',   productSchema),
  Quotation: mongoose.model('Quotation', quotationSchema),
  Activity:  mongoose.model('Activity',  activitySchema),
};
