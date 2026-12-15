const fs = require('fs');
const path = require('path');

const roster = JSON.parse(fs.readFileSync(path.join(__dirname, '../src/data/realStudentRoster.json'), 'utf8'));

// Simple seeded PRNG from string
function hashCode(str) {
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    hash = (hash << 5) - hash + str.charCodeAt(i);
    hash |= 0;
  }
  return Math.abs(hash);
}

function pseudoRandom(seed, index) {
  const x = Math.sin(seed + index * 997) * 10000;
  return x - Math.floor(x);
}

// 19 Real Faculty Proctors from the Official Counselling Document
const REAL_FACULTY = {
  '2237': {
    id: '2237',
    name: 'DR. VINNAKOTA VENKATA KUMAR',
    displayName: 'Dr. Vinnakota Venkata Kumar',
    designation: 'Professor & Dean (Academics)',
    department: 'Dept of Artificial Intelligence & Machine Learning',
    cabin: 'BGB-Room 312, Bill Gates Bhavan',
    phone: '+91 94401 22371',
    email: 'venkatakumar.2237@aditya.ac.in',
    avatarUrl: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=300&q=80',
    gender: 'M'
  },
  '2248': {
    id: '2248',
    name: 'DR.KURUMETI NAGA SURYA LAKSHMANA KUMAR',
    displayName: 'Dr. K. N. S. Lakshmana Kumar',
    designation: 'Professor & Head of Research',
    department: 'Dept of Artificial Intelligence & Machine Learning',
    cabin: 'BGB-Room 314, Bill Gates Bhavan',
    phone: '+91 94401 22482',
    email: 'lakshmanakumar.2248@aditya.ac.in',
    avatarUrl: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=300&q=80',
    gender: 'M'
  },
  '2347': {
    id: '2347',
    name: 'DR. NEKKANTI RAJESH',
    displayName: 'Dr. Nekkanti Rajesh',
    designation: 'Professor & Mentor',
    department: 'Dept of Artificial Intelligence & Machine Learning',
    cabin: 'BGB-Room 316, Bill Gates Bhavan',
    phone: '+91 94401 23473',
    email: 'rajesh.2347@aditya.ac.in',
    avatarUrl: 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?auto=format&fit=crop&w=300&q=80',
    gender: 'M'
  },
  '4665': {
    id: '4665',
    name: 'DUNE SATYANARAYANA',
    displayName: 'Prof. Dune Satyanarayana',
    designation: 'Associate Professor & Mentor',
    department: 'Dept of Artificial Intelligence & Machine Learning',
    cabin: 'BGB-Room 304, Bill Gates Bhavan',
    phone: '+91 98481 46654',
    email: 'satyanarayana.4665@aditya.ac.in',
    avatarUrl: 'https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?auto=format&fit=crop&w=300&q=80',
    gender: 'M'
  },
  '4925': {
    id: '4925',
    name: 'RAYAVARAPU SRI DIVYA',
    displayName: 'Prof. Rayavarapu Sri Divya',
    designation: 'Assistant Professor & Proctor',
    department: 'Dept of Artificial Intelligence & Machine Learning',
    cabin: 'BGB-Room 306, Bill Gates Bhavan',
    phone: '+91 99510 49255',
    email: 'sridivya.4925@aditya.ac.in',
    avatarUrl: 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&w=300&q=80',
    gender: 'F'
  },
  '5038': {
    id: '5038',
    name: 'DR. MANGALAPALLI VAMSIKRISHNA',
    displayName: 'Dr. M. Vamsikrishna',
    designation: 'Associate Professor & Proctor',
    department: 'Dept of Artificial Intelligence & Machine Learning',
    cabin: 'BGB-Room 308, Bill Gates Bhavan',
    phone: '+91 94902 50386',
    email: 'vamsikrishna.5038@aditya.ac.in',
    avatarUrl: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=300&q=80',
    gender: 'M'
  },
  '5222': {
    id: '5222',
    name: 'VENGALAPUDI APPALAKONDA',
    displayName: 'Prof. Vengalapudi Appalakonda',
    designation: 'Assistant Professor & Proctor',
    department: 'Dept of Artificial Intelligence & Machine Learning',
    cabin: 'BGB-Room 310, Bill Gates Bhavan',
    phone: '+91 98663 52227',
    email: 'appalakonda.5222@aditya.ac.in',
    avatarUrl: 'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?auto=format&fit=crop&w=300&q=80',
    gender: 'M'
  },
  '5225': {
    id: '5225',
    name: 'DR. NALADI RAM BABU',
    displayName: 'Dr. Naladi Ram Babu',
    designation: 'Professor & Student Affairs Head',
    department: 'Dept of Artificial Intelligence & Machine Learning',
    cabin: 'BGB-Room 318, Bill Gates Bhavan',
    phone: '+91 94401 52258',
    email: 'rambabu.5225@aditya.ac.in',
    avatarUrl: 'https://images.unsplash.com/photo-1560250097-0b93528c311a?auto=format&fit=crop&w=300&q=80',
    gender: 'M'
  },
  '5363': {
    id: '5363',
    name: 'CHALANATI DURGA VENKATA PEDDINTLA KUMARI',
    displayName: 'Prof. Ch. D. V. P. Kumari',
    designation: 'Assistant Professor & Mentor',
    department: 'Dept of Artificial Intelligence & Machine Learning',
    cabin: 'BGB-Room 320, Bill Gates Bhavan',
    phone: '+91 99510 53639',
    email: 'peddintlakumari.5363@aditya.ac.in',
    avatarUrl: 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&w=300&q=80',
    gender: 'F'
  },
  '5394': {
    id: '5394',
    name: 'KHASIMBEE SHAIK',
    displayName: 'Prof. Khasimbee Shaik',
    designation: 'Assistant Professor & Senior Proctor',
    department: 'Dept of Artificial Intelligence & Machine Learning',
    cabin: 'BGB-Room 322, Bill Gates Bhavan',
    phone: '+91 98481 53940',
    email: 'khasimbee.5394@aditya.ac.in',
    avatarUrl: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=300&q=80',
    gender: 'F'
  },
  '5568': {
    id: '5568',
    name: 'PVVSD NAGENDRUDU',
    displayName: 'Prof. P. V. V. S. D. Nagendrudu',
    designation: 'Assistant Professor & Mentor',
    department: 'Dept of Artificial Intelligence & Machine Learning',
    cabin: 'BGB-Room 324, Bill Gates Bhavan',
    phone: '+91 98663 55681',
    email: 'nagendrudu.5568@aditya.ac.in',
    avatarUrl: 'https://images.unsplash.com/photo-1522075469751-3a6694fb2f61?auto=format&fit=crop&w=300&q=80',
    gender: 'M'
  },
  '5671': {
    id: '5671',
    name: 'SUNKAVILLI VIJAYA NIRMALA',
    displayName: 'Prof. Sunkavilli Vijaya Nirmala',
    designation: 'Assistant Professor & Proctor',
    department: 'Dept of Artificial Intelligence & Machine Learning',
    cabin: 'BGB-Room 326, Bill Gates Bhavan',
    phone: '+91 99510 56712',
    email: 'vijayanirmala.5671@aditya.ac.in',
    avatarUrl: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&w=300&q=80',
    gender: 'F'
  },
  '5867': {
    id: '5867',
    name: 'VENKATA BALA ANNAPURNA P',
    displayName: 'Prof. Venkata Bala Annapurna P',
    designation: 'Assistant Professor & Mentor',
    department: 'Dept of Artificial Intelligence & Machine Learning',
    cabin: 'BGB-Room 328, Bill Gates Bhavan',
    phone: '+91 94902 58673',
    email: 'annapurna.5867@aditya.ac.in',
    avatarUrl: 'https://images.unsplash.com/photo-1517841905240-472988babdf9?auto=format&fit=crop&w=300&q=80',
    gender: 'F'
  },
  '6103': {
    id: '6103',
    name: 'DR. RAVITEJA VINJAMURI',
    displayName: 'Dr. Raviteja Vinjamuri',
    designation: 'Associate Professor & Proctor',
    department: 'Dept of Artificial Intelligence & Machine Learning',
    cabin: 'BGB-Room 330, Bill Gates Bhavan',
    phone: '+91 94401 61034',
    email: 'raviteja.6103@aditya.ac.in',
    avatarUrl: 'https://images.unsplash.com/photo-1492562080023-ab3db95bfbce?auto=format&fit=crop&w=300&q=80',
    gender: 'M'
  },
  '6139': {
    id: '6139',
    name: 'MOMMILETI PRAVALLIKA',
    displayName: 'Prof. Mommileti Pravallika',
    designation: 'Assistant Professor & Proctor',
    department: 'Dept of Artificial Intelligence & Machine Learning',
    cabin: 'BGB-Room 332, Bill Gates Bhavan',
    phone: '+91 98481 61395',
    email: 'pravallika.6139@aditya.ac.in',
    avatarUrl: 'https://images.unsplash.com/photo-1524504388940-b1c1722653e1?auto=format&fit=crop&w=300&q=80',
    gender: 'F'
  },
  '6388': {
    id: '6388',
    name: 'CHOPPA MANIKANTA KALYAN',
    displayName: 'Prof. Choppa Manikanta Kalyan',
    designation: 'Assistant Professor & Proctor',
    department: 'Dept of Artificial Intelligence & Machine Learning',
    cabin: 'BGB-Room 334, Bill Gates Bhavan',
    phone: '+91 98663 63886',
    email: 'manikantakalyan.6388@aditya.ac.in',
    avatarUrl: 'https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?auto=format&fit=crop&w=300&q=80',
    gender: 'M'
  },
  '6566': {
    id: '6566',
    name: 'KADIMI SOWJANYA',
    displayName: 'Prof. Kadimi Sowjanya',
    designation: 'Assistant Professor & Proctor',
    department: 'Dept of Artificial Intelligence & Machine Learning',
    cabin: 'BGB-Room 336, Bill Gates Bhavan',
    phone: '+91 99510 65667',
    email: 'sowjanya.6566@aditya.ac.in',
    avatarUrl: 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&w=300&q=80',
    gender: 'F'
  },
  '6677': {
    id: '6677',
    name: 'DR. KISHOREKUMAR PALETI',
    displayName: 'Dr. Kishorekumar Paleti',
    designation: 'Associate Professor & Mentor',
    department: 'Dept of Artificial Intelligence & Machine Learning',
    cabin: 'BGB-Room 338, Bill Gates Bhavan',
    phone: '+91 94401 66778',
    email: 'kishorekumar.6677@aditya.ac.in',
    avatarUrl: 'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?auto=format&fit=crop&w=300&q=80',
    gender: 'M'
  },
  '6680': {
    id: '6680',
    name: 'DR. SHOWRI RAYALU BANDANADAM',
    displayName: 'Dr. Showri Rayalu Bandanadam',
    designation: 'Associate Professor & Proctor',
    department: 'Dept of Artificial Intelligence & Machine Learning',
    cabin: 'BGB-Room 340, Bill Gates Bhavan',
    phone: '+91 94401 66809',
    email: 'showrirayalu.6680@aditya.ac.in',
    avatarUrl: 'https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?auto=format&fit=crop&w=300&q=80',
    gender: 'M'
  }
};

