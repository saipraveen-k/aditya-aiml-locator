export interface StaffMember {
  sNo: number;
  empId: string;
  name: string;
  designation: string;
  mobile: string;
  category: 'LEADERSHIP' | 'PROFESSOR' | 'ASSOCIATE_PROFESSOR' | 'ASSISTANT_PROFESSOR' | 'TEACHING_ASST' | 'PROGRAMMER';
  department: string;
  duties?: string;
  email?: string;
}

export const OFFICIAL_STAFF_LIST: StaffMember[] = [
  // Page 1: Faculty (1 - 74)
  {
    sNo: 1,
    empId: '1330',
    name: 'Dr. Kovvuri Naga Bhargavi',
    designation: 'Associate Professor & HOD',
    mobile: '8919776949',
    category: 'LEADERSHIP',
    department: 'Department of AIML',
    email: 'hod_aiml@aditya.ac.in',
    duties: 'Head of Department (AIML)'
  },
  {
    sNo: 2,
    empId: '5150',
    name: 'Dr. G Sanjiv Rao',
    designation: 'Professor & Dean (Career Development)',
    mobile: '7036266661',
    category: 'PROFESSOR',
    department: 'Department of AIML',
    email: 'dean_cd@aditya.ac.in',
    duties: 'Dean (Career Development)'
  },
  {
    sNo: 3,
    empId: '2209',
    name: 'Dr. Bollu Manikyala Rao',
    designation: 'Associate Professor',
    mobile: '9003146497',
    category: 'ASSOCIATE_PROFESSOR',
    department: 'Department of AIML'
  },
  {
    sNo: 4,
    empId: '5237',
    name: 'Dr. Suneetha Racharla',
    designation: 'Assistant Professor',
    mobile: '9640380333',
    category: 'ASSISTANT_PROFESSOR',
    department: 'Department of AIML'
  },
  {
    sNo: 5,
    empId: '6043',
    name: 'Dr. D. Veeraswamy',
    designation: 'Assistant Professor',
    mobile: '9989136008',
    category: 'ASSISTANT_PROFESSOR',
    department: 'Department of AIML'
  },
  {
    sNo: 6,
    empId: '4362',
    name: 'Dr. Chaluvadi V Raghavendran',
    designation: 'Professor',
    mobile: '9440674553',
    category: 'PROFESSOR',
    department: 'Department of AIML'
  },
  {
    sNo: 7,
    empId: '5038',
    name: 'Dr. Mangalapalli Vamsikrishna',
    designation: 'Professor',
    mobile: '9010166698',
    category: 'PROFESSOR',
    department: 'Department of AIML',
    duties: 'AI Agent Challenge Judge'
  },
  {
    sNo: 8,
    empId: '4891',
    name: 'Dr. M. Venkatesh',
    designation: 'Associate Professor',
    mobile: '9059735168',
    category: 'ASSOCIATE_PROFESSOR',
    department: 'Department of AIML'
  },
  {
    sNo: 9,
    empId: '778',
    name: 'Dr. K R K V Prasad',
    designation: 'Associate Professor',
    mobile: '8309600083',
    category: 'ASSOCIATE_PROFESSOR',
    department: 'Department of AIML'
  },
  {
    sNo: 10,
    empId: '5285',
    name: 'Dr. Mallireddy Naresh',
    designation: 'Associate Professor',
    mobile: '7010832410',
    category: 'ASSOCIATE_PROFESSOR',
    department: 'Department of AIML',
    duties: 'Anti-Ragging Squad'
  },
  {
    sNo: 11,
    empId: '2237',
    name: 'Dr. V. Venkata Kumar',
    designation: 'Associate Professor',
    mobile: '7989313791',
    category: 'ASSOCIATE_PROFESSOR',
    department: 'Department of AIML'
  },
  {
    sNo: 12,
    empId: '6677',
    name: 'Dr. Kishorekumar Paleti',
    designation: 'Associate Professor',
    mobile: '9500154433',
    category: 'ASSOCIATE_PROFESSOR',
    department: 'Department of AIML'
  },
  {
    sNo: 13,
    empId: '2248',
    name: 'Dr. K. N. S. L. Kumar',
    designation: 'Assistant Professor',
    mobile: '9398966914',
    category: 'ASSISTANT_PROFESSOR',
    department: 'Department of AIML',
    duties: 'Project Presentation (AI PROJECT QUEST)'
  },
  {
    sNo: 14,
    empId: '2347',
    name: 'Dr. N. Rajesh',
    designation: 'Assistant Professor',
    mobile: '8099903403',
    category: 'ASSISTANT_PROFESSOR',
    department: 'Department of AIML',
    duties: 'TECHNO CHASE (Technical Treasure Hunt)'
  },
  {
    sNo: 15,
    empId: '3927',
    name: 'Dr. Kaladi Govindaraju',
    designation: 'Assistant Professor',
    mobile: '9989798428',
    category: 'ASSISTANT_PROFESSOR',
    department: 'Department of AIML'
  },
  {
    sNo: 16,
    empId: '5225',
    name: 'Dr. N. Rambabu',
    designation: 'Assistant Professor',
    mobile: '8500664941',
    category: 'ASSISTANT_PROFESSOR',
    department: 'Department of AIML'
  },
  {
    sNo: 17,
    empId: '6103',
    name: 'Dr. V. Ravi Teja',
    designation: 'Assistant Professor',
    mobile: '8074476309',
    category: 'ASSISTANT_PROFESSOR',
    department: 'Department of AIML'
  },
  {
    sNo: 18,
    empId: '6233',
    name: 'Dr. M. Ramakrishna Reddy',
    designation: 'Assistant Professor',
    mobile: '7680829318',
    category: 'ASSISTANT_PROFESSOR',
    department: 'Department of AIML',
    duties: 'Code Champ'
  },
  {
    sNo: 19,
    empId: '6301',
    name: 'Dr. T. Chandra Sekhar',
    designation: 'Assistant Professor',
    mobile: '9949806418',
    category: 'ASSISTANT_PROFESSOR',
    department: 'Department of AIML'
  },
  {
    sNo: 20,
    empId: '6543',
    name: 'Dr. Nitta Rahul Pal',
    designation: 'Assistant Professor',
    mobile: '8187820919',
    category: 'ASSISTANT_PROFESSOR',
    department: 'Department of AIML',
    duties: 'Bus Ground (Kakinada)'
  },
  {
    sNo: 21,
    empId: '6680',
    name: 'Dr. Showri Rayalu Bandanadam',
    designation: 'Assistant Professor',
    mobile: '9866561651',
    category: 'ASSISTANT_PROFESSOR',
    department: 'Department of AIML',
    duties: 'Web Blitz'
  },
  {
    sNo: 22,
    empId: '6765',
    name: 'Dr. S Ramasubbanna',
    designation: 'Assistant Professor',
    mobile: '8297904022',
    category: 'ASSISTANT_PROFESSOR',
    department: 'Department of AIML',
    duties: 'Anti-Ragging Squad'
  },
  {
    sNo: 23,
    empId: '6885',
    name: 'Dr. B Devaraj Naik',
    designation: 'Assistant Professor',
    mobile: '9494687881',
    category: 'ASSISTANT_PROFESSOR',
    department: 'Department of AIML',
    duties: 'Anti-Ragging Squad'
  },
  {
    sNo: 24,
    empId: '6946',
    name: 'Dr. K Raja Sravankumar',
    designation: 'Assistant Professor',
    mobile: '9032443639',
    category: 'ASSISTANT_PROFESSOR',
    department: 'Department of AIML'
  },
  {
    sNo: 25,
    empId: '411',
    name: 'Vemuri Suneetha',
    designation: 'Assistant Professor',
    mobile: '9848192604',
    category: 'ASSISTANT_PROFESSOR',
    department: 'Department of AIML'
  },
  {
    sNo: 26,
    empId: '2850',
    name: 'Nalla Akhila',
    designation: 'Assistant Professor',
    mobile: '8919656267',
    category: 'ASSISTANT_PROFESSOR',
    department: 'Department of AIML'
  },
  {
    sNo: 27,
    empId: '3108',
    name: 'M. Sarat Chandra Prasad',
    designation: 'Assistant Professor',
    mobile: '8985770883',
    category: 'ASSISTANT_PROFESSOR',
    department: 'Department of AIML'
  },
  {
    sNo: 28,
    empId: '3945',
    name: 'Thiruveedula Srinivasulu',
    designation: 'Assistant Professor',
    mobile: '8919933894',
    category: 'ASSISTANT_PROFESSOR',
    department: 'Department of AIML',
    duties: 'Anti-Ragging Squad'
  },
  {
    sNo: 29,
    empId: '4665',
    name: 'D Satyanarayana',
    designation: 'Assistant Professor',
    mobile: '9182389089',
    category: 'ASSISTANT_PROFESSOR',
    department: 'Department of AIML',
    duties: 'Mango Garden (Visweswarayya Bhavan Opp.)'
  },
  {
    sNo: 30,
    empId: '4925',
    name: 'Rayavarapu Sri Divya',
    designation: 'Assistant Professor',
    mobile: '7386880743',
    category: 'ASSISTANT_PROFESSOR',
    department: 'Department of AIML',
    duties: 'Polytechnic Judge'
  },
  {
    sNo: 31,
    empId: '5222',
    name: 'V. Appalakonda',
    designation: 'Assistant Professor',
    mobile: '9676866585',
    category: 'ASSISTANT_PROFESSOR',
    department: 'Department of AIML'
  },
  {
    sNo: 32,
    empId: '5249',
    name: 'G L Narasamba Vanguri',
    designation: 'Assistant Professor',
    mobile: '7396566314',
    category: 'ASSISTANT_PROFESSOR',
    department: 'Department of AIML',
    duties: 'Polytechnic Judge'
  },
  {
    sNo: 33,
    empId: '5363',
    name: 'Ch D V P Kumari',
    designation: 'Assistant Professor',
    mobile: '7989432687',
    category: 'ASSISTANT_PROFESSOR',
    department: 'Department of AIML'
  },
  {
    sNo: 34,
    empId: '5394',
    name: 'Khasimbee Shaik',
    designation: 'Assistant Professor',
    mobile: '7731068542',
    category: 'ASSISTANT_PROFESSOR',
    department: 'Department of AIML'
  },
  {
    sNo: 35,
    empId: '5568',
    name: 'P.V.V.S.D. Nagendrudu',
    designation: 'Assistant Professor',
    mobile: '9959067891',
    category: 'ASSISTANT_PROFESSOR',
    department: 'Department of AIML'
  },
  {
    sNo: 36,
    empId: '5629',
    name: 'G. Siva Shankar',
    designation: 'Assistant Professor',
    mobile: '9652960594',
    category: 'ASSISTANT_PROFESSOR',
    department: 'Department of AIML'
  },
  {
    sNo: 37,
    empId: '5647',
    name: 'Seelam Nagendra',
    designation: 'Assistant Professor',
    mobile: '9398481077',
    category: 'ASSISTANT_PROFESSOR',
    department: 'Department of AIML',
    duties: 'Mango Garden (Visweswarayya Bhavan Opp.)'
  },
  {
    sNo: 38,
    empId: '5671',
    name: 'Sunkavilli Vijaya Nirmala',
    designation: 'Assistant Professor',
    mobile: '9133119515',
    category: 'ASSISTANT_PROFESSOR',
    department: 'Department of AIML'
  },
  {
    sNo: 39,
    empId: '5867',
    name: 'P.V. B. Annapurna',
    designation: 'Assistant Professor',
    mobile: '7981157620',
    category: 'ASSISTANT_PROFESSOR',
    department: 'Department of AIML',
    duties: 'SQL Nexus'
  },
  {
    sNo: 40,
    empId: '5971',
    name: 'M. Subrahmanyam',
    designation: 'Assistant Professor',
    mobile: '9652157151',
    category: 'ASSISTANT_PROFESSOR',
    department: 'Department of AIML'
  },
  {
    sNo: 41,
    empId: '5990',
    name: 'Neeli Gowri Sreelakshmi',
    designation: 'Assistant Professor',
    mobile: '6309308169',
    category: 'ASSISTANT_PROFESSOR',
    department: 'Department of AIML'
  },
  {
    sNo: 42,
    empId: '6132',
    name: 'Alamanda Sophia',
    designation: 'Assistant Professor',
    mobile: '8125443248',
    category: 'ASSISTANT_PROFESSOR',
    department: 'Department of AIML',
    duties: 'Anti-Ragging Squad'
  },
  {
    sNo: 43,
    empId: '6139',
    name: 'M. Pravallika',
    designation: 'Assistant Professor',
    mobile: '6304748191',
    category: 'ASSISTANT_PROFESSOR',
    department: 'Department of AIML',
    duties: 'Anti-Ragging Squad'
  },
  {
    sNo: 44,
    empId: '6140',
    name: 'Koduri Nagarajani',
    designation: 'Assistant Professor',
    mobile: '8919044635',
    category: 'ASSISTANT_PROFESSOR',
    department: 'Department of AIML'
  },
  {
    sNo: 45,
    empId: '6168',
    name: 'Tappitla Mercy Jasper',
    designation: 'Assistant Professor',
    mobile: '6305459979',
    category: 'ASSISTANT_PROFESSOR',
    department: 'Department of AIML'
  },
  {
    sNo: 46,
    empId: '6455',
    name: 'D. Priyanth',
    designation: 'Assistant Professor',
    mobile: '9912510933',
    category: 'ASSISTANT_PROFESSOR',
    department: 'Department of AIML'
  },
  {
    sNo: 47,
    empId: '6458',
    name: 'Kondapalli Syamala Kalyani',
    designation: 'Assistant Professor',
    mobile: '9391493335',
    category: 'ASSISTANT_PROFESSOR',
    department: 'Department of AIML'
  },
  {
    sNo: 48,
    empId: '6476',
    name: 'Bhemuni Sai Venkata Ganesh',
    designation: 'Assistant Professor',
    mobile: '9391194063',
    category: 'ASSISTANT_PROFESSOR',
    department: 'Department of AIML'
  },
  {
    sNo: 49,
    empId: '6485',
    name: 'B. Lakshmi Durga',
    designation: 'Assistant Professor',
    mobile: '7731096290',
    category: 'ASSISTANT_PROFESSOR',
    department: 'Department of AIML'
  },
  {
    sNo: 50,
    empId: '6496',
    name: 'Chinta Sri Divya',
    designation: 'Assistant Professor',
    mobile: '9492113320',
    category: 'ASSISTANT_PROFESSOR',
    department: 'Department of AIML'
  },
  {
    sNo: 51,
    empId: '6566',
    name: 'K. Sowjanya',
    designation: 'Assistant Professor',
    mobile: '8074361041',
    category: 'ASSISTANT_PROFESSOR',
    department: 'Department of AIML'
  },
  {
    sNo: 52,
    empId: '6689',
    name: 'K.S.S Praveen Kumar',
    designation: 'Assistant Professor',
    mobile: '9886506462',
    category: 'ASSISTANT_PROFESSOR',
    department: 'Department of AIML'
  },
  {
    sNo: 53,
    empId: '6792',
    name: 'Thorati Vijaya Lakshmi',
    designation: 'Assistant Professor',
    mobile: '9848296942',
    category: 'ASSISTANT_PROFESSOR',
    department: 'Department of AIML'
  },
  {
    sNo: 54,
    empId: '6823',
    name: 'Mangam Sudheer',
    designation: 'Assistant Professor',
    mobile: '9542117855',
    category: 'ASSISTANT_PROFESSOR',
    department: 'Department of AIML'
  },
  {
    sNo: 55,
    empId: '6897',
    name: 'Padala Lakshmi Kantham',
    designation: 'Assistant Professor',
    mobile: '8897849198',
    category: 'ASSISTANT_PROFESSOR',
    department: 'Department of AIML'
  },
  {
    sNo: 56,
    empId: '6899',
    name: 'Narpina Divya Sri',
    designation: 'Assistant Professor',
    mobile: '9866401966',
    category: 'ASSISTANT_PROFESSOR',
    department: 'Department of AIML'
  },
  {
    sNo: 57,
    empId: '6931',
    name: 'D Phani Kumar',
    designation: 'Assistant Professor',
    mobile: '9491577397',
    category: 'ASSISTANT_PROFESSOR',
    department: 'Department of AIML',
    duties: 'Bus Ground (Kakinada)'
  },
  {
    sNo: 58,
    empId: '6932',
    name: 'K Rani',
    designation: 'Assistant Professor',
    mobile: '7287037372',
    category: 'ASSISTANT_PROFESSOR',
    department: 'Department of AIML'
  },
  {
    sNo: 59,
    empId: '6586',
    name: 'Chikkireddi Ramya',
    designation: 'Assistant Professor',
    mobile: '9059056053',
    category: 'ASSISTANT_PROFESSOR',
    department: 'Department of AIML'
  },
  {
    sNo: 60,
    empId: '6756',
    name: 'Chalapaka Mahendra',
    designation: 'Assistant Professor',
    mobile: '9398581833',
    category: 'ASSISTANT_PROFESSOR',
    department: 'Department of AIML'
  },
  {
    sNo: 61,
    empId: '6767',
    name: 'Ch Bharathi',
    designation: 'Assistant Professor',
    mobile: '7396455771',
    category: 'ASSISTANT_PROFESSOR',
    department: 'Department of AIML',
    duties: 'Anti-Ragging Squad'
  },
  {
    sNo: 62,
    empId: '6898',
    name: 'Sirisha Ponnaganti',
    designation: 'Assistant Professor',
    mobile: '7386880743',
    category: 'ASSISTANT_PROFESSOR',
    department: 'Department of AIML'
  },
  {
    sNo: 63,
    empId: '6905',
    name: 'Valavala Shalem Teja',
    designation: 'Assistant Professor',
    mobile: '8807524429',
    category: 'ASSISTANT_PROFESSOR',
    department: 'Department of AIML'
  },
  {
    sNo: 64,
    empId: '6944',
    name: 'Divya Bharathi Ankabathula',
    designation: 'Assistant Professor',
    mobile: '6303761671',
    category: 'ASSISTANT_PROFESSOR',
    department: 'Department of AIML'
  },
  {
    sNo: 65,
    empId: '6943',
    name: 'Katakam Aswithprem',
    designation: 'Assistant Professor',
    mobile: '9000338808',
    category: 'ASSISTANT_PROFESSOR',
    department: 'Department of AIML',
    duties: 'Anti-Ragging Squad'
  },
  {
    sNo: 66,
    empId: '6948',
    name: 'Redrowthu Preethi',
    designation: 'Assistant Professor',
    mobile: '7207308849',
    category: 'ASSISTANT_PROFESSOR',
    department: 'Department of AIML'
  },
  {
    sNo: 67,
    empId: '6924',
    name: 'Shaik Noorbasha Nazma',
    designation: 'Assistant Professor',
    mobile: '7893146296',
    category: 'ASSISTANT_PROFESSOR',
    department: 'Department of AIML',
    duties: 'Decoration'
  },
  {
    sNo: 68,
    empId: '7065',
    name: 'Kolla H S Naga Vani',
    designation: 'Assistant Professor',
    mobile: '9494642416',
    category: 'ASSISTANT_PROFESSOR',
    department: 'Department of AIML'
  },
  {
    sNo: 69,
    empId: '6892',
    name: 'Kunche Greeshma',
    designation: 'Teaching Asst.',
    mobile: '6303334741',
    category: 'TEACHING_ASST',
    department: 'Department of AIML'
  },
  {
    sNo: 70,
    empId: '6894',
    name: 'Patta Shreya Prabhalitha',
    designation: 'Teaching Asst.',
    mobile: '8500927293',
    category: 'TEACHING_ASST',
    department: 'Department of AIML'
  },
  {
    sNo: 71,
    empId: '6896',
    name: 'Addakula Chaitanya',
    designation: 'Teaching Asst.',
    mobile: '7032990059',
    category: 'TEACHING_ASST',
    department: 'Department of AIML',
    duties: 'Anti-Ragging Squad'
  },
  {
    sNo: 72,
    empId: '6922',
    name: 'Gudupu Sravani',
    designation: 'Teaching Asst.',
    mobile: '9640545464',
    category: 'TEACHING_ASST',
    department: 'Department of AIML'
  },
  {
    sNo: 73,
    empId: '6958',
    name: 'Egala Rahelu Ramya',
    designation: 'Teaching Asst.',
    mobile: '9381673332',
    category: 'TEACHING_ASST',
    department: 'Department of AIML'
  },
  {
    sNo: 74,
    empId: '6988',
    name: 'Nallamilli Vineetha Devika',
    designation: 'Teaching Asst.',
    mobile: '9963739499',
    category: 'TEACHING_ASST',
    department: 'Department of AIML'
  },

  // Page 2: Programmers & Lab Staff (75 - 90)
  {
    sNo: 75,
    empId: '1780',
    name: 'Tamilisetty Samsonu Reddy',
    designation: 'Programmer',
    mobile: '7382575747',
    category: 'PROGRAMMER',
    department: 'AIML Computing Labs'
  },
  {
    sNo: 76,
    empId: '4797',
    name: 'Jakki Pydiyya',
    designation: 'Teaching Asst.',
    mobile: '9505830367',
    category: 'TEACHING_ASST',
    department: 'AIML Computing Labs'
  },
  {
    sNo: 77,
    empId: '5512',
    name: 'Kondrapu Dharani',
    designation: 'Programmer',
    mobile: '7989555392',
    category: 'PROGRAMMER',
    department: 'AIML Computing Labs'
  },
  {
    sNo: 78,
    empId: '5535',
    name: 'Kasina Naga Jyothi',
    designation: 'Teaching Asst.',
    mobile: '9492569054',
    category: 'TEACHING_ASST',
    department: 'AIML Computing Labs'
  },
  {
    sNo: 79,
    empId: '5711',
    name: 'Palla Pooja Naga Divya Anush',
    designation: 'Programmer',
    mobile: '8142488625',
    category: 'PROGRAMMER',
    department: 'AIML Computing Labs'
  },
  {
    sNo: 80,
    empId: '5902',
    name: 'Doosarlapudi Veera Venkata Satish',
    designation: 'Programmer',
    mobile: '7661988845',
    category: 'PROGRAMMER',
    department: 'AIML Computing Labs'
  },
  {
    sNo: 81,
    empId: '6050',
    name: 'Gompa Bharathi',
    designation: 'Programmer',
    mobile: '9381347171',
    category: 'PROGRAMMER',
    department: 'AIML Computing Labs'
  },
  {
    sNo: 82,
    empId: '6503',
    name: 'Yakkala Durga Annapurna',
    designation: 'Programmer',
    mobile: '9390495541',
    category: 'PROGRAMMER',
    department: 'AIML Computing Labs'
  },
  {
    sNo: 83,
    empId: '6528',
    name: 'Allam Naga Atchutha',
    designation: 'Programmer',
    mobile: '7893397899',
    category: 'PROGRAMMER',
    department: 'AIML Computing Labs'
  },
  {
    sNo: 84,
    empId: '6546',
    name: 'Peruri Kusuma Latha Sirisha',
    designation: 'Programmer',
    mobile: '7997585757',
    category: 'PROGRAMMER',
    department: 'AIML Computing Labs'
  },
  {
    sNo: 85,
    empId: '6610',
    name: 'Jagarapu Aparna',
    designation: 'Programmer',
    mobile: '9346726726',
    category: 'PROGRAMMER',
    department: 'AIML Computing Labs'
  },
  {
    sNo: 86,
    empId: '6617',
    name: 'Vijjapureddy Swarna Deepika Kalyani',
    designation: 'Programmer',
    mobile: '8019689308',
    category: 'PROGRAMMER',
    department: 'AIML Computing Labs'
  },
  {
    sNo: 87,
    empId: '6695',
    name: 'Kanda Raja',
    designation: 'Programmer',
    mobile: '9347312275',
    category: 'PROGRAMMER',
    department: 'AIML Computing Labs'
  },
  {
    sNo: 88,
    empId: '6726',
    name: 'Manasani Satya Jyothi',
    designation: 'Programmer',
    mobile: '9492667474',
    category: 'PROGRAMMER',
    department: 'AIML Computing Labs'
  },
  {
    sNo: 89,
    empId: '7042',
    name: 'G syam',
    designation: 'Programmer',
    mobile: '8121811762',
    category: 'PROGRAMMER',
    department: 'AIML Computing Labs'
  },
  {
    sNo: 90,
    empId: '7053',
    name: 'Veera sevendra satya basava ganesh',
    designation: 'Programmer',
    mobile: '6301043305',
    category: 'PROGRAMMER',
    department: 'AIML Computing Labs'
  }
];

