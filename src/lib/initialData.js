/**
 * Demo profiles and nearby NGO locations centered around LPU / Phagwara / Jalandhar.
 */

export const SEED_PROFILES = [
  {
    id: 'donor-1',
    email: 'haveli@punjabibhoj.com',
    full_name: 'Jaspreet Singh',
    phone: '+91 98140 22345',
    role: 'donor',
    organization_name: 'Haveli Heritage Restaurant',
    organization_type: 'restaurant',
    latitude: 31.2589,
    longitude: 75.7122,
    address: 'NH-1, GT Road, Phagwara, Punjab 144401'
  },
  {
    id: 'donor-2',
    email: 'hostel.mess@lpu.co.in',
    full_name: 'Rajesh Sharma',
    phone: '+91 98765 43210',
    role: 'donor',
    organization_name: 'LPU Central Hostel Mess BH-4',
    organization_type: 'hostel',
    latitude: 31.2554,
    longitude: 75.7049,
    address: 'Lovely Professional University, GT Road, Phagwara 144411'
  },
  {
    id: 'acceptor-1',
    email: 'contact@goonjphagwara.org',
    full_name: 'Sarabjeet Kaur',
    phone: '+91 94172 88990',
    role: 'acceptor',
    organization_name: 'Goonj Seva Mission NGO',
    organization_type: 'ngo',
    latitude: 31.248,
    longitude: 75.722,
    address: 'Model Town Near Bus Stand, Phagwara, Punjab'
  },
  {
    id: 'acceptor-2',
    email: 'help@robinhoodphagwara.org',
    full_name: 'Amanjot Verma',
    phone: '+91 98881 12345',
    role: 'acceptor',
    organization_name: 'Robin Hood Army Phagwara Chapter',
    organization_type: 'volunteer',
    latitude: 31.2501,
    longitude: 75.7198,
    address: 'Near Town Hall, Phagwara, Punjab'
  }
];

export const REGISTERED_NGOS = [
  {
    id: 'ngo-1',
    name: 'Goonj Seva Mission NGO',
    contactPerson: 'Sarabjeet Kaur',
    phone: '+91 94172 88990',
    latitude: 31.248,
    longitude: 75.722,
    capacity: '250 meals/day',
    verified: true
  },
  {
    id: 'ngo-2',
    name: 'Robin Hood Army Phagwara',
    contactPerson: 'Amanjot Verma',
    phone: '+91 98881 12345',
    latitude: 31.2501,
    longitude: 75.7198,
    capacity: '400 meals/day',
    verified: true
  },
  {
    id: 'ngo-3',
    name: 'Guru Nanak Langar Seva Trust',
    contactPerson: 'Harbhajan Singh',
    phone: '+91 98155 77665',
    latitude: 31.261,
    longitude: 75.731,
    capacity: '600 meals/day',
    verified: true
  }
];

const demoCreatedAt = Date.now();

export const INITIAL_DONATIONS = [
  {
    id: 'don-101',
    donor_id: 'donor-1',
    donor_email: 'haveli@punjabibhoj.com',
    donor_name: 'Jaspreet Singh',
    donor_phone: '+91 98140 22345',
    donor_org: 'Haveli Heritage Restaurant',
    food_name: 'Fresh Dal Makhani & Rice',
    category: 'Cooked Meal',
    quantity_kg: 28,
    quantity_servings: 78,
    prepared_time: new Date(demoCreatedAt).toISOString(),
    shelf_life_hours: 5,
    pickup_window_deadline: new Date(demoCreatedAt + 5 * 60 * 60 * 1000).toISOString(),
    notes: 'Freshly prepared, packed in insulated containers.',
    latitude: 31.2589,
    longitude: 75.7122,
    address: 'NH-1, GT Road, Phagwara, Punjab 144401',
    status: 'available',
    created_at: new Date(demoCreatedAt).toISOString(),
    is_demo: true
  },
  {
    id: 'don-102',
    donor_id: 'donor-2',
    donor_email: 'hostel.mess@lpu.co.in',
    donor_name: 'Rajesh Sharma',
    donor_phone: '+91 98765 43210',
    donor_org: 'LPU Central Hostel Mess BH-4',
    food_name: 'Seasonal Vegetables & Potatoes',
    category: 'Raw Ingredients',
    quantity_kg: 18,
    quantity_servings: 50,
    prepared_time: new Date(demoCreatedAt).toISOString(),
    shelf_life_hours: 8,
    pickup_window_deadline: new Date(demoCreatedAt + 8 * 60 * 60 * 1000).toISOString(),
    notes: 'Uncut produce stored in clean crates.',
    latitude: 31.2554,
    longitude: 75.7049,
    address: 'Lovely Professional University, Phagwara, Punjab',
    status: 'available',
    created_at: new Date(demoCreatedAt).toISOString(),
    is_demo: true
  },
  {
    id: 'don-103',
    donor_id: 'donor-1',
    donor_email: 'haveli@punjabibhoj.com',
    donor_name: 'Jaspreet Singh',
    donor_phone: '+91 98140 22345',
    donor_org: 'Haveli Heritage Restaurant',
    food_name: 'Assorted Breads & Buns',
    category: 'Bakery',
    quantity_kg: 12,
    quantity_servings: 45,
    prepared_time: new Date(demoCreatedAt).toISOString(),
    shelf_life_hours: 10,
    pickup_window_deadline: new Date(demoCreatedAt + 10 * 60 * 60 * 1000).toISOString(),
    notes: 'Wrapped and ready for pickup.',
    latitude: 31.261,
    longitude: 75.731,
    address: 'GT Road, Phagwara, Punjab',
    status: 'available',
    created_at: new Date(demoCreatedAt).toISOString(),
    is_demo: true
  },
  {
    id: 'don-104',
    donor_id: 'donor-2',
    donor_email: 'hostel.mess@lpu.co.in',
    donor_name: 'Rajesh Sharma',
    donor_phone: '+91 98765 43210',
    donor_org: 'LPU Central Hostel Mess BH-4',
    food_name: 'Sealed Juice & Snack Packs',
    category: 'Packaged',
    quantity_kg: 15,
    quantity_servings: 60,
    prepared_time: new Date(demoCreatedAt).toISOString(),
    shelf_life_hours: 12,
    pickup_window_deadline: new Date(demoCreatedAt + 12 * 60 * 60 * 1000).toISOString(),
    notes: 'Sealed, shelf-stable surplus packs.',
    latitude: 31.248,
    longitude: 75.722,
    address: 'Model Town, Phagwara, Punjab',
    status: 'available',
    created_at: new Date(demoCreatedAt).toISOString(),
    is_demo: true
  }
];

export const DEMO_DONATION_IDS = new Set([
  'don-101',
  'don-102',
  'don-103',
  'don-104',
  'don-201',
  'don-202',
  'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa',
  'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb',
  'cccccccc-cccc-cccc-cccc-cccccccccccc',
  'dddddddd-dddd-dddd-dddd-dddddddddddd',
  'eeeeeeee-eeee-eeee-eeee-eeeeeeeeeeee',
  'ffffffff-ffff-ffff-ffff-ffffffffffff'
]);