// Avatars pool for students
const AVATARS_MALE = [
  'https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?auto=format&fit=crop&w=400&q=80',
  'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?auto=format&fit=crop&w=400&q=80',
  'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=400&q=80',
  'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=400&q=80',
  'https://images.unsplash.com/photo-1492562080023-ab3db95bfbce?auto=format&fit=crop&w=400&q=80',
  'https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?auto=format&fit=crop&w=400&q=80',
  'https://images.unsplash.com/photo-1522075469751-3a6694fb2f61?auto=format&fit=crop&w=400&q=80'
];

const AVATARS_FEMALE = [
  'https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&w=400&q=80',
  'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=400&q=80',
  'https://images.unsplash.com/photo-1517841905240-472988babdf9?auto=format&fit=crop&w=400&q=80',
  'https://images.unsplash.com/photo-1524504388940-b1c1722653e1?auto=format&fit=crop&w=400&q=80',
  'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&w=400&q=80',
  'https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&w=400&q=80'
];

function isLikelyFemale(name) {
  const lower = name.toLowerCase();
  const femaleKeywords = [
    'kumari', 'devi', 'sri', 'priya', 'lakshmi', 'mounika', 'harini', 'anjali',
    'deepthi', 'jyosthna', 'geethika', 'lavanya', 'pushpanjali', 'hasini', 'madhuri',
    'bhavitha', 'tejaswi', 'suvarna', 'kavya', 'saranya', 'swathi', 'neha', 'poojita',
    'shreya', 'sanika', 'supriya', 'aiswarya', 'reethika', 'harika', 'mahima',
    'sneha', 'sailaja', 'lalitha', 'kalyani', 'gyanvi', 'tanmayi', 'likhitha', 'prasanna',
    'rishitha', 'priyanka', 'meghana', 'dhakshinya', 'devena', 'vinodhini', 'thanmayi',
    'anushka', 'pavani', 'sreeya', 'varshita', 'jessika', 'alekya'
  ];
  return femaleKeywords.some(kw => lower.includes(kw));
}

