// ==============================================================================
// BHOOMI - PAN-INDIA REAL ESTATE MARKETPLACE
// Indian States, Cities & Top Localities Database
// ==============================================================================

export interface IndianCity {
  id: string;
  name: string;
  state: string;
  lat: number;
  lng: number;
  image: string;
  popularLocalities: string[];
}

export const TOP_INDIAN_CITIES: IndianCity[] = [
  {
    id: 'mumbai',
    name: 'Mumbai',
    state: 'Maharashtra',
    lat: 19.076,
    lng: 72.8777,
    image: 'https://images.unsplash.com/photo-1570168007204-dfb528c6958f?w=600&auto=format&fit=crop&q=80',
    popularLocalities: [
      'Bandra West',
      'Andheri West',
      'Juhu',
      'Worli',
      'Powai',
      'Lower Parel',
      'Borivali West',
      'Thane West',
      'Navi Mumbai'
    ]
  },
  {
    id: 'bengaluru',
    name: 'Bengaluru',
    state: 'Karnataka',
    lat: 12.9716,
    lng: 77.5946,
    image: 'https://images.unsplash.com/photo-1596176530529-78163a4f7af2?w=600&auto=format&fit=crop&q=80',
    popularLocalities: [
      'Whitefield',
      'Indiranagar',
      'Koramangala',
      'HSR Layout',
      'Sarjapur Road',
      'Electronic City',
      'Bellandur',
      'Hebbal',
      'Jayanagar'
    ]
  },
  {
    id: 'delhi-ncr',
    name: 'Delhi NCR',
    state: 'Delhi / Haryana / UP',
    lat: 28.6139,
    lng: 77.209,
    image: 'https://images.unsplash.com/photo-1587474260584-136574528ed5?w=600&auto=format&fit=crop&q=80',
    popularLocalities: [
      'Gurugram DLF Phase 1-5',
      'Cyber City',
      'Golf Course Extension',
      'Noida Sector 62',
      'Noida Expressway',
      'Greater Kailash',
      'Vasant Vihar',
      'Dwarka'
    ]
  },
  {
    id: 'hyderabad',
    name: 'Hyderabad',
    state: 'Telangana',
    lat: 17.385,
    lng: 78.4867,
    image: 'https://images.unsplash.com/photo-1605379399642-870262d3d051?w=600&auto=format&fit=crop&q=80',
    popularLocalities: [
      'Gachibowli',
      'HITEC City',
      'Madhapur',
      'Jubilee Hills',
      'Banjara Hills',
      'Kondapur',
      'Kukatpally',
      'Tellapur'
    ]
  },
  {
    id: 'pune',
    name: 'Pune',
    state: 'Maharashtra',
    lat: 18.5204,
    lng: 73.8567,
    image: 'https://images.unsplash.com/photo-1618773928121-c32242e63f39?w=600&auto=format&fit=crop&q=80',
    popularLocalities: [
      'Koregaon Park',
      'Kalyani Nagar',
      'Wakad',
      'Baner',
      'Hinjawadi',
      'Viman Nagar',
      'Kothrud',
      'Hadapsar'
    ]
  },
  {
    id: 'chennai',
    name: 'Chennai',
    state: 'Tamil Nadu',
    lat: 13.0827,
    lng: 80.2707,
    image: 'https://images.unsplash.com/photo-1582510003544-4d00b7f74220?w=600&auto=format&fit=crop&q=80',
    popularLocalities: [
      'OMR (Old Mahabalipuram Rd)',
      'Anna Nagar',
      'Adyar',
      'Besant Nagar',
      'Velachery',
      'ECR',
      'T. Nagar'
    ]
  }
];

export const ALL_INDIAN_STATES = [
  'Andhra Pradesh',
  'Assam',
  'Bihar',
  'Chandigarh',
  'Chhattisgarh',
  'Delhi',
  'Goa',
  'Gujarat',
  'Haryana',
  'Himachal Pradesh',
  'Jammu and Kashmir',
  'Jharkhand',
  'Karnataka',
  'Kerala',
  'Madhya Pradesh',
  'Maharashtra',
  'Odisha',
  'Punjab',
  'Rajasthan',
  'Tamil Nadu',
  'Telangana',
  'Uttar Pradesh',
  'Uttarakhand',
  'West Bengal'
];

export const AMENITIES_LIST = [
  'Lift',
  'Power Backup',
  '24x7 Security',
  'Gymnasium',
  'Swimming Pool',
  'Club House',
  'Covered Parking',
  'Children Play Area',
  'Intercom',
  'Piped Gas (PNG)',
  'EV Charging Station',
  'Rainwater Harvesting',
  'Vastu Compliant',
  'Wi-Fi / Internet',
  'Private Terrace / Garden',
  'Visitor Parking',
  'Servant Room',
  'Fire Safety Systems'
];
