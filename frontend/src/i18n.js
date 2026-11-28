// India-First Localization, Currency (INR), IST Timezone, DD-MM-YYYY & Validators

const LANG_KEY = 'starlight_lang';
let currentLang = localStorage.getItem(LANG_KEY) || 'en';

export const SUPPORTED_LANGUAGES = [
  { code: 'en', label: 'English' },
  { code: 'hi', label: 'हिन्दी (Hindi)' },
  { code: 'te', label: 'తెలుగు (Telugu)' },
];

const TRANSLATIONS = {
  en: {
    brandSub: 'Indian Hospitality & Resorts',
    heroTitle: 'Discover India, Stay Comfortably.',
    heroSub: "Find your perfect stay across India's favourite destinations.",
    searchHotels: 'Search Hotels',
    destLabel: 'Destination / City',
    checkIn: 'Check-In',
    checkOut: 'Check-Out',
    adults: 'Adults',
    children: 'Children',
    rooms: 'Rooms',
    popularDest: 'Popular Destinations in India',
    luxuryResorts: 'Luxury Hotels & Heritage Resorts',
    budgetStays: 'Budget-Friendly & Standard Stays',
    businessFamily: 'Business & Family-Friendly Hotels',
    weekendGetaways: 'Weekend Getaways',
    specialOffers: 'Special Offers & Festive Deals',
    recentlyViewed: 'Recently Viewed Hotels',
    guestReviews: 'Verified Guest Reviews',
    bookNow: 'Book Now',
    viewDetails: 'View Details',
    perNight: '/ night',
    signIn: 'Sign In',
    signOut: 'Sign Out',
    demoPaymentNotice: 'Demonstration / Pending Payment Gateway Integration (Razorpay / Cashfree / PayU Ready). No real money is charged.',
  },
  hi: {
    brandSub: 'भारतीय आतिथ्य और रिसॉर्ट्स',
    heroTitle: 'भारत की खोज करें, आराम से ठहरें।',
    heroSub: 'भारत के पसंदीदा गंतव्यों में अपना आदर्श प्रवास खोजें।',
    searchHotels: 'होटल खोजें',
    destLabel: 'गंतव्य / शहर',
    checkIn: 'चेक-इन',
    checkOut: 'चेक-आउट',
    adults: 'वयस्क',
    children: 'बच्चे',
    rooms: 'कमरे',
    popularDest: 'भारत के लोकप्रिय गंतव्य',
    luxuryResorts: 'लक्ज़री होटल और हेरिटेज रिसॉर्ट्स',
    budgetStays: 'बजट और स्टैंडर्ड स्टे',
    businessFamily: 'बिज़नेस और फैमिली होटल',
    weekendGetaways: 'वीकेंड गेटअवे',
    specialOffers: 'विशेष ऑफ़र और त्योहार डील',
    recentlyViewed: 'हाल ही में देखे गए होटल',
    guestReviews: 'सत्यापित अतिथि समीक्षाएं',
    bookNow: 'अभी बुक करें',
    viewDetails: 'विवरण देखें',
    perNight: '/ रात',
    signIn: 'साइन इन',
    signOut: 'साइन आउट',
    demoPaymentNotice: 'डेमो / पेमेंट गेटवे एकीकरण लंबित (Razorpay / Cashfree / PayU तैयार)। कोई वास्तविक शुल्क नहीं।',
  },
  te: {
    brandSub: 'భారతీయ ఆతిథ్యం & రిసార్ట్స్',
    heroTitle: 'భారతదేశాన్ని అన్వేషించండి, సౌకర్యవంతంగా బస చేయండి.',
    heroSub: 'భారతదేశంలోని ఇష్టమైన గమ్యస్థానాలలో మీకు సరైన బసను కనుగొనండి.',
    searchHotels: 'హోటళ్లను వెతకండి',
    destLabel: 'గమ్యస్థానం / నగరం',
    checkIn: 'చెక్-ఇన్',
    checkOut: 'చెక్-అవుట్',
    adults: 'పెద్దలు',
    children: 'పిల్లలు',
    rooms: 'గదులు',
    popularDest: 'భారతదేశంలోని ప్రముఖ గమ్యస్థానాలు',
    luxuryResorts: 'లగ్జరీ హోటళ్లు & హెరిటేజ్ రిసార్ట్స్',
    budgetStays: 'బడ్జెట్ & స్టాండర్డ్ బసలు',
    businessFamily: 'బిజినెస్ & ఫ్యామిలీ హోటళ్లు',
    weekendGetaways: 'వీకెండ్ గెట్‌అవేలు',
    specialOffers: 'ప్రత్యేక ఆఫర్లు & పండుగ డీల్స్',
    recentlyViewed: 'ఇటీవల చూసిన హోటళ్లు',
    guestReviews: 'ధృవీకరించబడిన అతిథి సమీక్షలు',
    bookNow: 'ఇప్పుడే బుక్ చేయండి',
    viewDetails: 'వివరాలు చూడండి',
    perNight: '/ రాత్రి',
    signIn: 'సైన్ ఇన్',
    signOut: 'సైన్ అవుట్',
    demoPaymentNotice: 'డెమో / పేమెంట్ గేట్‌వే ఇంటిగ్రేషన్ పెండింగ్ (Razorpay / Cashfree / PayU రెడీ). నిజమైన చెల్లింపు జరగదు.',
  },
};

