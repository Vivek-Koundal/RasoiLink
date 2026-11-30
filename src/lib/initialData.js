/**
 * Realistic Pre-Seeded Data centered around LPU / Phagwara / Jalandhar, Punjab
 * Reference Anchor: (31.2554, 75.7049)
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
    email: 'sarabjeet@goonjphagwara.org',
    full_name: 'Sarabjeet Kaur',
    phone: '+91 94172 88990',
    role: 'acceptor',
    organization_name: 'Goonj Seva Mission NGO',
    organization_type: 'ngo',
    latitude: 31.2480,
    longitude: 75.7220,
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
    latitude: 31.2480,
    longitude: 75.7220,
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
    latitude: 31.2610,
    longitude: 75.7310,
    capacity: '600 meals/day',
    verified: true
  }
];

export const INITIAL_DONATIONS = [
  {
    id: 'don-101',
    donor_id: 'donor-1',
    donor_name: 'Jaspreet Singh',
    donor_phone: '+91 98140 22345',
    donor_org: 'Haveli Heritage Restaurant',
    food_name: 'Fresh Dal Makhani, Shahi Paneer & 150 Tandoori Rotis',
    category: 'Cooked Meal',
    quantity_kg: 28.5,
    quantity_servings: 85,
    prepared_time: new Date(Date.now() - 50 * 60 * 1000).toISOString(),
    shelf_life_hours: 3.5,
    pickup_window_deadline: new Date(Date.now() + 2.5 * 60 * 60 * 1000).toISOString(),
    notes: 'Prepared for banquet lunch. Stored in heavy-duty food-grade insulated thermoware at 65°C.',
    latitude: 31.2589,
    longitude: 75.7122,
    address: 'Haveli Heritage Restaurant, GT Road, Phagwara',
    status: 'available',
    created_at: new Date(Date.now() - 50 * 60 * 1000).toISOString()
  },
  {
    id: 'don-102',
    donor_id: 'donor-2',
    donor_name: 'Rajesh Sharma',
    donor_phone: '+91 98765 43210',
    donor_org: 'LPU Central Hostel Mess BH-4',
    food_name: 'Steamed Basmati Rice & Rajma Gravy (Untouched Surplus)',
    category: 'Cooked Meal',
    quantity_kg: 42.0,
    quantity_servings: 120,
    prepared_time: new Date(Date.now() - 35 * 60 * 1000).toISOString(),
    shelf_life_hours: 4.0,
    pickup_window_deadline: new Date(Date.now() + 3.2 * 60 * 60 * 1000).toISOString(),
    notes: 'Untouched student mess lunch trays. Hygienically covered with aluminum foil.',
    latitude: 31.2554,
    longitude: 75.7049,
    address: 'LPU Campus BH-4 Dining Hall, Phagwara',
    status: 'available',
    created_at: new Date(Date.now() - 35 * 60 * 1000).toISOString()
  },
  {
    id: 'don-103',
    donor_id: 'donor-1',
    donor_name: 'Jaspreet Singh',
    donor_phone: '+91 98140 22345',
    donor_org: 'Bakers Delight & Patisserie',
    food_name: 'Artisan Multigrain Breads, Pav, Fruit Buns & Eggless Muffins',
    category: 'Bakery',
    quantity_kg: 16.0,
    quantity_servings: 55,
    prepared_time: new Date(Date.now() - 4 * 60 * 60 * 1000).toISOString(),
    shelf_life_hours: 18.0,
    pickup_window_deadline: new Date(Date.now() + 14 * 60 * 60 * 1000).toISOString(),
    notes: 'Baked fresh today morning. Packaged in moisture-resistant paper bags. 100% vegetarian.',
    latitude: 31.2512,
    longitude: 75.7001,
    address: 'Law Gate Market, Phagwara',
    status: 'available',
    created_at: new Date(Date.now() - 4 * 60 * 60 * 1000).toISOString()
  },
  {
    id: 'don-104',
    donor_id: 'donor-2',
    donor_name: 'Rajesh Sharma',
    donor_phone: '+91 98765 43210',
    donor_org: 'Golden Star Wholesale Mandi',
    food_name: 'Crates of Fresh Tomatoes, Bell Peppers, Cauliflower & Potatoes',
    category: 'Raw Ingredients',
    quantity_kg: 65.0,
    quantity_servings: 180,
    prepared_time: new Date(Date.now() - 8 * 60 * 60 * 1000).toISOString(),
    shelf_life_hours: 36.0,
    pickup_window_deadline: new Date(Date.now() + 28 * 60 * 60 * 1000).toISOString(),
    notes: 'B-grade farm fresh harvest from morning auction, 100% wholesome for community kitchens.',
    latitude: 31.2678,
    longitude: 75.6985,
    address: 'Subzi Mandi Yard, Phagwara Bypass',
    status: 'available',
    created_at: new Date(Date.now() - 8 * 60 * 60 * 1000).toISOString()
  },
  // Pre-seeded Verified Donation 1
  {
    id: 'don-201',
    donor_id: 'donor-1',
    donor_name: 'Jaspreet Singh',
    donor_phone: '+91 98140 22345',
    donor_org: 'Haveli Heritage Restaurant',
    food_name: 'Special Mix Veg Pulao & Boondi Raita',
    category: 'Cooked Meal',
    quantity_kg: 35.0,
    quantity_servings: 92,
    prepared_time: new Date(Date.now() - 48 * 60 * 60 * 1000).toISOString(),
    shelf_life_hours: 4.0,
    pickup_window_deadline: new Date(Date.now() - 44 * 60 * 60 * 1000).toISOString(),
    notes: 'Dinner banquet surplus distributed to temporary shelter workers.',
    latitude: 31.2589,
    longitude: 75.7122,
    address: 'NH-1 GT Road, Phagwara',
    status: 'verified',
    requested_by_acceptor_id: 'acceptor-1',
    requested_by_acceptor_name: 'Goonj Seva Mission NGO (Sarabjeet Kaur)',
    requested_by_acceptor_phone: '+91 94172 88990',
    reserved_at: new Date(Date.now() - 47 * 60 * 60 * 1000).toISOString(),
    picked_up_at: new Date(Date.now() - 46 * 60 * 60 * 1000).toISOString(),
    verified_at: new Date(Date.now() - 43 * 60 * 60 * 1000).toISOString(),
    proof_data: {
      photo_url: 'https://images.unsplash.com/photo-1488521787991-ed7bbaae773c?auto=format&fit=crop&w=800&q=80',
      beneficiary_count: 92,
      distribution_notes: 'Delivered hot to 92 children and migrant laborers at Sugar Mill Chowk shelter.',
      verified_at: new Date(Date.now() - 43 * 60 * 60 * 1000).toISOString()
    },
    created_at: new Date(Date.now() - 48 * 60 * 60 * 1000).toISOString()
  },
  // Pre-seeded Verified Donation 2
  {
    id: 'don-202',
    donor_id: 'donor-2',
    donor_name: 'Rajesh Sharma',
    donor_phone: '+91 98765 43210',
    donor_org: 'LPU Central Hostel Mess BH-4',
    food_name: 'Nutritious Moong Dal Khichdi & Aloo Gobi Sabzi',
    category: 'Cooked Meal',
    quantity_kg: 50.0,
    quantity_servings: 145,
    prepared_time: new Date(Date.now() - 72 * 60 * 60 * 1000).toISOString(),
    shelf_life_hours: 4.5,
    pickup_window_deadline: new Date(Date.now() - 67 * 60 * 60 * 1000).toISOString(),
    notes: 'Hostel mess surplus distributed to Rain Basera night shelter.',
    latitude: 31.2554,
    longitude: 75.7049,
    address: 'LPU Campus, Phagwara',
    status: 'verified',
    requested_by_acceptor_id: 'acceptor-2',
    requested_by_acceptor_name: 'Robin Hood Army Phagwara (Amanjot Verma)',
    requested_by_acceptor_phone: '+91 98881 12345',
    reserved_at: new Date(Date.now() - 71 * 60 * 60 * 1000).toISOString(),
    picked_up_at: new Date(Date.now() - 70 * 60 * 60 * 1000).toISOString(),
    verified_at: new Date(Date.now() - 67 * 60 * 60 * 1000).toISOString(),
    proof_data: {
      photo_url: 'https://images.unsplash.com/photo-1593113598332-cd288d649433?auto=format&fit=crop&w=800&q=80',
      beneficiary_count: 145,
      distribution_notes: 'Served warm to 145 homeless citizens at municipal night shelter.',
      verified_at: new Date(Date.now() - 67 * 60 * 60 * 1000).toISOString()
    },
    created_at: new Date(Date.now() - 72 * 60 * 60 * 1000).toISOString()
  }
];