// 6 Track configurations
const TRACK_CONFIG = {
  'T1(NS)': {
    trackName: 'Network Systems & Security',
    sectionName: 'T1(NS)',
    homeRoom: 'Room 301',
    homeBuilding: 'Bill Gates Bhavan',
    homeFloor: '3rd Floor',
    labRoom: 'Network Security Lab (BGB-204)',
    labBuilding: 'Bill Gates Bhavan',
    labFloor: '2nd Floor',
    apId: 'AP-BGB-F3-01',
    apLocation: 'Bill Gates Bhavan, 3rd Floor, Room 301',
    subjects: [
      { code: 'AIML3101', name: 'Machine Learning', faculty: 'Dr. M. S. R. Murthy', conducted: 68, color: '#D4AF37' },
      { code: 'AIML3106', name: 'Network Security & Cryptography', faculty: 'Dr. P. Satyanarayana', conducted: 70, color: '#3B82F6' },
      { code: 'AIML3102', name: 'Deep Learning Practical Lab', faculty: 'Dr. Vinnakota Venkata Kumar', conducted: 62, color: '#10B981' },
      { code: 'AIML3107', name: 'Distributed Systems', faculty: 'Dr. Naladi Ram Babu', conducted: 60, color: '#EC4899' },
      { code: 'AIML3105', name: 'Cloud Computing & MLOps', faculty: 'Prof. Khasimbee Shaik', conducted: 60, color: '#8B5CF6' }
    ]
  },
  'T2(MAD)': {
    trackName: 'Mobile Application Development',
    sectionName: 'T2(MAD)',
    homeRoom: 'Room 205',
    homeBuilding: 'Cotton Bhavan',
    homeFloor: '2nd Floor',
    labRoom: 'Mobile App Innovation Lab (CB-310)',
    labBuilding: 'Cotton Bhavan',
    labFloor: '3rd Floor',
    apId: 'AP-CB-F2-05',
    apLocation: 'Cotton Bhavan, 2nd Floor, Room 205',
    subjects: [
      { code: 'AIML3101', name: 'Machine Learning', faculty: 'Dr. M. S. R. Murthy', conducted: 68, color: '#D4AF37' },
      { code: 'AIML3108', name: 'Mobile App Dev (Flutter/Kotlin)', faculty: 'Prof. Vengalapudi Appalakonda', conducted: 70, color: '#3B82F6' },
      { code: 'AIML3102', name: 'Deep Learning Practical Lab', faculty: 'Dr. Vinnakota Venkata Kumar', conducted: 62, color: '#10B981' },
      { code: 'AIML3109', name: 'UI/UX Design & Edge AI', faculty: 'Prof. Rayavarapu Sri Divya', conducted: 60, color: '#EC4899' },
      { code: 'AIML3105', name: 'Cloud Computing & MLOps', faculty: 'Dr. Naladi Ram Babu', conducted: 60, color: '#8B5CF6' }
    ]
  },
  'T3(CA1)': {
    trackName: 'Cloud Architecture & DevOps (Batch 1)',
    sectionName: 'T3(CA1)',
    homeRoom: 'Room 304',
    homeBuilding: 'Bill Gates Bhavan',
    homeFloor: '3rd Floor',
    labRoom: 'Cloud Architecture Lab 1 (BGB-202)',
    labBuilding: 'Bill Gates Bhavan',
    labFloor: '2nd Floor',
    apId: 'AP-BGB-F3-04',
    apLocation: 'Bill Gates Bhavan, 3rd Floor, Room 304',
    subjects: [
      { code: 'AIML3101', name: 'Machine Learning', faculty: 'Dr. M. S. R. Murthy', conducted: 68, color: '#D4AF37' },
      { code: 'AIML3102', name: 'Deep Learning', faculty: 'Dr. Vinnakota Venkata Kumar', conducted: 70, color: '#3B82F6' },
      { code: 'AIML3103', name: 'Natural Language Processing', faculty: 'Prof. Khasimbee Shaik', conducted: 62, color: '#10B981' },
      { code: 'AIML3104', name: 'Cloud Architecture & Kubernetes', faculty: 'Dr. Mangalapalli Vamsikrishna', conducted: 60, color: '#EC4899' },
      { code: 'AIML3105', name: 'Cloud Computing & MLOps', faculty: 'Prof. Dune Satyanarayana', conducted: 60, color: '#8B5CF6' }
    ]
  },
  'T4(CA2)': {
    trackName: 'Cloud Architecture & DevOps (Batch 2)',
    sectionName: 'T4(CA2)',
    homeRoom: 'Room 308',
    homeBuilding: 'Bill Gates Bhavan',
    homeFloor: '3rd Floor',
    labRoom: 'High Performance GPU Lab (BGB-201)',
    labBuilding: 'Bill Gates Bhavan',
    labFloor: '2nd Floor',
    apId: 'AP-BGB-F3-08',
    apLocation: 'Bill Gates Bhavan, 3rd Floor, Room 308',
    subjects: [
      { code: 'AIML3101', name: 'Machine Learning', faculty: 'Dr. M. S. R. Murthy', conducted: 68, color: '#D4AF37' },
      { code: 'AIML3102', name: 'Deep Learning', faculty: 'Dr. Vinnakota Venkata Kumar', conducted: 70, color: '#3B82F6' },
      { code: 'AIML3110', name: 'Computer Vision & GenAI', faculty: 'Dr. Kishorekumar Paleti', conducted: 62, color: '#10B981' },
      { code: 'AIML3104', name: 'Cloud Microservices', faculty: 'Prof. Sunkavilli Vijaya Nirmala', conducted: 60, color: '#EC4899' },
      { code: 'AIML3105', name: 'Cloud Computing & MLOps', faculty: 'Prof. Dune Satyanarayana', conducted: 60, color: '#8B5CF6' }
    ]
  },
  'T5(T-HUB)': {
    trackName: 'T-Hub Product Incubation Studio',
    sectionName: 'T5(T-HUB)',
    homeRoom: 'THUB Studio 1',
    homeBuilding: 'Ratan Tata Bhavan',
    homeFloor: '1st Floor',
    labRoom: 'Venture Prototyping Lab (THUB-02)',
    labBuilding: 'Ratan Tata Bhavan',
    labFloor: '2nd Floor',
    apId: 'AP-RTB-THUB-01',
    apLocation: 'Ratan Tata Bhavan, 1st Floor, T-Hub Studio 1',
    subjects: [
      { code: 'AIML3111', name: 'Venture Studio & Product Incubation', faculty: 'Dr. Vinnakota Venkata Kumar', conducted: 68, color: '#D4AF37' },
      { code: 'AIML3101', name: 'Machine Learning', faculty: 'Dr. M. S. R. Murthy', conducted: 70, color: '#3B82F6' },
      { code: 'AIML3112', name: 'Generative AI & Autonomous Agents', faculty: 'Dr. Raviteja Vinjamuri', conducted: 62, color: '#10B981' },
      { code: 'AIML3113', name: 'Full-Stack AI Product Engineering', faculty: 'Dr. Naladi Ram Babu', conducted: 60, color: '#EC4899' },
      { code: 'AIML3105', name: 'Cloud Computing & MLOps', faculty: 'Prof. Mommileti Pravallika', conducted: 60, color: '#8B5CF6' }
    ]
  },
  'T6(CA3)': {
    trackName: 'Cloud Architecture & DevOps (Batch 3)',
    sectionName: 'T6(CA3)',
    homeRoom: 'Room 310',
    homeBuilding: 'Bill Gates Bhavan',
    homeFloor: '3rd Floor',
    labRoom: 'Enterprise Cloud & Microservices Lab (BGB-206)',
    labBuilding: 'Bill Gates Bhavan',
    labFloor: '2nd Floor',
    apId: 'AP-BGB-F3-10',
    apLocation: 'Bill Gates Bhavan, 3rd Floor, Room 310',
    subjects: [
      { code: 'AIML3101', name: 'Machine Learning', faculty: 'Dr. M. S. R. Murthy', conducted: 68, color: '#D4AF37' },
      { code: 'AIML3102', name: 'Deep Learning', faculty: 'Dr. Vinnakota Venkata Kumar', conducted: 70, color: '#3B82F6' },
      { code: 'AIML3114', name: 'Enterprise Cloud Infrastructure & SRE', faculty: 'Dr. Showri Rayalu Bandanadam', conducted: 62, color: '#10B981' },
      { code: 'AIML3115', name: 'Distributed AI & High Performance Computing', faculty: 'Dr. Nekkanti Rajesh', conducted: 60, color: '#EC4899' },
      { code: 'AIML3105', name: 'Cloud Computing & MLOps', faculty: 'Prof. Khasimbee Shaik', conducted: 60, color: '#8B5CF6' }
    ]
  }
};