// Helper: Find staff by exact or fuzzy name, or Employee ID
export function findStaff(query: string): StaffMember | undefined {
  if (!query) return undefined;
  const q = query.trim().toLowerCase();

  // Match by Emp ID
  const byId = OFFICIAL_STAFF_LIST.find((s) => s.empId === q || s.empId === query.trim());
  if (byId) return byId;

  // Match by Exact or Fuzzy Name
  return OFFICIAL_STAFF_LIST.find((s) => {
    const sName = s.name.toLowerCase();
    return sName.includes(q) || q.includes(sName);
  });
}

// Helper: Look up faculty phone number with extensive name variations
export function getFacultyMobile(name: string): string {
  if (!name) return '8919776949';
  const clean = name.toLowerCase().replace(/^(dr\.|prof\.|mr\.|mrs\.|ms\.)\s*/i, '').trim();

  for (const s of OFFICIAL_STAFF_LIST) {
    const sClean = s.name.toLowerCase().replace(/^(dr\.|prof\.|mr\.|mrs\.|ms\.)\s*/i, '').trim();
    if (sClean === clean || sClean.includes(clean) || clean.includes(sClean)) {
      return s.mobile;
    }
  }

  // All 19 Official Proctors & Common Faculty Aliases
  if (clean.includes('bhargavi') || clean.includes('naga bhargavi')) return '8919776949'; // HOD Dr. Kovvuri Naga Bhargavi (1330)
  if (clean.includes('venkata kumar') || clean.includes('vinnakota')) return '7989313791'; // 2237 Dr. V. Venkata Kumar
  if (clean.includes('lakshmana kumar') || clean.includes('knsl') || clean.includes('k. n. s.')) return '9398966914'; // 2248 Dr. K.N. S. L. Kumar
  if (clean.includes('rajesh') || clean.includes('nekkanti')) return '8099903403'; // 2347 Dr. N. Rajesh
  if (clean.includes('satyanarayana') || clean.includes('dune')) return '9182389089'; // 4665 D Satyanarayana
  if (clean.includes('sri divya') || clean.includes('rayavarapu')) return '7386880743'; // 4925 Rayavarapu Sri Divya
  if (clean.includes('vamsikrishna') || clean.includes('vamsi krishna') || clean.includes('mangalapalli')) return '9010166698'; // 5038 Dr. Mangalapalli Vamsikrishna
  if (clean.includes('appalakonda') || clean.includes('vengalapudi')) return '9676866585'; // 5222 V. Appalakonda
  if (clean.includes('rambabu') || clean.includes('ram babu') || clean.includes('naladi')) return '8500664941'; // 5225 Dr. N. Rambabu
  if (clean.includes('kumari') || clean.includes('peddintlakumari') || clean.includes('d v p kumari')) return '7989432687'; // 5363 Ch D V P Kumari
  if (clean.includes('khasimbee') || clean.includes('kasimbee') || clean.includes('shaik')) return '7731068542'; // 5394 Khasimbee Shaik
  if (clean.includes('nagendrudu') || clean.includes('p.v.v.s.d.')) return '9959067891'; // 5568 P.V.V.S.D. Nagendrudu
  if (clean.includes('vijaya nirmala') || clean.includes('sunkavilli')) return '9133119515'; // 5671 Sunkavilli Vijaya Nirmala
  if (clean.includes('annapurna') || clean.includes('p.v. b. annapurna') || clean.includes('bala annapurna')) return '7981157620'; // 5867 P.V. B. Annapurna
  if (clean.includes('raviteja') || clean.includes('ravi teja') || clean.includes('vinjamuri')) return '8074476309'; // 6103 Dr. V. Ravi Teja
  if (clean.includes('pravallika') || clean.includes('mommiliti') || clean.includes('mommileti')) return '6304748191'; // 6139 M. Pravallika
  if (clean.includes('manikanta kalyan') || clean.includes('choppa') || clean.includes('6388')) return '9912510933'; // 6388 Choppa Manikanta Kalyan
  if (clean.includes('sowjanya') || clean.includes('kadimi')) return '8074361041'; // 6566 K. Sowjanya
  if (clean.includes('kishorekumar') || clean.includes('kishore kumar') || clean.includes('paleti')) return '9500154433'; // 6677 Dr. Kishorekumar Paleti
  if (clean.includes('showri rayalu') || clean.includes('bandanadam')) return '9866561651'; // 6680 Dr. Showri Rayalu Bandanadam
  if (clean.includes('sanjiv') || clean.includes('sanjeev')) return '7036266661'; // 5150 Dr. G Sanjiv Rao
  if (clean.includes('subrahmanyam') || clean.includes('subramanyam')) return '9652157151'; // 5971 M. Subrahmanyam
  if (clean.includes('suneetha') || clean.includes('vemuri')) return '9848192604'; // 411 Vemuri Suneetha
  if (clean.includes('shalem') || clean.includes('shalem teja') || clean.includes('valavala')) return '8807524429'; // 6905 Valavala Shalem Teja
  if (clean.includes('mercy') || clean.includes('jasper') || clean.includes('tappitla')) return '6305459979'; // 6168 Tappitla Mercy Jasper
  if (clean.includes('phani kumar') || clean.includes('phani')) return '9491577397'; // 6931 D Phani Kumar
  if (clean.includes('lakshmi durga')) return '7731096290'; // 6485 B. Lakshmi Durga
  if (clean.includes('nagarajani') || clean.includes('koduri')) return '8919044635'; // 6140 Koduri Nagarajani
  if (clean.includes('shiva shankar') || clean.includes('siva shankar')) return '9652960594'; // 5629 G. Siva Shankar
  if (clean.includes('samsonu') || clean.includes('samson')) return '7382575747'; // 1780 Tamilisetty Samsonu Reddy

  return '8919776949'; // Default to HOD Office Dr. Kovvuri Naga Bhargavi
}

