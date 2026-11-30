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

export const INITIAL_DONATIONS = [];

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