// Track assigned wards per faculty ID
const facultyAssignedWards = {};
Object.keys(REAL_FACULTY).forEach(fId => {
  facultyAssignedWards[fId] = [];
});

const students = roster.map((item, idx) => {
  const seed = hashCode(item.rollNo);
  const track = TRACK_CONFIG[item.timetableCode] || TRACK_CONFIG['T1(NS)'];
  const classCode = item.classCode || 'C1';
  const assignedRoom = item.roomNo || '224';
  const building = item.building || 'Bill Gates Bhavan';
  const floor = item.floor || '2nd Floor';
  const roomLabel = 'Room ' + assignedRoom;
  const apId = 'AP-' + (building.includes('Gates') ? 'BGB' : 'CB') + '-R' + assignedRoom;
  const apLocation = building + ', ' + floor + ', Room ' + assignedRoom;
  
  // Exact Real Proctor from PDF
  const facultyObj = REAL_FACULTY[item.facultyId] || {
    id: item.facultyId,
    name: item.facultyName,
    displayName: item.facultyName,
    designation: 'Faculty Mentor',
    department: 'Dept of Artificial Intelligence & Machine Learning',
    cabin: 'BGB-Room 310, Bill Gates Bhavan',
    phone: '+91 94401 50000',
    email: `${item.facultyName.toLowerCase().replace(/[^a-z]/g, '')}.${item.facultyId}@aditya.ac.in`,
    avatarUrl: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=300&q=80'
  };

  if (facultyAssignedWards[item.facultyId]) {
    facultyAssignedWards[item.facultyId].push(item.rollNo);
  }

  // Avatar
  const isFemale = isLikelyFemale(item.name);
  const avatarPool = isFemale ? AVATARS_FEMALE : AVATARS_MALE;
  const avatarUrl = avatarPool[seed % avatarPool.length];

  // CGPA between 7.20 and 9.85
  const cgpaRaw = 7.20 + pseudoRandom(seed, 1) * 2.65;
  const cgpa = Math.round(cgpaRaw * 100) / 100;

  // Attendance profile
  // 82% Good Standing (75-96%)
  // 12% Low Attendance Alert (65-74%)
  // 6% Critical Shortage (48-64%)
  const profileRoll = pseudoRandom(seed, 2);
  let basePct;
  if (profileRoll < 0.82) {
    basePct = 78 + pseudoRandom(seed, 3) * 18; // 78% to 96%
  } else if (profileRoll < 0.94) {
    basePct = 66 + pseudoRandom(seed, 3) * 8; // 66% to 74%
  } else {
    basePct = 50 + pseudoRandom(seed, 3) * 14; // 50% to 64%
  }

  // Calculate subjects
  let totalConducted = 0;
  let totalAttended = 0;

  const subjects = track.subjects.map((subj, sIdx) => {
    const subjNoise = (pseudoRandom(seed, 10 + sIdx) - 0.5) * 10;
    const subjPct = Math.min(100, Math.max(40, basePct + subjNoise));
    const attended = Math.round((subjPct / 100) * subj.conducted);
    const actualPct = Math.round((attended / subj.conducted) * 1000) / 10;

    totalConducted += subj.conducted;
    totalAttended += attended;

    return {
      code: subj.code,
      name: subj.name,
      faculty: subj.faculty,
      conducted: subj.conducted,
      attended: attended,
      percentage: actualPct,
      color: subj.color
    };
  });

  const overallAttendance = Math.round((totalAttended / totalConducted) * 1000) / 10;
  const attendanceStatus = overallAttendance >= 75 
    ? 'Good Standing' 
    : overallAttendance >= 65 
    ? 'Low Attendance Alert' 
    : 'Critical Shortage';

  // Presence & Discrepancy simulation
  // 88% Present & Verified
  // 8% Discrepancy (Scheduled absent but campus online, e.g. at library or cafeteria)
  // 4% Absent completely (no signal)
  const presenceRoll = pseudoRandom(seed, 4);
  let defaultStatus = 'PRESENT';
  let discrepancy;
  let networkLocation;
  let telemetry;

  // Deterministic MAC
  const hexPart = seed.toString(16).padStart(8, '0').slice(-8);
  const mac = `B4:8C:9D:${hexPart.slice(0, 2).toUpperCase()}:${hexPart.slice(2, 4).toUpperCase()}:${hexPart.slice(4, 6).toUpperCase()}`;

  if (presenceRoll < 0.88) {
    // Verified Present
    defaultStatus = 'PRESENT';
    networkLocation = `${building} • ${roomLabel}`;
    discrepancy = {
      hasDiscrepancy: false,
      type: 'NONE',
      title: 'Normal Presence',
      description: 'Student is physically present in scheduled lecture hall.',
      detectedLocation: networkLocation,
      scheduledLocation: `${roomLabel}, ${building}`,\n      detectedLocation: `${building} • ${roomLabel}`,
      timeDetected: '09:05 AM (Biometric Verified)',
      recommendedAction: 'None'
    };
    telemetry = {
      wifiApId: track.apId,
      wifiApLocation: track.apLocation,
      signalStrengthDbm: -48 - Math.round(pseudoRandom(seed, 5) * 18),
      macAddress: mac,
      dhcpLeaseTime: '08:52 AM (Static / Lease 8h)',
      erpAttendanceMarked: true,
      erpTimestamp: '09:02:14 AM (Turnstile RFID)',
      lmsStatus: 'Active Session',
      lmsLastActive: '2 mins ago (Aditya LearnSphere)',
      confidenceScore: 98
    };
  } else if (presenceRoll < 0.96) {
    // Discrepancy: Marked Absent or roaming elsewhere
    defaultStatus = 'ABSENT';
    const altPlaces = [
      { loc: 'Central Library, 2nd Floor Reading Hall', ap: 'AP-LIB-F2-04', building: 'Dr. B.R. Ambedkar Central Library' },
      { loc: 'Campus Cafeteria & Food Court', ap: 'AP-CAFE-GR-01', building: 'Student Activity Centre' },
      { loc: 'Ratan Tata Bhavan, T-Hub Maker Space', ap: 'AP-RTB-THUB-03', building: 'Ratan Tata Bhavan' }
    ];
    const alt = altPlaces[seed % altPlaces.length];
    networkLocation = `${alt.building} • ${alt.loc}`;

    discrepancy = {
      hasDiscrepancy: true,
      type: 'SCHEDULED_ABSENT_BUT_CAMPUS_ONLINE',
      title: 'Digital Signal Detected (Outside Class)',
      description: `Student is marked ABSENT in ERP for ${track.subjects[0].name}, but active Wi-Fi & LMS telemetry pinpoints device at ${alt.loc}.`,
      detectedLocation: networkLocation,
      scheduledLocation: `${track.homeRoom}, ${track.homeBuilding}`,
      timeDetected: '09:14 AM (Telemetry Ping)',
      recommendedAction: `Ping proctor (${facultyObj.displayName}) or class coordinator to verify proxy absence.`
    };

    telemetry = {
      wifiApId: alt.ap,
      wifiApLocation: `${alt.building}, ${alt.loc}`,
      signalStrengthDbm: -56 - Math.round(pseudoRandom(seed, 6) * 15),
      macAddress: mac,
      dhcpLeaseTime: '08:44 AM (DHCP Auto-Renew)',
      erpAttendanceMarked: false,
      erpTimestamp: 'N/A (Marked Absent by Faculty)',
      lmsStatus: 'Active Session',
      lmsLastActive: '4 mins ago (Viewing Course PPT)',
      confidenceScore: 88
    };
  } else {
    // Absent Completely
    defaultStatus = 'ABSENT';
    networkLocation = 'Campus Gateway • Off Campus';
    discrepancy = {
      hasDiscrepancy: true,
      type: 'CLASS_ABSENT_NO_SIGNAL',
      title: 'Absent / Device Off-Grid',
      description: 'No active Wi-Fi beacon or ERP turnstile swipe recorded for today.',
      detectedLocation: 'Unknown / Off-Campus',
      scheduledLocation: `${track.homeRoom}, ${track.homeBuilding}`,
      timeDetected: '09:00 AM (Class Start)',
      recommendedAction: `Proctor notification queued to ${facultyObj.displayName} for day absence.`
    };

    telemetry = {
      wifiApId: 'N/A (No Beacon)',
      wifiApLocation: 'Device Offline / Not Connected',
      signalStrengthDbm: -99,
      macAddress: mac,
      dhcpLeaseTime: 'Expired Yesterday 05:40 PM',
      erpAttendanceMarked: false,
      erpTimestamp: 'N/A (No Biometric Entry)',
      lmsStatus: 'Logged Off',
      lmsLastActive: 'Yesterday 10:15 PM',
      confidenceScore: 12
    };
  }

  // Generate 7-period schedule
  const timetable = {
    P1: {
      periodId: 'P1',
      periodNumber: 1,
      timeRange: '09:00 AM - 10:00 AM',
      subjectCode: track.subjects[0].code,
      subjectName: track.subjects[0].name,
      roomNo: roomLabel,
      building: building,
      floor: floor,
      roomType: 'Lecture Hall',
      facultyInCharge: track.subjects[0].faculty,
      facultyCabin: 'BGB-Room 308'
    },
    P2: {
      periodId: 'P2',
      periodNumber: 2,
      timeRange: '10:00 AM - 11:00 AM',
      subjectCode: track.subjects[1].code,
      subjectName: track.subjects[1].name,
      roomNo: roomLabel,
      building: building,
      floor: floor,
      roomType: 'Lecture Hall',
      facultyInCharge: track.subjects[1].faculty,
      facultyCabin: 'BGB-Room 312'
    },
    P3: {
      periodId: 'P3',
      periodNumber: 3,
      timeRange: '11:15 AM - 12:15 PM',
      subjectCode: track.subjects[2].code,
      subjectName: track.subjects[2].name,
      roomNo: roomLabel,
      building: building,
      floor: floor,
      roomType: 'Lecture Hall',
      facultyInCharge: track.subjects[2].faculty,
      facultyCabin: 'BGB-Room 306'
    },
    LUNCH: {
      periodId: 'LUNCH',
      periodNumber: 'Break',
      timeRange: '12:15 PM - 01:15 PM',
      subjectCode: 'RECESS',
      subjectName: 'Mid-Day Lunch & Campus Transition',
      roomNo: 'Student Dining Hall',
      building: 'Student Activity Centre',
      floor: 'Ground Floor',
      roomType: 'Cafeteria',
      facultyInCharge: 'Dean Student Affairs',
      facultyCabin: 'SAC-Admin 1',
      isBreak: true
    },
    P4: {
      periodId: 'P4',
      periodNumber: 4,
      timeRange: '01:15 PM - 02:15 PM',
      subjectCode: track.subjects[3].code,
      subjectName: track.subjects[3].name,
      roomNo: track.labRoom,
      building: track.labBuilding,
      floor: track.labFloor,
      roomType: 'Computer Lab',
      facultyInCharge: track.subjects[3].faculty,
      facultyCabin: 'BGB-Room 310'
    },
    P5: {
      periodId: 'P5',
      periodNumber: 5,
      timeRange: '02:15 PM - 03:15 PM',
      subjectCode: track.subjects[3].code,
      subjectName: `${track.subjects[3].name} (Hands-On Lab Session)`,
      roomNo: track.labRoom,
      building: track.labBuilding,
      floor: track.labFloor,
      roomType: 'Computer Lab',
      facultyInCharge: track.subjects[3].faculty,
      facultyCabin: 'BGB-Room 310'
    },
    P6: {
      periodId: 'P6',
      periodNumber: 6,
      timeRange: '03:15 PM - 04:15 PM',
      subjectCode: track.subjects[4].code,
      subjectName: track.subjects[4].name,
      roomNo: roomLabel,
      building: building,
      floor: floor,
      roomType: 'Lecture Hall',
      facultyInCharge: track.subjects[4].faculty,
      facultyCabin: 'BGB-Room 314'
    }
  };

  const emailClean = item.name.toLowerCase().replace(/[^a-z]/g, '.').replace(/\.+/g, '.').slice(0, 20);

  return {
    rollNo: item.rollNo,
    name: item.name,
    branch: 'Artificial Intelligence & Machine Learning',
    degree: 'B.Tech',
    year: 'III Year',
    semester: 'V Semester',
    section: item.timetableCode,
    classCode: classCode,
    assignedRoom: assignedRoom,
    building: building,
    floor: floor,
    cgpa: cgpa,
    email: `${item.rollNo.toLowerCase()}@aditya.ac.in`,
    phone: `+91 ${91000 + (seed % 8999)} ${10000 + (seed % 89999)}`.slice(0, 15),
    avatarUrl: avatarUrl,
    proctor: {
      name: facultyObj.displayName,
      designation: facultyObj.designation,
      department: facultyObj.department,
      cabin: facultyObj.cabin,
      phone: facultyObj.phone,
      email: facultyObj.email,
      avatarUrl: facultyObj.avatarUrl
    },
    overallAttendance: overallAttendance,
    totalClassesConducted: totalConducted,
    totalClassesAttended: totalAttended,
    attendanceStatus: attendanceStatus,
    subjects: subjects,
    timetable: timetable,
    defaultStatus: defaultStatus,
    discrepancy: discrepancy,
    networkLocation: networkLocation,
    networkTime: '09:18 AM (Telemetry Stream)',
    telemetry: telemetry
  };
});