// Helper: Alias for proctor mobile lookup
export function getProctorMobile(name: string): string {
  return getFacultyMobile(name);
}

// Format WhatsApp URL
export function formatWhatsAppUrl(phone: string, text: string): string {
  const cleanPhone = phone.replace(/\D/g, '');
  const finalPhone = cleanPhone.length === 10 ? `91${cleanPhone}` : cleanPhone;
  return `https://wa.me/${finalPhone}?text=${encodeURIComponent(text)}`;
}

// Format SMS URL
export function formatSmsUrl(phone: string, text: string): string {
  const cleanPhone = phone.replace(/\D/g, '');
  const finalPhone = cleanPhone.length === 10 ? `+91${cleanPhone}` : `+${cleanPhone}`;
  return `sms:${finalPhone}?body=${encodeURIComponent(text)}`;
}

// Generate Critical Detention Alert Message (<60% Attendance) for Proctor
export function generateDetentionAlertMessage(
  studentName: string,
  rollNo: string,
  section: string,
  classCode: string,
  roomNo: string,
  attendancePct: number,
  proctorName: string
): string {
  return `*ADITYA UNIVERSITY — DEPARTMENT OF AIML*\n*OFFICIAL DETENTION LIST WARNING (<60% ATTENDANCE)*\n\nDear Proctor *${proctorName}*,\n\nThis is an urgent automated alert from the HOD Office. Your assigned ward has fallen into the *CRITICAL DETENTION LIST*:\n\n• *Student*: ${studentName}\n• *Roll No*: ${rollNo}\n• *Section*: ${section} (Class ${classCode} • Room ${roomNo}, Bhaskara Bhavan)\n• *Current Attendance*: *${attendancePct.toFixed(1)}%* (Mandatory: 75.0%, Condonation Floor: 65.0%)\n• *Status*: *DETAINED SHORTAGE (<60%)*\n\n*Action Required*: Please contact the student and parents immediately for mandatory proctorial counselling.\n\n— *Dr. Kovvuri Naga Bhargavi*, Associate Professor & HOD\nDepartment of AIML, Aditya University`;
}

// Generate Faculty Class Schedule Notification Message
export function generateFacultyScheduleMessage(
  facultyName: string,
  periodLabel: string,
  timeRange: string,
  subjectName: string,
  subjectCode: string,
  roomNo: string,
  floor: string,
  section: string,
  classCode: string,
  building: string = 'Bhaskara Bhavan - BB'
): string {
  return `*ADITYA UNIVERSITY — DEPARTMENT OF AIML*\n*FACULTY TIMETABLE DISPATCH NOTICE*\n\nDear *${facultyName}*,\n\nYour scheduled class is *NOW RUNNING / UPCOMING* according to the official timetable:\n\n• *Period*: *${periodLabel}* (${timeRange})\n• *Subject*: *${subjectName}* [${subjectCode}]\n• *Venue*: *Room ${roomNo}* (${floor}), *${building}*\n• *Class*: Class ${classCode} (${section})\n\nPlease report to the designated classroom promptly for academic instruction and student biometric/presence verification.\n\n— *HOD Office (Dr. Kovvuri Naga Bhargavi)*\nDepartment of AIML, Aditya University`;
}
