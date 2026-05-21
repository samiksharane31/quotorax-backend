// ============================================================================
// QuotoraX — Seed Script
// Populates MongoDB with realistic demo data.
// Run with:  npm run seed
// ============================================================================
require('dotenv').config();
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const { User, Company, Vendor, Product, Quotation, Activity } = require('./models');

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/quotorax';

function ddd(offset) {
  const d = new Date();
  d.setDate(d.getDate() + offset);
  return d.toISOString().slice(0, 10);
}

async function seed() {
  console.log('Connecting to', MONGODB_URI.replace(/\/\/[^:]+:[^@]+@/, '//***:***@'), '...');
  await mongoose.connect(MONGODB_URI);
  console.log('✓ Connected');

  console.log('Clearing existing data...');
  await Promise.all([
    User.deleteMany({}),
    Company.deleteMany({}),
    Vendor.deleteMany({}),
    Product.deleteMany({}),
    Quotation.deleteMany({}),
    Activity.deleteMany({}),
  ]);

  // ── USERS (with hashed passwords) ────────────────────────────────────────
  console.log('Seeding users...');
  const userData = [
    { name:'Admin User',     email:'admin@quotorax.com',  password:'admin123',  role:'admin',   status:'active',   joined:'2025-08-01' },
    { name:'Sarah Williams', email:'sarah@quotorax.com',  password:'sarah123',  role:'manager', status:'active',   joined:'2025-09-10' },
    { name:'Arjun Krishnan', email:'arjun@quotorax.com',  password:'arjun123',  role:'analyst', status:'active',   joined:'2025-10-22' },
    { name:'Maya Patel',     email:'maya@quotorax.com',   password:'maya123',   role:'analyst', status:'active',   joined:'2025-11-05' },
    { name:'Rohit Verma',    email:'rohit@quotorax.com',  password:'rohit123',  role:'manager', status:'active',   joined:'2025-12-15' },
    { name:'Demo Viewer',    email:'viewer@quotorax.com', password:'viewer123', role:'viewer',  status:'inactive', joined:'2026-01-08' },
  ];
  for (const u of userData) { u.password = await bcrypt.hash(u.password, 10); }
  await User.insertMany(userData);

  // ── COMPANIES ────────────────────────────────────────────────────────────
  console.log('Seeding companies...');
  const companyData = [
    { name:'TechCorp Industries',     industry:'Technology',   city:'Bengaluru', country:'India', contact:'procurement@techcorp.in', phone:'+91 80 4567 1200', created:'2025-09-12' },
    { name:'BuildRight Construction', industry:'Construction', city:'Mumbai',    country:'India', contact:'orders@buildright.in',    phone:'+91 22 6789 4500', created:'2025-09-22' },
    { name:'MediCare Hospitals',      industry:'Healthcare',   city:'Delhi',     country:'India', contact:'supplies@medicare.in',    phone:'+91 11 3456 7890', created:'2025-10-05' },
    { name:'AgriFresh Foods',         industry:'Food & Agri',  city:'Pune',      country:'India', contact:'sourcing@agrifresh.in',   phone:'+91 20 2589 6700', created:'2025-10-18' },
    { name:'Velocity Logistics',      industry:'Logistics',    city:'Hyderabad', country:'India', contact:'buy@velocitylog.in',      phone:'+91 40 6677 8800', created:'2025-11-02' },
    { name:'EduSmart Schools',        industry:'Education',    city:'Chennai',   country:'India', contact:'admin@edusmart.in',       phone:'+91 44 4422 1100', created:'2025-11-14' },
    { name:'GreenEnergy Solutions',   industry:'Energy',       city:'Ahmedabad', country:'India', contact:'procurement@greenes.in',  phone:'+91 79 6655 4433', created:'2025-12-01' },
  ];
  const companies = await Company.insertMany(companyData);
  const cIdx = (i) => companies[i]._id;

  // ── VENDORS ──────────────────────────────────────────────────────────────
  console.log('Seeding vendors...');
  const vendorData = [
    { name:'Ponda Supplies Pvt Ltd',     contact:'Rajesh Kumar',   email:'rajesh@pondasupplies.in',  phone:'+91 98765 43210', city:'Ponda',     state:'Goa',         category:'IT Hardware',     rating:4.6, since:'2024-03-15' },
    { name:'Mahnawada Traders',           contact:'Anita Sharma',   email:'anita@mahnawada.in',       phone:'+91 98220 11122', city:'Mahnawada', state:'Maharashtra', category:'Electrical',      rating:4.2, since:'2024-05-08' },
    { name:'Asnoti Industries',           contact:'Suresh Pillai',  email:'suresh@asnoti.in',         phone:'+91 99440 33344', city:'Asnoti',    state:'Karnataka',   category:'Construction',    rating:4.8, since:'2023-11-22' },
    { name:'Kaewar Enterprises',          contact:'Priya Menon',    email:'priya@kaewar.in',          phone:'+91 87654 32109', city:'Kaewar',    state:'Karnataka',   category:'Office Supplies', rating:3.9, since:'2024-08-30' },
    { name:'BlueOcean Tech Distributors', contact:'Vikram Joshi',   email:'vikram@blueocean.in',      phone:'+91 96321 78900', city:'Mumbai',    state:'Maharashtra', category:'IT Hardware',     rating:4.4, since:'2024-01-12' },
    { name:'NorthStar Medical Supply',    contact:'Dr Neha Gupta',  email:'neha@northstar.in',        phone:'+91 99887 66554', city:'Delhi',     state:'Delhi',       category:'Medical',         rating:4.7, since:'2023-09-18' },
    { name:'Sunrise Agro Trading',        contact:'Mahesh Patel',   email:'mahesh@sunriseagro.in',    phone:'+91 99250 44556', city:'Ahmedabad', state:'Gujarat',     category:'Agriculture',     rating:4.1, since:'2024-02-25' },
    { name:'PrimeCargo Logistics',        contact:'Ravi Kapoor',    email:'ravi@primecargo.in',       phone:'+91 98199 22113', city:'Gurgaon',   state:'Haryana',     category:'Logistics',       rating:4.3, since:'2024-06-14' },
    { name:'EcoWatt Power Systems',       contact:'Kavya Reddy',    email:'kavya@ecowatt.in',         phone:'+91 90080 11223', city:'Hyderabad', state:'Telangana',   category:'Energy',          rating:4.5, since:'2024-04-20' },
    { name:'ClassMate Stationery',        contact:'Manoj Iyer',     email:'manoj@classmate.in',       phone:'+91 98403 55667', city:'Chennai',   state:'Tamil Nadu',  category:'Office Supplies', rating:4.0, since:'2024-07-11' },
    { name:'SteelEdge Manufacturing',     contact:'Aarti Desai',    email:'aarti@steeledge.in',       phone:'+91 98920 77889', city:'Pune',      state:'Maharashtra', category:'Construction',    rating:4.6, since:'2024-03-29' },
    { name:'NovaChem Industries',         contact:'Sanjay Verma',   email:'sanjay@novachem.in',       phone:'+91 97170 99001', city:'Vadodara',  state:'Gujarat',     category:'Chemicals',       rating:4.2, since:'2024-05-19' },
  ];
  const vendors = await Vendor.insertMany(vendorData);
  const vIdx = (i) => vendors[i]._id;

  // ── PRODUCTS ─────────────────────────────────────────────────────────────
  console.log('Seeding products...');
  const productData = [
    { name:'Dell Latitude 5450 Laptop',           category:'IT Hardware',     unit:'pcs',    spec:'Intel i7, 16GB RAM, 512GB SSD' },
    { name:'HP LaserJet Pro M404 Printer',        category:'IT Hardware',     unit:'pcs',    spec:'Monochrome, 40 ppm, network' },
    { name:'Cisco Catalyst 9200 24-Port Switch',  category:'IT Hardware',     unit:'pcs',    spec:'24-port Gigabit PoE+' },
    { name:'TMT Steel Bars Fe-500D 12mm',         category:'Construction',    unit:'tonnes', spec:'IS 1786 grade, 12m length' },
    { name:'OPC Cement 53 Grade',                 category:'Construction',    unit:'bags',   spec:'50kg bag, IS 12269' },
    { name:'Surgical Gloves Nitrile (Box)',       category:'Medical',         unit:'boxes',  spec:'Powder-free, 100/box, medium' },
    { name:'Digital BP Monitor',                  category:'Medical',         unit:'pcs',    spec:'Upper-arm, USB charging' },
    { name:'A4 Copier Paper 75gsm',               category:'Office Supplies', unit:'reams',  spec:'500 sheets, bright white' },
    { name:'Ergonomic Office Chair',              category:'Office Supplies', unit:'pcs',    spec:'Mesh back, lumbar support' },
    { name:'Solar Panel 540W Mono PERC',          category:'Energy',          unit:'pcs',    spec:'Bifacial, IEC certified' },
    { name:'Diesel Generator 125 kVA',            category:'Energy',          unit:'pcs',    spec:'Cummins, soundproof canopy' },
    { name:'LED Tube Light 18W',                  category:'Electrical',      unit:'pcs',    spec:'4ft, 6500K daylight, 2-yr warranty' },
    { name:'Refrigerated Truck (per day)',        category:'Logistics',       unit:'days',   spec:'10-tonne, -18°C to +5°C' },
    { name:'Basmati Rice (Premium)',              category:'Agriculture',     unit:'tonnes', spec:'1121 long grain, aged 12 months' },
    { name:'Industrial Sulphuric Acid 98%',       category:'Chemicals',       unit:'litres', spec:'Tech grade, drum packaging' },
  ];
  const products = await Product.insertMany(productData);
  const pIdx = (i) => products[i]._id;

  // ── QUOTATIONS ───────────────────────────────────────────────────────────
  console.log('Seeding quotations...');
  // [companyIdx, vendorIdx, productIdx, qty, unitPrice, leadDays, validOffset, status, notes, createdOffset]
  const quotationData = [
    // Dell laptop — 4 vendors for TechCorp
    [0, 0, 0, 25, 78500,  7, 20, 'reviewed', 'Includes 3-yr onsite warranty', -5],
    [0, 4, 0, 25, 81200,  5, 25, 'pending',  'Bulk discount available beyond 50 units', -4],
    [0, 3, 0, 25, 82900, 10, 15, 'pending',  'Standard 1-yr warranty', -3],
    [0, 1, 0, 25, 76800, 14, 22, 'approved', 'Refurbished units, certified', -2],
    // HP Printer
    [0, 0, 1, 10, 24500,  6, 18, 'pending',  'Toner included', -6],
    [0, 4, 1, 10, 23800,  8, 20, 'reviewed', 'Free installation', -5],
    [5, 3, 1,  5, 25200,  7, 14, 'pending',  'AMC available', -4],
    // Cisco
    [0, 4, 2,  4, 189000, 12, 28, 'pending',  'SmartNet 1-yr included', -3],
    [0, 0, 2,  4, 195500,  9, 21, 'reviewed', 'Stock available', -2],
    // TMT Steel
    [1, 2, 3, 50, 62000,  5, 16, 'approved', 'Delivery to site included', -7],
    [1,10, 3, 50, 63500,  4, 20, 'reviewed', 'Bulk pricing', -6],
    [1, 1, 3, 50, 61400,  8, 12, 'pending',  'Subject to market rate', -5],
    // Cement
    [1, 2, 4, 500, 385,  3, 10, 'approved', 'JK Cement', -8],
    [1,10, 4, 500, 395,  2, 15, 'pending',  'UltraTech', -7],
    [1,11, 4, 500, 378,  5, 11, 'rejected', 'Local brand only', -6],
    // Gloves
    [2, 5, 5, 200, 480,  4, 18, 'approved', 'FDA approved', -5],
    [2, 3, 5, 200, 520,  6, 20, 'pending',  'Sample available', -4],
    // BP Monitor
    [2, 5, 6, 50, 2850,  7, 22, 'reviewed', 'Omron brand', -3],
    [2, 4, 6, 50, 3100,  5, 19, 'pending',  '2-yr warranty', -2],
    // A4 Paper — 4 vendors
    [5, 9, 7, 200, 285,  3, 14, 'approved', 'JK paper', -6],
    [5, 3, 7, 200, 298,  4, 16, 'reviewed', 'Bilt brand', -5],
    [5, 0, 7, 200, 275,  6, 12, 'pending',  'Bulk pricing', -4],
    [5, 1, 7, 200, 310,  5, 18, 'pending',  'Premium grade', -3],
    // Chair
    [0, 9, 8, 30, 8500, 10, 25, 'reviewed', 'Featherlite brand', -4],
    [0, 3, 8, 30, 9200,  8, 20, 'pending',  '5-yr warranty', -3],
    [5, 9, 8, 50, 8200, 12, 22, 'approved', 'School order discount', -2],
    // Solar
    [6, 8, 9, 200, 14500, 14, 30, 'reviewed', 'Waaree brand', -9],
    [6, 1, 9, 200, 15200, 18, 25, 'pending',  'Vikram brand', -8],
    // Generator
    [6, 8,10,   2, 825000, 21, 35, 'pending',  'AMC 2 yrs', -4],
    [1,10,10,   1, 798000, 25, 28, 'reviewed', 'Kirloskar', -3],
    // LED
    [5, 1,11, 500, 265,  5, 17, 'approved', 'Philips', -5],
    [5, 0,11, 500, 248,  7, 15, 'pending',  'Crompton', -4],
    [0, 1,11, 300, 255,  6, 16, 'reviewed', 'Wipro brand', -3],
    // Truck
    [3, 7,12, 30, 18500, 2, 10, 'approved', 'Daily basis, fuel separate', -6],
    [4, 7,12, 60, 17800, 1, 12, 'reviewed', 'Monthly commitment', -4],
    // Rice
    [3, 6,13, 25, 96000, 7, 20, 'reviewed', 'Aged 12 months', -5],
    [3, 2,13, 25, 98500, 6, 18, 'pending',  'Aged 18 months', -4],
    // Expired
    [6,11,14, 5000, 42, 10, -5, 'expired',  'Drum delivery', -30],
  ];
  const quotations = quotationData.map(([ci, vi, pi, qty, unitPrice, leadDays, validOff, status, notes, createdOff]) => ({
    companyId: cIdx(ci), vendorId: vIdx(vi), productId: pIdx(pi),
    qty, unitPrice, leadDays, validUntil: ddd(validOff),
    status, notes, created: ddd(createdOff),
  }));
  await Quotation.insertMany(quotations);

  // ── ACTIVITIES ───────────────────────────────────────────────────────────
  console.log('Seeding activity log...');
  const activities = [
    { type:'approve',      text:'Approved quotation from Asnoti Industries (₹62,000/tonne for TMT Steel)', actor:'Sarah Williams', time:ddd(-1)+' 14:32' },
    { type:'create',       text:'Created new quotation for Basmati Rice (Asnoti Industries)', actor:'Maya Patel', time:ddd(-1)+' 11:15' },
    { type:'compare',      text:'Compared 4 vendor quotations for Dell Latitude 5450 (TechCorp)', actor:'Arjun Krishnan', time:ddd(-1)+' 09:48' },
    { type:'reject',       text:'Rejected quotation — price 2% above market for OPC Cement', actor:'Sarah Williams', time:ddd(-2)+' 16:22' },
    { type:'add-vendor',   text:'Added new vendor: EcoWatt Power Systems (Energy category)', actor:'Admin User', time:ddd(-2)+' 13:05' },
    { type:'add-company',  text:'Onboarded new company: GreenEnergy Solutions', actor:'Admin User', time:ddd(-3)+' 10:11' },
    { type:'create',       text:'New RFQ raised for Cisco Catalyst Switch (4 units)', actor:'Rohit Verma', time:ddd(-3)+' 09:30' },
    { type:'login',        text:'Sarah Williams signed in', actor:'Sarah Williams', time:ddd(-3)+' 08:55' },
    { type:'approve',      text:'Approved 3 quotations in bulk for BuildRight Construction', actor:'Sarah Williams', time:ddd(-4)+' 17:40' },
    { type:'add-product',  text:'Added new product: Diesel Generator 125 kVA to catalog', actor:'Admin User', time:ddd(-5)+' 14:20' },
  ];
  await Activity.insertMany(activities);

  // ── REPORT ───────────────────────────────────────────────────────────────
  console.log('\n✓ Seed complete!');
  console.log('  Users:      ', await User.countDocuments());
  console.log('  Companies:  ', await Company.countDocuments());
  console.log('  Vendors:    ', await Vendor.countDocuments());
  console.log('  Products:   ', await Product.countDocuments());
  console.log('  Quotations: ', await Quotation.countDocuments());
  console.log('  Activities: ', await Activity.countDocuments());
  console.log('\nLogin credentials:');
  console.log('  admin@quotorax.com / admin123  (Admin)');
  console.log('  sarah@quotorax.com / sarah123  (Manager)');
  console.log('  arjun@quotorax.com / arjun123  (Analyst)');

  await mongoose.disconnect();
  process.exit(0);
}

seed().catch(err => {
  console.error('Seed failed:', err);
  process.exit(1);
});