export function getLang() {
  return currentLang;
}

export function setLang(code) {
  currentLang = TRANSLATIONS[code] ? code : 'en';
  localStorage.setItem(LANG_KEY, currentLang);
}

export function t(key) {
  return (TRANSLATIONS[currentLang] && TRANSLATIONS[currentLang][key]) || TRANSLATIONS.en[key] || key;
}

export function formatINR(amount) {
  const num = Number(amount || 0);
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(num);
}

export function formatDateDDMMYYYY(isoDate) {
  if (!isoDate) return '—';
  const parts = String(isoDate).split('T')[0].split('-');
  if (parts.length !== 3) return isoDate;
  return `${parts[2]}-${parts[1]}-${parts[0]}`;
}

export function formatIST(dateTimeStr) {
  if (!dateTimeStr) return '—';
  const d = new Date(dateTimeStr);
  if (Number.isNaN(d.getTime())) return dateTimeStr;
  return d.toLocaleString('en-IN', {
    timeZone: 'Asia/Kolkata',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  }) + ' IST';
}

export function validateIndianMobile(phone) {
  if (!phone) return true;
  const cleaned = phone.replace(/[\s-]/g, '');
  return /^(\+91)?[6-9]\d{9}$/.test(cleaned);
}

export function validatePinCode(pin) {
  if (!pin) return true;
  return /^[1-9][0-9]{5}$/.test(pin.trim());
}

export const INDIAN_DESTINATIONS = [
  { city: 'Hyderabad', state: 'Telangana', tag: 'Charminar, HITEC City & Banjara Hills' },
  { city: 'Visakhapatnam', state: 'Andhra Pradesh', tag: 'RK Beach & Coastal Hills' },
  { city: 'Vijayawada', state: 'Andhra Pradesh', tag: 'Kanaka Durga & Business Hub' },
  { city: 'Bengaluru', state: 'Karnataka', tag: 'Garden City & Tech Corridor' },
  { city: 'Chennai', state: 'Tamil Nadu', tag: 'Marina Beach & Cultural Capital' },
  { city: 'Mumbai', state: 'Maharashtra', tag: 'Gateway of India & Marine Drive' },
  { city: 'Delhi', state: 'Delhi NCR', tag: 'Connaught Place & Heritage Sites' },
  { city: 'Goa', state: 'Goa', tag: 'Calangute, Baga & Coastal Resorts' },
  { city: 'Jaipur', state: 'Rajasthan', tag: 'Pink City Palaces & Forts' },
  { city: 'Kochi', state: 'Kerala', tag: 'Fort Kochi & Backwaters' },
  { city: 'Manali', state: 'Himachal Pradesh', tag: 'Himalayan Valleys & Snow Peaks' },
  { city: 'Varanasi', state: 'Uttar Pradesh', tag: 'Sacred Ghats & Heritage' },
];

export const HOTEL_CATEGORIES = [
  'Budget Hotels',
  'Standard Hotels',
  'Premium Hotels',
  'Luxury Hotels',
  'Resorts',
  'Heritage Hotels',
  'Boutique Hotels',
  'Business Hotels',
  'Homestays',
  'Beach Resorts',
  'Hill Station Resorts',
];

export const INDIAN_AMENITIES = [
  'Free Wi-Fi',
  'Free Breakfast',
  'Air Conditioning',
  'Parking',
  'Swimming Pool',
  'Restaurant',
  'Airport Transfer',
  'Family-Friendly',
  'Pet-Friendly',
];