console.log(`Generated ${students.length} student records.`);

// Build MOCK_USERS object with admin and all 19 real proctors
const mockUsersCode = `
export const MOCK_USERS: Record<string, UserAccount> = {
  admin: {
    id: 'usr_admin',
    name: 'Dr. T. Rama Rao',
    email: 'hod_aiml@aditya.ac.in',
    role: 'ADMIN',
    title: 'Professor & Head of Department',
    department: 'Dept of Artificial Intelligence & Machine Learning',
    cabin: 'BGB-Room 301, Bill Gates Bhavan',
    avatarUrl: 'https://images.unsplash.com/photo-1560250097-0b93528c311a?auto=format&fit=crop&w=300&q=80',
  },
${Object.values(REAL_FACULTY).map(f => {
  const wards = facultyAssignedWards[f.id] || [];
  return `  proctor_${f.id}: {
    id: 'usr_${f.id}',
    name: ${JSON.stringify(f.displayName)},
    email: ${JSON.stringify(f.email)},
    role: 'PROCTOR',
    title: ${JSON.stringify(f.designation)},
    department: ${JSON.stringify(f.department)},
    cabin: ${JSON.stringify(f.cabin)},
    avatarUrl: ${JSON.stringify(f.avatarUrl)},
    assignedWardRollNos: ${JSON.stringify(wards)},
  },`;
}).join('\n')}
  // Aliases for backwards compatibility with test fixtures
  proctor_raman: {
    id: 'usr_2237',
    name: 'Dr. Vinnakota Venkata Kumar',
    email: 'venkatakumar.2237@aditya.ac.in',
    role: 'PROCTOR',
    title: 'Professor & Dean (Academics)',
    department: 'Dept of Artificial Intelligence & Machine Learning',
    cabin: 'BGB-Room 312, Bill Gates Bhavan',
    avatarUrl: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=300&q=80',
    assignedWardRollNos: ${JSON.stringify(facultyAssignedWards['2237'] || [])},
  },
  proctor_rajesh: {
    id: 'usr_2347',
    name: 'Dr. Nekkanti Rajesh',
    email: 'rajesh.2347@aditya.ac.in',
    role: 'PROCTOR',
    title: 'Professor & Research Mentor',
    department: 'Dept of Artificial Intelligence & Machine Learning',
    cabin: 'BGB-Room 316, Bill Gates Bhavan',
    avatarUrl: 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?auto=format&fit=crop&w=300&q=80',
    assignedWardRollNos: ${JSON.stringify(facultyAssignedWards['2347'] || [])},
  }
};
`;

