export const PROPERTY_CATEGORIES = [
  { value: 'Sale', label: 'Sale', prefix: 'S' },
  { value: 'Rental', label: 'Rental', prefix: 'R' },
];

export const PROPERTY_STATUSES = [
  'Available',
  'Sold',
  'Rented',
  'Inactive',
];

export const PROPERTY_TYPES = [
  'Flat / Apartment',
  'Independent House',
  'Row House',
  'Villa',
  'Bungalow',
  'Plot',
  'Commercial Office',
  'Shop',
  'Showroom',
  'Warehouse',
  'Industrial Property',
  'Other',
];

export const CONFIGURATIONS = [
  '1 RK / Studio',
  '1 BHK',
  '2 BHK',
  '2.5 BHK',
  '3 BHK',
  '4 BHK',
  '5+ BHK',
  'Duplex',
  'Penthouse',
  'Plot / Land',
  'Commercial Space',
  'Shop / Retail',
  'Office Space',
  'Warehouse / Shed',
  'N/A',
];

export const FURNISHING_OPTIONS = [
  'Unfurnished',
  'Semi-Furnished',
  'Fully Furnished',
];

export const FACING_DIRECTIONS = [
  'East',
  'West',
  'North',
  'South',
  'North-East',
  'North-West',
  'South-East',
  'South-West',
];

export const PARKING_OPTIONS = [
  'Covered',
  'Open',
  'Both (Covered & Open)',
  'None',
];

export const OWNERSHIP_TYPES = [
  'Freehold',
  'Leasehold',
  'Co-operative Society',
  'Builder / Developer',
  'Joint Ownership',
  'Power of Attorney',
  'Other',
];

export const AMENITIES_LIST = [
  'Lift',
  'Power Backup',
  'Security / CCTV',
  'Covered Parking',
  'Visitor Parking',
  'Gym',
  'Swimming Pool',
  'Clubhouse',
  'Garden / Park',
  'Children Play Area',
  'Gas Pipeline',
  '24x7 Water Supply',
  'Solar Panels',
  'Rainwater Harvesting',
  'Intercom',
  'EV Charging',
  'Corner Property',
  'Road Facing',
  'Vastu Compliant',
  'Gated Community',
  'Modular Kitchen',
  'AC Included',
  'Balcony View',
  'Fire Safety',
];

export const DEFAULT_NEARBY_CLUSTERS = [
  ['Gangapur Road', 'College Road', 'Anandvalli', 'Savarkar Nagar', 'Serene Meadows', 'Makhmalabad', 'Pipeline Road'],
  ['Indira Nagar', 'Govind Nagar', 'Rane Nagar', 'Pathardi Phata', 'Mahatma Nagar', 'Tidke Colony'],
  ['Panchavati', 'Adgaon', 'Mhasrul', 'Hirawadi', 'Dindori Road'],
  ['Nashik Road', 'Deolali', 'Jail Road', 'Upnagar', 'Chehdi'],
  ['Satpur', 'Ambad', 'MIDC', 'Kamathwade', 'Cidco', 'Trimurti Chowk'],
];

export const DEFAULT_SETTINGS = {
  agencyName: 'PropCode Desk',
  agencyTagline: 'Internal Property Inventory & Matching',
  agencyPhone: '+91 98230 00000',
  defaultCity: 'Nashik',
  currencySymbol: '₹',
  defaultViewMode: 'table',
  minMatchScore: 30,
  nearbyClusters: DEFAULT_NEARBY_CLUSTERS,
  showPrintOwnerDefault: true,
};

export const STATUS_STYLES = {
  Available: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  Sold: 'bg-rose-50 text-rose-700 border-rose-200',
  Rented: 'bg-indigo-50 text-indigo-700 border-indigo-200',
  Inactive: 'bg-slate-100 text-slate-600 border-slate-200',
};

export const CATEGORY_STYLES = {
  Sale: 'bg-teal-50 text-teal-800 border-teal-200',
  Rental: 'bg-blue-50 text-blue-800 border-blue-200',
};

export const MATCH_WEIGHTS = {
  propertyType: 20,
  configuration: 20,
  location: 25,
  budget: 15,
  area: 10,
  furnishingAmenities: 10,
};