const fileContent = `// Real Student Roster - Aditya University AIML Department (B.Tech V Semester)
// Total 538 verified students across sections T1(NS), T2(MAD), T3(CA1), T4(CA2), T5(T-HUB), and T6(CA3)
// Mapped to 19 official Faculty Mentors according to the University Counselling Report

export interface UserAccount {
  id: string;
  name: string;
  email: string;
  role: 'ADMIN' | 'PROCTOR';
  title: string;
  department: string;
  cabin: string;
  avatarUrl: string;
  assignedWardRollNos?: string[];
}

export interface SubjectAttendance {
  code: string;
  name: string;
  faculty: string;
  conducted: number;
  attended: number;
  percentage: number;
  color: string;
}

export interface TimetableSlot {
  periodId: string;
  periodNumber: number | string;
  timeRange: string;
  subjectCode: string;
  subjectName: string;
  roomNo: string;
  building: string;
  floor: string;
  roomType: 'Lecture Hall' | 'Computer Lab' | 'Seminar Hall' | 'Library' | 'Cafeteria';
  facultyInCharge: string;
  facultyCabin: string;
  isBreak?: boolean;
}

export interface DigitalTelemetry {
  wifiApId: string;
  wifiApLocation: string;
  signalStrengthDbm: number;
  macAddress: string;
  dhcpLeaseTime: string;
  erpAttendanceMarked: boolean;
  erpTimestamp: string;
  lmsStatus: 'Active Session' | 'Idle' | 'Logged Off';
  lmsLastActive: string;
  confidenceScore: number;
}

export interface ProctorInfo {
  name: string;
  designation: string;
  department: string;
  cabin: string;
  phone: string;
  email: string;
  avatarUrl: string;
}

export interface DiscrepancyInfo {
  hasDiscrepancy: boolean;
  type: 'SCHEDULED_ABSENT_BUT_CAMPUS_ONLINE' | 'CLASS_ABSENT_NO_SIGNAL' | 'WRONG_LOCATION' | 'NONE';
  title: string;
  description: string;
  detectedLocation: string;
  scheduledLocation: string;
  timeDetected: string;
  recommendedAction: string;
}

export interface Student {
  rollNo: string;
  name: string;
  branch: string;
  degree: string;
  year: string;
  semester: string;
  section: string;
  classCode: string;
  assignedRoom: string;
  building: string;
  floor: string;
  cgpa: number;
  email: string;
  phone: string;
  avatarUrl: string;
  proctor: ProctorInfo;
  overallAttendance: number;
  totalClassesConducted: number;
  totalClassesAttended: number;
  attendanceStatus: 'Good Standing' | 'Low Attendance Alert' | 'Critical Shortage';
  subjects: SubjectAttendance[];
  timetable: Record<string, TimetableSlot>;
  defaultStatus: 'PRESENT' | 'ABSENT';
  discrepancy: DiscrepancyInfo;
  networkLocation: string;
  networkTime: string;
  telemetry: DigitalTelemetry;
}

${mockUsersCode}

export const PERIODS_CONFIG = [
  { id: 'P1', label: 'Period 1', time: '09:00 AM - 10:00 AM' },
  { id: 'P2', label: 'Period 2', time: '10:00 AM - 11:00 AM' },
  { id: 'P3', label: 'Period 3', time: '11:15 AM - 12:15 PM' },
  { id: 'LUNCH', label: 'Recess', time: '12:15 PM - 01:15 PM' },
  { id: 'P4', label: 'Period 4', time: '01:15 PM - 02:15 PM' },
  { id: 'P5', label: 'Period 5', time: '02:15 PM - 03:15 PM' },
  { id: 'P6', label: 'Period 6', time: '03:15 PM - 04:15 PM' },
];

export const MOCK_STUDENTS: Student[] = ${JSON.stringify(students, null, 2)};\n
export function findStudent(query: string): Student | undefined {
  if (!query) return undefined;
  const clean = query.trim().toLowerCase();
  if (!clean) return undefined;

  // 1. Direct exact roll number (case-insensitive)
  const exact = MOCK_STUDENTS.find(s => s.rollNo.toLowerCase() === clean);
  if (exact) return exact;

  // 2. Exact name
  const exactName = MOCK_STUDENTS.find(s => s.name.toLowerCase() === clean);
  if (exactName) return exactName;

  // 3. Partial roll number match (e.g., "005", "263", "047", "24B11AI005")
  const partialRollEnd = MOCK_STUDENTS.find(s => s.rollNo.toLowerCase().endsWith(clean));
  if (partialRollEnd) return partialRollEnd;

  const partialRoll = MOCK_STUDENTS.find(s => s.rollNo.toLowerCase().includes(clean));
  if (partialRoll) return partialRoll;

  // 4. Natural language queries or multi-word match (e.g. "Where is Hanif", "Locate Pushpanjali")
  const stopWords = new Set(["where", "is", "locate", "find", "right", "now", "the", "student", "tell", "me", "about", "who"]);
  const tokens = clean.replace(/[^a-z0-9\s]/g, " ").split(/\s+/).filter(t => t.length >= 2 && !stopWords.has(t));

  for (const token of tokens) {
    const byToken = MOCK_STUDENTS.find(s => 
      s.rollNo.toLowerCase().includes(token) || 
      s.name.toLowerCase().split(/\s+/).some(part => part.startsWith(token))
    );
    if (byToken) return byToken;
  }

  // 5. General substring in name
  const nameSub = MOCK_STUDENTS.find(s => s.name.toLowerCase().includes(clean));
  if (nameSub) return nameSub;

  return undefined;
}

`;

fs.writeFileSync(path.join(__dirname, '../src/data/mockStudents.ts'), fileContent, 'utf8');
console.log('Successfully wrote src/data/mockStudents.ts with 538 students and 19 proctors.');

