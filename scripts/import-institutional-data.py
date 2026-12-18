#!/usr/bin/env python3
"""
Aditya University - AIML Institutional Data Extraction & Normalization Pipeline
Reads the 2026-27 institutional Excel workbooks in src/data/ and produces normalized
JSON datasets + a comprehensive Data Quality Report in src/data/institutional/.

Inputs: staff list.xlsx, Course allocation (1) (3).xls, AIML(IV&VI).xlsx (timetable
selection), the two proctoring workbooks, the combined individual/class timetable
workbook and the IV/VI room-wise allocation workbooks.

Never invents missing institutional records. Preserves original source values
for traceability and flags all duplicates, conflicts, and unresolved records.
"""

import json
import os
import re
from collections import defaultdict
from datetime import datetime
import openpyxl
import xlrd

ROOT_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
DATA_DIR = os.path.join(ROOT_DIR, "src", "data")
OUT_DIR = os.path.join(DATA_DIR, "institutional")
os.makedirs(OUT_DIR, exist_ok=True)

# One workbook holds every faculty, programmer and class timetable (sheets IV-T1.., VI-T1..)
COMBINED_TT_WB = "AIML Individuals - 4th Semester + 6th Semester 2026-27.xlsx"

# ---------------------------------------------------------------------------
# Constants & Canonical Mappings
# ---------------------------------------------------------------------------

DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat"]
DAY_NAMES = {
    "Mon": "Monday",
    "Tue": "Tuesday",
    "Wed": "Wednesday",
    "Thu": "Thursday",
    "Fri": "Friday",
    "Sat": "Saturday",
}

# Standard 07-12-2026 period structure (Columns B..I -> indexes 2..9)
PERIOD_SLOTS = [
    {"id": "S1", "periodNo": 1, "label": "Period 1", "start": "09:30", "end": "10:20", "timeRange": "09:30 AM - 10:20 AM"},
    {"id": "S2", "periodNo": 2, "label": "Period 2", "start": "10:20", "end": "11:10", "timeRange": "10:20 AM - 11:10 AM"},
    {"id": "S3", "periodNo": 3, "label": "Period 3", "start": "11:20", "end": "12:10", "timeRange": "11:20 AM - 12:10 PM"},
    {"id": "S4", "periodNo": 4, "label": "12:10 - 01:10", "start": "12:10", "end": "13:10", "timeRange": "12:10 PM - 01:10 PM"},
    {"id": "S5", "periodNo": 5, "label": "01:10 - 02:00", "start": "13:10", "end": "14:00", "timeRange": "01:10 PM - 02:00 PM"},
    {"id": "S6", "periodNo": 6, "label": "02:00 - 02:50", "start": "14:00", "end": "14:50", "timeRange": "02:00 PM - 02:50 PM"},
    {"id": "S7", "periodNo": 7, "label": "03:00 - 03:50", "start": "15:00", "end": "15:50", "timeRange": "03:00 PM - 03:50 PM"},
    {"id": "S8", "periodNo": 8, "label": "03:50 - 04:30", "start": "15:50", "end": "16:30", "timeRange": "03:50 PM - 04:30 PM"},
]

SUBJECT_TITLES = {
    "AIC": "AI & Chatbots",
    "CC": "Cloud Cybersecurity",
    "CCS": "Cloud Cybersecurity",
    "CSE": "Cyber Security Essentials",
    "CUD": "CI/CD using DevOps",
    "DL": "Deep Learning",
    "DM": "Data Mining",
    "DATA MINING": "Data Mining",
    "DMI": "Data Mining",
    "DISCRETE MATHEMATICS": "Discrete Mathematics",
    "DV": "Data Visualization",
    "EAPT": "Employability Aptitude",
    "EDA": "Exploratory Data Analysis",
    "EH": "Ethical Hacking",
    "ESIII": "Employability Skills-III",
    "ESS": "Employability Soft Skills",
    "FDS": "Fundamentals of Data Science",
    "FF": "Flutter Fundamentals",
    "JP": "Java Programming",
    "JAVA": "Java Programming",
    "JAVA PROGRAMMING": "Java Programming",
    "LP": "Language Processors",
    "MERN": "Web Application Development using MERN Stack",
    "WADUMERNS": "Web Application Development using MERN Stack",
    "ML": "Machine Learning",
    "NLP&PE": "Natural Language Processing & Prompt Engineering",
    "NLP": "Natural Language Processing & Prompt Engineering",
    "OS": "Operating Systems",
    "103": "Certification AI-103: Azure AI App & Agent Developer",
    "103CERTIFICATION": "Certification AI-103: Azure AI App & Agent Developer",
    "PBLCAI103AAIA&AD": "Project Based Learning - Certification AI-103",
    "SCT": "Secure Coding Techniques",
    "SPM": "Software Project Management",
    "SMARTINTERVIEWS": "Smart Interviews Training",
    "THUB": "T-Hub Technical Training",
    "LUNCH": "Lunch Break",
    "ACTIVITY DAY": "Activity Day",
    "FED": "Front End Development / Foundational Engineering",
    "DBMS": "Database Management Systems",
    "PPSC": "Programming for Problem Solving using C",
    "AR&VR": "Augmented Reality & Virtual Reality",
    "ARVR": "Augmented Reality & Virtual Reality",
    "DWL": "Deep Learning / Domain Work Lab",
    "MLA": "Machine Learning Applications",
    "AIT": "AI Tools / Advanced IT",
    "CM": "Computational Mathematics / Cloud",
    "RM": "Research Methodology",
    "DS": "Discrete Structures / Data Science",
    "AZ-900": "Microsoft Azure Fundamentals (AZ-900)",
    "BI LAB": "Business Intelligence Lab",
    "REREGISTRED": "Re-Registered Course Session",
    "DMI-REREGISTRED": "Data Mining Re-Registered Session",
}

def clean_str(val):
    if val is None:
        return ""
    s = str(val).replace("\xa0", " ").replace("\u200e", "").replace("\t", " ")
    s = re.sub(r"\s+", " ", s).strip()
    return s

def clean_multiline_str(val):
    if val is None:
        return ""
    s = str(val).replace("\xa0", " ").replace("\u200e", "").replace("\t", " ")
    lines = [re.sub(r"[ ]+", " ", ln).strip() for ln in re.split(r"[\r\n]+", s)]
    return "\n".join(ln for ln in lines if ln)

def clean_phone(val):
    s = clean_str(val)
    if s.endswith(".0"):
        s = s[:-2]
    digits = re.sub(r"\D", "", s)
    if len(digits) > 10 and digits.startswith("91"):
        digits = digits[2:]
    return digits

def clean_emp_id(val):
    s = clean_str(val)
    if s.endswith(".0"):
        s = s[:-2]
    # Check if numeric
    m = re.match(r"^(\d+)$", s)
    if m:
        return m.group(1)
    return s

def norm_name_key(name):
    s = clean_str(name).lower()
    # remove titles
    s = re.sub(r"\b(dr|prof|mr|mrs|ms|smt|shri)\b\.?", " ", s)
    s = re.sub(r"[^a-z0-9]", "", s)
    return s

# Known canonical aliases (normalized name -> empId) built from observed institutional variations
KNOWN_ALIASES_TO_EMPID = {
    "kovvurinagabhargavi": "1330",
    "knagabhargavi": "1330",
    "gsanjivrao": "5150",
    "gsanjeevrao": "5150",
    "godlasanjivrao": "5150",
    "bollumanikyalarao": "2209",
    "bmanikyalarao": "2209",
    "suneetharacharla": "5237",
    "rsuneetha": "5237",
    "dveeraswamy": "6043",
    "dasariveeraswamy": "6043",
    "chaluvadivraghavendran": "4362",
    "mangalapallivamsikrishna": "5038",
    "mvamsikrishna": "5038",
    "vamsikrishna": "5038",
    "mvenkatesh": "4891",
    "krkvprasad": "778",
    "mallireddynaresh": "5285",
    "mnaresh": "5285",
    "vvenkatakumar": "2237",
    "vvvenkatkumar": "2237",
    "vinnakotavenkatakumar": "2237",
    "venkatakumar": "2237",
    "kishorekumarpaleti": "6677",
    "kishorekumar": "6677",
    "knslkumar": "2248",
    "knslakshmanakumar": "2248",
    "nrajesh": "2347",
    "nekkantirajesh": "2347",
    "kaladigovindaraju": "3927",
    "govindaraju": "3927",
    "govindarajulu": "3927",
    "nrambabu": "5225",
    "naladirambabu": "5225",
    "vraviteja": "6103",
    "raviteja": "6103",
    "ravitejavinjamuri": "6103",
    "mramakrishnareddy": "6233",
    "ramakrishnareddy": "6233",
    "ramakrishnareddymule": "6233",
    "tchandrasekhar": "6301",
    "chandrasekhar": "6301",
    "nittarahulpal": "6543",
    "nrahulpal": "6543",
    "rahulpal": "6543",
    "showrirayalubandanadam": "6680",
    "showrirayallu": "6680",
    "sramasubbanna": "6765",
    "ramasubbana": "6765",
    "bdevarajnaik": "6885",
    "devrajnaik": "6885",
    "krajasravankumar": "6946",
    "sravankumar": "6946",
    "vemurisuneetha": "411",
    "vsuneetha": "411",
    "nallaakhila": "2850",
    "msaratchandraprasad": "3108",
    "saratchandra": "3108",
    "thiruveedulasrinivasulu": "3945",
    "tsrinivasulu": "3945",
    "tsrinivas": "3945",
    "dsatyanarayana": "4665",
    "dsatynarayana": "4665",
    "gvssrinivas": "4720",
    "rayavarapusri": "4925",
    "rayavarapusriidivya": "4925",
    "rayavarapusridivya": "4925",
    "rsridivya": "4925",
    "vappalakonda": "5222",
    "appalakonda": "5222",
    "glnarasambavanguri": "5249",
    "narasamba": "5249",
    "chdvpkumari": "5363",
    "khasimbeeshaik": "5394",
    "kasimbeeshaik": "5394",
    "pvvsdnagendrudu": "5568",
    "nagendrudu": "5568",
    "dvenkataravikumar": "5613",
    "dvravikumar": "5613",
    "dbravikumar": "5613",
    "bsnvramanamurthy": "5615",
    "bandasnvramanamurthy": "5615",
    "gsivashankar": "5629",
    "gsivasankar": "5629",
    "gshivashankar": "5629",
    "seelamnagendra": "5647",
    "snagendra": "5647",
    "sunkavillivijayanirmala": "5671",
    "vijaynirmala": "5671",
    "vijayanirmala": "5671",
    "pvbannapurna": "5867",
    "annapurna": "5867",
    "msubrahmanyam": "5971",
    "msubramanyam": "5971",
    "neeligowrisreelakshmi": "5990",
    "gowarisrilakshmi": "5990",
    "alamandasophia": "6132",
    "asophia": "6132",
    "mpravallika": "6139",
    "kodurinagarajani": "6140",
    "nagarajani": "6140",
    "bsnramanamurthy": "5615",
    "mtanmaye": "7069",
    "tanmayamahalakshmi": "7069",
    "pannapurna": "5867",
    "bkameswarasarma": "5054",
    "kameswarasarma": "5054",
    "bulusukameswarasarma": "5054",
    "dsekhar": "6697",
    "dasarisekhar": "6697",
    "prajasekharreddy": "1003",
    "rajasekharreddyp": "1003",
    "rajasekharreddy": "1003",
    "evamsi": "6847",
    "eedavamsi": "6847",
    "ssharini": "6974",
    "satyavadaslakshmisriharini": "6974",
    "knagarajani": "6140",
    "tappitlamercyjasper": "6168",
    "mersyjasper": "6168",
    "dpriyanth": "6455",
    "dunnapriyanth": "6455",
    "priyanth": "6455",
    "kondapallisyamalakalyani": "6458",
    "kshyamalakalyani": "6458",
    "shymalakalyani": "6458",
    "bhemunisaivenkataganesh": "6476",
    "bsaiganesh": "6476",
    "venkataganesh": "6476",
    "blakshmidurga": "6485",
    "chintasridivya": "6496",
    "chsridivya": "6496",
    "ksowjanya": "6566",
    "kadimisowjanya": "6566",
    "ksspraveenkumar": "6689",
    "thorativijayalakshmi": "6792",
    "tvijayalakshmi": "6792",
    "tvijaylakshmi": "6792",
    "mangamsudheer": "6823",
    "msudheer": "6823",
    "sudheer": "6823",
    "padalalakshmikantham": "6897",
    "plakshmikantham": "6897",
    "narpinadivyasri": "6899",
    "ndivyasri": "6899",
    "dphanikumar": "6931",
    "krani": "6932",
    "chikkireddiramya": "6586",
    "chramya": "6586",
    "rramya": "6586",
    "chalapakamahendra": "6756",
    "chmahendra": "6756",
    "mahendra": "6756",
    "chbharathi": "6767",
    "chodavarapubharathi": "6767",
    "sirishaponnaganti": "6898",
    "psireesha": "6898",
    "valavalashalemteja": "6905",
    "vshalimteja": "6905",
    "divyabharathiankabathula": "6944",
    "divyabharati": "6944",
    "divyabharathi": "6944",
    "katakamaswithprem": "6943",
    "ashwithprem": "6943",
    "redrowthupreethi": "6948",
    "shaiknoorbashanazma": "6924",
    "noorbashanazma": "6924",
    "kollahsnagavani": "7065",
    "khsnagavani": "7065",
    "knagavani": "7065",
    "muppanatanmayamahalakshmi": "7069",
    "tanmaymahalakshmi": "7069",
    "patnalabindumadhavi": "7087",
    "pbindhumadhavi": "7087",
    "bindumadhavi": "7087",
    "nagarapunalinikrupa": "7092",
    "nnalinikrupa": "7092",
    "lankapallimahithachopra": "7114",
    "lmahitha": "7114",
    "mahithachopra": "7114",
    "kunchegreeshma": "6892",
    "kgreeshma": "6892",
    "greeshma": "6892",
    "pattashreyaprabhalitha": "6894",
    "shreyaprabalitha": "6894",
    "pshreyaprabhalita": "6894",
    "addakulachaitanya": "6896",
    "achaitanya": "6896",
    "gudupusravani": "6922",
    "gsravani": "6922",
    "egalarahaluramya": "6958",
    "egalaraheluramya": "6958",
    "nallamillivineethadevika": "6988",
    "nvineethadevika": "6988",
    "vinithadevika": "6988",
    "sramsubbana": "6765",
    "vglnarasamba": "5249",
    "glnarasambavanguri": "5249",
    "narasamba": "5249",
    "kasinanagajyothi": "5535",
    "knagajyothi": "5535",
    "jakkipydiyya": "4797",
    "tamilisettysamsonureddy": "1780",
    "kondrapudharani": "5512",
    "doosarlapudiveeravenkatasatish": "5902",
    "gompabharathi": "6050",
    "yakkaladurgaannapurna": "6503",
    "allamnagaatchutha": "6528",
    "perurikusumalathasirisha": "6546",
    "jagarapuaparna": "6610",
    "vijjapureddyswarnadeepikakalyani": "6617",
    "kandaraja": "6695",
    "manasanisatyajyothi": "6726",
    "gsyam": "7042",
    "veerasevendrasatyabasavaganesh": "7053",
    "allamvenkatesh": "7126",
    # Non-AIML / Maths / Softskills / External with Emp IDs from Course allocation & AIML(IV&VI)
    "diddisrinivasarao": "5050",
    "dsrinivasrao": "5050",
    "guddatibalachandramouli": "3711",
    "gbalachandramouli": "3711",
    "bassadevi": "6463",
    "bdevi": "6463",
    "durgabhavanikanchapu": "4832",
    "kdurgabhavani": "4832",
    "dadisandhyasaraswathi": "4845",
    "dsandhyasarasvati": "4845",
    "ehteshamakhter": "6591",
    "ehteshamakhtar": "6591",
    "ekteshamakther": "6591",
    "yadlapallimanikantavenkatasai": "6721",
    "ymanikantasai": "6721",
    "cheeramveeravenkatadurgamahesh": "7029",
    "chveeravenkatadurgamahesh": "7029",
    "pdurgarajachoudhuri": "6840",
    "pdurgarajachouduri": "6840",
    "surendarc": "21011",
    "surendrac": "21011",
    "garimellaeaswerchowdary": "21012",
    "eshwarchowdary": "21012",
    "moraveeranjaneyareddy": "21013",
    "veeranjaneyareddy": "21013",
    "akilthangavel": "21014",
    "akhilt": "21014",
    # External trainers (consistent aliases across sheets)
    "bkameswarasharma": "5054",
    "stejeswarireddy": "EXT-STEJESWARIREDDY",
    "stejeswarreddy": "EXT-STEJESWARIREDDY",
    "stejeswarireedy": "EXT-STEJESWARIREDDY",
    "gvskirankumar": "EXT-GVSKIRANKUMAR",
    "dprajasekharreddy": "1003",
    "gprudhvi": "EXT-GPRUDHVI",
    "pandu": "EXT-PANDU",
}

def infer_building_and_floor(room_str):
    r = clean_str(room_str)
    if not r:
        return ("Unknown", "Unknown", "")
    # Match C7-306 or 306 or Room 306
    m = re.search(r"(\d{3})", r)
    if not m:
        return ("Campus Block", "Unknown", r)
    num = m.group(1)
    floor_digit = num[0]
    floor = {"1": "1st Floor", "2": "2nd Floor", "3": "3rd Floor", "4": "4th Floor"}.get(floor_digit, f"{floor_digit}th Floor")
    # In Aditya AIML campus mapping: 1xx/2xx/3xx in Bhaskara Bhavan (BB), T-Hub rooms in Cotton Bhavan / T-Hub if specified
    if "THUB" in r.upper():
        return ("Cotton Bhavan / T-Hub", floor, num)
    return ("Bhaskara Bhavan", floor, num)

def classify_staff_category(designation, is_programmer=False):
    d = clean_str(designation).lower()
    if is_programmer or "programmer" in d:
        return "PROGRAMMER"
    if "hod" in d or "dean" in d:
        return "LEADERSHIP"
    if "teaching asst" in d or "teaching assistant" in d:
        return "TEACHING_ASST"
    if "associate professor" in d:
        return "ASSOCIATE_PROFESSOR"
    if "assistant professor" in d:
        return "ASSISTANT_PROFESSOR"
    if "professor" in d:
        return "PROFESSOR"
    return "ASSISTANT_PROFESSOR"

# ---------------------------------------------------------------------------
# Data Quality Tracker
# ---------------------------------------------------------------------------

issues = []
def add_issue(severity, category, entity_type, entity_id, message, source="", details=None):
    issues.append({
        "id": f"DQ-{len(issues)+1:04d}",
        "severity": severity,  # ERROR | WARNING | INFO
        "category": category,
        "entityType": entity_type,
        "entityId": str(entity_id),
        "message": message,
        "source": source,
        "details": details or {},
    })

# ---------------------------------------------------------------------------
# STEP 1: Build Canonical Staff Registry
# ---------------------------------------------------------------------------

staff_by_emp = {}       # empId -> dict
alias_index = dict(KNOWN_ALIASES_TO_EMPID)

def register_staff(emp_id, name, designation="", mobile="", department="Department of AIML",
                   is_programmer=False, source="", duties="", extra_meta=None):
    emp_id = clean_emp_id(emp_id)
    name_clean = clean_str(name)
    desig_clean = clean_str(designation)
    mob_clean = clean_phone(mobile)

    if not emp_id and not name_clean:
        return None

    # Resolve empId via alias if missing
    nkey = norm_name_key(name_clean)
    if not emp_id and nkey in alias_index:
        emp_id = alias_index[nkey]

    if not emp_id:
        emp_id = f"EXT-{nkey[:18].upper()}"

    if emp_id not in staff_by_emp:
        staff_by_emp[emp_id] = {
            "empId": emp_id,
            "isSyntheticId": emp_id.startswith("EXT-"),
            "name": name_clean,
            "designation": desig_clean or ("Programmer" if is_programmer else "Faculty"),
            "department": department,
            "category": classify_staff_category(desig_clean, is_programmer),
            "mobile": mob_clean,
            "email": "",
            "duties": duties,
            "sourceNames": [],
            "sources": [],
            "rawDesignations": [],
            "rawMobiles": [],
            "teachingSubjects": set(),
            "assignedSemesters": set(),
            "assignedSections": set(),
            "assignedClassrooms": set(),
            "programmerResponsibilities": [],
            "weeklySchedule": {d: {} for d in DAYS},  # slotId -> list of assignment dicts
            "hasVerifiedTimetable": False,
            "timetableSource": None,
            "reportedLoad": None,
        }
    rec = staff_by_emp[emp_id]
    if name_clean and name_clean not in rec["sourceNames"]:
        rec["sourceNames"].append(name_clean)
    if source and source not in rec["sources"]:
        rec["sources"].append(source)
    if desig_clean and desig_clean not in rec["rawDesignations"]:
        rec["rawDesignations"].append(desig_clean)
    if mob_clean and mob_clean not in rec["rawMobiles"]:
        rec["rawMobiles"].append(mob_clean)
    if duties and not rec["duties"]:
        rec["duties"] = duties
    if desig_clean and rec["designation"] in ("Faculty", ""):
        rec["designation"] = desig_clean
        rec["category"] = classify_staff_category(desig_clean, is_programmer)
    if not rec["mobile"] and mob_clean:
        rec["mobile"] = mob_clean
    elif rec["mobile"] and mob_clean and rec["mobile"] != mob_clean:
        # The 2026-27 timetable workbook (dated 16-12-2026) is newer than the staff list, so its number wins
        if source.startswith(COMBINED_TT_WB):
            old_mob = rec["mobile"]
            rec["mobile"] = mob_clean
            add_issue(
                "WARNING",
                "CONFLICTING_CONTACT",
                "STAFF",
                emp_id,
                f"Conflicting mobile numbers for {rec['name']} ({emp_id}): staff list={old_mob} vs {source.split('/')[0]}={mob_clean} (resolved to {mob_clean})",
                source,
                {"existing": old_mob, "incoming": mob_clean, "resolvedTo": mob_clean},
            )
        else:
            add_issue(
                "WARNING",
                "CONFLICTING_CONTACT",
                "STAFF",
                emp_id,
                f"Conflicting mobile numbers for {rec['name']} ({emp_id}): {rec['mobile']} vs {mob_clean}",
                source,
                {"existing": rec["mobile"], "incoming": mob_clean},
            )
    if nkey:
        alias_index[nkey] = emp_id
    return emp_id

def resolve_staff_id(name_str):
    s = clean_str(name_str)
    if not s:
        return None
    # Handle "6103-DR. RAVITEJA VINJAMURI"
    m = re.match(r"^(\d{3,6})\s*-\s*(.+)$", s)
    if m:
        eid, nm = m.group(1), m.group(2)
        if eid in staff_by_emp:
            return eid
        return register_staff(eid, nm, department="External / Cross-Dept", source="CourseSelection")
    nkey = norm_name_key(s)
    if nkey in alias_index:
        return alias_index[nkey]
    # Substring fallback across registered staff
    for eid, rec in staff_by_emp.items():
        if norm_name_key(rec["name"]) == nkey:
            return eid
    return None

def get_staff_name_safe(fac_id, fallback_raw):
    if fac_id and fac_id in staff_by_emp:
        return staff_by_emp[fac_id]["name"]
    return fallback_raw

# 1A. Parse staff list.xlsx -> 'Staff list Updated 24.11.2026' (primary), 'Staff list Updated', 'Staff list Updated 24.11.20 (2'
wb_staff = openpyxl.load_workbook(os.path.join(DATA_DIR, "staff list.xlsx"), data_only=True)

def parse_two_col_staff_sheet(ws, sheet_name, is_primary=False):
    in_programmers = False
    seen_in_sheet = set()
    for r in range(1, ws.max_row + 1):
        c1 = clean_str(ws.cell(r, 1).value)
        if c1.lower() == "programmers":
            in_programmers = True
            continue
        if c1.lower() in ("sno.", "department of artificial intelligence and machine learning", "staff list", ""):
            if not c1 and not clean_str(ws.cell(r, 7).value):
                continue
        # Left block: cols 1..5, Right block: cols 7..11
        for base in (1, 7):
            sno_val = clean_str(ws.cell(r, base).value)
            emp_val = clean_emp_id(ws.cell(r, base + 1).value)
            name_val = clean_str(ws.cell(r, base + 2).value)
            desig_val = clean_str(ws.cell(r, base + 3).value)
            mob_val = clean_phone(ws.cell(r, base + 4).value)
            if not emp_val or not name_val or sno_val.lower().startswith("sno"):
                continue
            if not re.match(r"^\d+$", emp_val):
                continue
            if emp_val in seen_in_sheet:
                add_issue("ERROR", "DUPLICATE_EMPID", "STAFF", emp_val,
                          f"Duplicate Emp ID {emp_val} ({name_val}) inside sheet {sheet_name}", f"staff list.xlsx/{sheet_name}")
            seen_in_sheet.add(emp_val)
            duties = ""
            if "hod" in desig_val.lower() and "dy" not in desig_val.lower():
                duties = "Head of Department (AIML)"
            elif "dy.hod" in desig_val.lower():
                duties = "Deputy Head of Department (AIML)"
            elif "dean" in desig_val.lower():
                duties = "Dean (Career Development)"
            register_staff(
                emp_val,
                name_val,
                designation=desig_val,
                mobile=mob_val,
                department="Department of AIML",
                is_programmer=in_programmers or ("programmer" in desig_val.lower()),
                source=f"staff list.xlsx/{sheet_name}",
                duties=duties,
            )

# Parse older sheet first for cross-check, Wait — parse 24.11.2026 first so latest designations win, then cross-check!
parse_two_col_staff_sheet(wb_staff["Staff list Updated 24.11.2026"], "Staff list Updated 24.11.2026", is_primary=True)
parse_two_col_staff_sheet(wb_staff["Staff list Updated"], "Staff list Updated", is_primary=False)

# Parse 'Staff list Updated 24.11.20 (2' (DevOps Programmer Training)
ws_prog_tr = wb_staff["Staff list Updated 24.11.20 (2"]
for r in range(7, ws_prog_tr.max_row + 1):
    emp_val = clean_emp_id(ws_prog_tr.cell(r, 2).value)
    name_val = clean_str(ws_prog_tr.cell(r, 3).value)
    dept_val = clean_str(ws_prog_tr.cell(r, 4).value)
    desig_val = clean_str(ws_prog_tr.cell(r, 5).value)
    mob_val = clean_phone(ws_prog_tr.cell(r, 6).value)
    if emp_val and name_val:
        dept_full = "Department of AIML" if dept_val.upper() == "AIML" else f"Department of {dept_val}"
        eid = register_staff(
            emp_val,
            name_val,
            designation=desig_val,
            mobile=mob_val,
            department=dept_full,
            is_programmer=True,
            source="staff list.xlsx/DevOpsTraining",
        )
        if eid:
            staff_by_emp[eid]["programmerResponsibilities"].append("CI/CD Using DevOps Lab Technical Enhancement")

# 1B. Parse Course allocation (1) (3).xls -> Sheet1 (Discrete Mathematics faculty with Emp ID & mobile)
wb_ca = xlrd.open_workbook(os.path.join(DATA_DIR, "Course allocation (1) (3).xls"))
sh_ca_dm = wb_ca.sheet_by_name("Sheet1")
for r in range(5, sh_ca_dm.nrows):
    emp_val = clean_emp_id(sh_ca_dm.cell_value(r, 4))
    name_val = clean_str(sh_ca_dm.cell_value(r, 5))
    mob_val = clean_phone(sh_ca_dm.cell_value(r, 6))
    sec_info = clean_str(sh_ca_dm.cell_value(r, 3))
    if emp_val and name_val:
        register_staff(
            emp_val,
            name_val,
            designation="Associate Professor (Mathematics / Discrete Math)",
            mobile=mob_val,
            department="Basic Sciences / Mathematics (AIML Teaching)",
            source="Course allocation (1) (3).xls/Sheet1",
            duties=f"Discrete Mathematics ({sec_info})" if sec_info else "",
        )

# 1C. Pre-register EmpId-Name pairs from AIML(IV&VI).xlsx so Microsoft/External/Softskills get real Emp IDs
wb_sel = openpyxl.load_workbook(os.path.join(DATA_DIR, "AIML(IV&VI).xlsx"), data_only=True)
for sname, start_r in [("VI-SEM", 12), ("IV-SEM(AIML)", 11), ("IV-SEM(MS)", 11)]:
    ws = wb_sel[sname]
    for r in range(start_r, ws.max_row + 1):
        for c in range(5, ws.max_column + 1):
            val = clean_str(ws.cell(r, c).value)
            m = re.match(r"^(\d{3,6})\s*-\s*(.+)$", val)
            if m:
                eid, nm = m.group(1), m.group(2)
                if eid not in staff_by_emp:
                    dept = "Microsoft / Industry Partner" if eid.startswith("210") else "Department / Allied Teaching"
                    register_staff(eid, nm, designation="Faculty / Instructor", department=dept,
                                   source=f"AIML(IV&VI).xlsx/{sname}")
                else:
                    nkey = norm_name_key(nm)
                    if nkey:
                        alias_index[nkey] = eid

# ---------------------------------------------------------------------------
# STEP 2: Merged Cell Helper & Timetable Parsers
# ---------------------------------------------------------------------------

def build_merged_map(ws):
    """Returns dict (r, c) -> (top_r, top_c, col_span, row_span, val, fill_rgb)"""
    mmap = {}
    for rng in ws.merged_cells.ranges:
        top_cell = ws.cell(rng.min_row, rng.min_col)
        val = top_cell.value
        fill_rgb = None
        if top_cell.fill and top_cell.fill.fill_type:
            sc = top_cell.fill.start_color
            if sc and isinstance(sc.rgb, str):
                fill_rgb = sc.rgb
        col_span = rng.max_col - rng.min_col + 1
        row_span = rng.max_row - rng.min_row + 1
        for rr in range(rng.min_row, rng.max_row + 1):
            for cc in range(rng.min_col, rng.max_col + 1):
                mmap[(rr, cc)] = (rng.min_row, rng.min_col, col_span, row_span, val, fill_rgb)
    return mmap

def get_cell_info(ws, mmap, r, c, preserve_newlines=False):
    fmt = clean_multiline_str if preserve_newlines else clean_str
    if (r, c) in mmap:
        tr, tc, cs, rs, val, fill_rgb = mmap[(r, c)]
        return fmt(val), fill_rgb, (r == tr and c == tc), cs, rs, tc
    cell = ws.cell(r, c)
    fill_rgb = None
    if cell.fill and cell.fill.fill_type:
        sc = cell.fill.start_color
        if sc and isinstance(sc.rgb, str):
            fill_rgb = sc.rgb
    return fmt(cell.value), fill_rgb, True, 1, 1, c

def parse_assignment_text(raw_text, is_programmer_sheet=False):
    """
    Parses an individual timetable cell string such as:
      'DL-VI TT-5 THUB CA C7-306'
      'WADUMERNS-IV CA TT-8 (SI) C22-208'
      'ESIII-IV CA TT-5\\nESIII-IV TT-9(Microsoft-1)'
      'WADUMERNS-4th CA TT-5 (Programmer) · Room 203'
    """
    lines = [clean_str(x) for x in str(raw_text).split("\n") if clean_str(x)]
    parsed = []
    for line in lines:
        up = line.upper()
        if up == "LUNCH":
            parsed.append({"type": "BREAK", "subjectCode": "LUNCH", "subjectName": "Lunch Break", "raw": line})
            continue
        if "REREGISTRED" in up:
            parsed.append({
                "type": "RE_REGISTERED",
                "subjectCode": line.split("-")[0].strip() if "-" in line else "REREG",
                "subjectName": "Re-Registered Course Session",
                "semester": "",
                "section": "",
                "room": "",
                "building": "Campus Block",
                "raw": line,
            })
            continue

        # Extract Room (e.g. C7-306, Room 203, C18-209, C9-215)
        room = ""
        m_room = re.search(r"\b(C\d+-\d+|Room\s+\d+)\b", line, re.IGNORECASE)
        if m_room:
            room = m_room.group(1)

        # Extract Semester
        semester = ""
        if re.search(r"-(VI|6th)\b|\bVI\b", line, re.IGNORECASE):
            semester = "VI"
        elif re.search(r"-(IV|4th)\b|\bIV\b", line, re.IGNORECASE):
            semester = "IV"

        # Extract TT section
        section = ""
        m_tt = re.search(r"(TT-?\d+(?:\s*\([^)]+\))?(?:\s+(?:THUB(?:\s+CA)?|QS\s+CA|CA-?\d|NS|MAD|GOOGLE|SI))?)", line, re.IGNORECASE)
        if m_tt:
            section = clean_str(m_tt.group(1))

        # Subject code is prefix before -IV / -VI / -4th / -6th or first token
        subj_code = line
        m_subj = re.match(r"^([A-Za-z0-9&]+?)(?:-(?:IV|VI|4th|6th))(?:\b|\s|-)", line, re.IGNORECASE)
        if m_subj:
            subj_code = m_subj.group(1).strip()
        elif " " in line and not room:
            subj_code = line.split(" ")[0].strip()

        if subj_code.startswith("103"):
            subj_code = "103"

        subj_name = SUBJECT_TITLES.get(subj_code.upper(), subj_code)
        bldg, floor, room_num = infer_building_and_floor(room)

        if is_programmer_sheet or "(PROGRAMMER)" in up:
            atype = "PROGRAMMER_LAB"
        elif "(LAB SUPPORT)" in up:
            atype = "LAB_SUPPORT"
        else:
            atype = "TEACHING"

        parsed.append({
            "type": atype,
            "subjectCode": subj_code,
            "subjectName": subj_name,
            "semester": semester,
            "section": section,
            "room": room_num or room,
            "roomLabel": room,
            "building": bldg if (room_num or room) else "",
            "floor": floor if room_num else "",
            "raw": line,
        })
    return parsed

# 2A. Individual faculty and programmer timetables (combined workbook)
def parse_individual_blocks(ws, sheet_name, workbook_name, is_programmer_sheet=False):
    mmap = build_merged_map(ws)
    r = 1
    parsed_count = 0
    while r <= ws.max_row:
        header_val = clean_str(ws.cell(r, 1).value)
        if "·" in header_val and not header_val.startswith("Day"):
            parts = [clean_str(p) for p in header_val.split("·")]
            staff_name = parts[0]
            desig = parts[1] if len(parts) > 1 else ("Programmer" if is_programmer_sheet else "Assistant Professor")
            emp_id = ""
            mobile = ""
            for p in parts[2:]:
                m_emp = re.search(r"Emp\s*code\s*([A-Za-z0-9-]+)", p, re.IGNORECASE)
                if m_emp:
                    emp_id = m_emp.group(1)
                m_ph = re.search(r"Ph:\s*(\d+)", p, re.IGNORECASE)
                if m_ph:
                    mobile = m_ph.group(1)

            # Temporary codes (AIMLTMP..) yield to an Emp ID already known for the same person
            if not emp_id or emp_id.upper().startswith("AIMLTMP"):
                emp_id = resolve_staff_id(staff_name) or emp_id
            eid = register_staff(
                emp_id or "",
                staff_name,
                designation=desig,
                mobile=mobile,
                department="Department of AIML" if not (emp_id and str(emp_id).startswith("EXT-")) else "Allied / Training Faculty",
                is_programmer=is_programmer_sheet,
                source=f"{workbook_name}/{sheet_name}",
            )
            if eid:
                rec = staff_by_emp[eid]
                rec["hasVerifiedTimetable"] = True
                rec["timetableSource"] = f"{workbook_name}/{sheet_name}"
                # Look for Day \ Time header on r+1
                if r + 1 <= ws.max_row and "Day" in clean_str(ws.cell(r + 1, 1).value):
                    for offset in range(2, 8):
                        dr = r + offset
                        if dr > ws.max_row:
                            break
                        day_str = clean_str(ws.cell(dr, 1).value)
                        if day_str not in DAYS:
                            continue
                        # Load column (col 10)
                        load_val = clean_str(ws.cell(dr if offset == 2 else r + 2, 10).value)
                        if load_val and not rec["reportedLoad"]:
                            rec["reportedLoad"] = load_val
                        # Slots S1..S8 at cols 2..9
                        for c in range(2, 10):
                            slot_meta = PERIOD_SLOTS[c - 2]
                            slot_id = slot_meta["id"]
                            val, fill_rgb, is_origin, cs, rs, origin_c = get_cell_info(ws, mmap, dr, c, preserve_newlines=True)
                            if not val:
                                continue
                            # Lab support is written as "(Lab support)" in the text, so cell shading is ignored
                            entries = parse_assignment_text(val, is_programmer_sheet=is_programmer_sheet)
                            for entry in entries:
                                if entry["type"] == "BREAK":
                                    rec["weeklySchedule"][day_str].setdefault(slot_id, []).append({
                                        "slotId": slot_id,
                                        "startTime": slot_meta["start"],
                                        "endTime": slot_meta["end"],
                                        "timeRange": slot_meta["timeRange"],
                                        "type": "BREAK",
                                        "subjectCode": "LUNCH",
                                        "subjectName": "Lunch Break",
                                        "semester": "",
                                        "section": "",
                                        "room": "",
                                        "building": "",
                                        "floor": "",
                                        "isMultiPeriod": cs > 1,
                                        "blockSpan": cs,
                                        "source": f"{workbook_name}/{sheet_name}",
                                        "rawText": entry["raw"],
                                    })
                                else:
                                    rec["weeklySchedule"][day_str].setdefault(slot_id, []).append({
                                        "slotId": slot_id,
                                        "startTime": slot_meta["start"],
                                        "endTime": slot_meta["end"],
                                        "timeRange": slot_meta["timeRange"],
                                        "type": entry["type"],
                                        "subjectCode": entry["subjectCode"],
                                        "subjectName": entry["subjectName"],
                                        "semester": entry["semester"],
                                        "section": entry["section"],
                                        "room": entry.get("room", ""),
                                        "roomLabel": entry.get("roomLabel", ""),
                                        "building": entry.get("building", ""),
                                        "floor": entry.get("floor", ""),
                                        "isMultiPeriod": cs > 1,
                                        "blockSpan": cs,
                                        "source": f"{workbook_name}/{sheet_name}",
                                        "rawText": entry["raw"],
                                    })
                                    rec["teachingSubjects"].add(entry["subjectCode"])
                                    if entry["semester"]:
                                        rec["assignedSemesters"].add(entry["semester"])
                                    if entry["section"]:
                                        rec["assignedSections"].add(entry["section"])
                                    if entry.get("room"):
                                        rec["assignedClassrooms"].add(entry.get("room"))
                                    if is_programmer_sheet:
                                        desc = f"{entry['subjectCode']} ({entry['semester'] or 'Lab'} {entry['section']})".strip()
                                        if desc not in rec["programmerResponsibilities"]:
                                            rec["programmerResponsibilities"].append(desc)
                parsed_count += 1
                r += 7
                continue
        r += 1
    return parsed_count


# ---------------------------------------------------------------------------
# 2-PRE. Combined 2026-27 timetable workbook (16-12-2026) and room-wise allocations
# ---------------------------------------------------------------------------
ROOMWISE_WBS = [
    ("IV", "AIML_IV_Sem_Room_Wise_Allocation.xlsx"),
    ("VI", "AIML_VI_Sem_Room_Wise_Allocation.xlsx"),
]

def split_faculty_cell(raw):
    """'Dr.M.Venkatesh\nPh: 9059735168' -> ('Dr.M.Venkatesh', '9059735168'); '—' -> ('', '')"""
    text = clean_multiline_str(raw)
    if not text or text in ("—", "-", "–"):
        return "", ""
    lines = text.split("\n")
    name = clean_str(lines[0])
    phone = ""
    for ln in lines[1:]:
        m = re.search(r"Ph:\s*(\d{10})", ln)
        if m:
            phone = m.group(1)
    return name, phone

def parse_lab_session(raw):
    """'Tue  9:30 - 11:10' -> ('Tue', '9:30 - 11:10')"""
    s = clean_str(raw)
    if not s or s in ("—", "-"):
        return None
    m = re.match(r"^(Mon|Tue|Wed|Thu|Fri|Sat)\s+(.+)$", s)
    if not m:
        return {"day": "", "time": s}
    return {"day": m.group(1), "time": m.group(2)}

# (semester, "T<n>", roomNo) -> {"classCode", "roomLabel", "courses"}
roomwise_by_room = {}
course_titles_by_code = {}

def resolve_roomwise_faculty(name, phone, source):
    if not name:
        return None
    if re.match(r"^(to be allotted|tba|na)$", name, re.IGNORECASE):
        return None
    fid = resolve_staff_id(name)
    if fid and fid not in staff_by_emp:
        # Alias known but never registered (trainers who appear only in allocation sheets)
        fid = register_staff(fid, name, designation="External / Softskills & Aptitude Trainer",
                             department="Training & Placement / External", source=source)
    elif not fid:
        fid = register_staff("", name, designation="Faculty", source=source)
    if fid and phone:
        # Phones in the room-wise files come from the 13-12-2026 faculty workload: fill gaps only
        rec = staff_by_emp.get(fid)
        if rec and not rec["mobile"]:
            rec["mobile"] = phone
            if phone not in rec["rawMobiles"]:
                rec["rawMobiles"].append(phone)
    return fid

def parse_roomwise_workbook(semester, wb_name):
    path = os.path.join(DATA_DIR, wb_name)
    if not os.path.exists(path):
        return 0
    wb = openpyxl.load_workbook(path, data_only=True)
    rooms = 0
    for sheet_name in wb.sheetnames:
        if sheet_name.lower().startswith("all"):
            continue
        ws = wb[sheet_name]
        tt_num = ""
        current = None
        course = None
        for r in range(1, ws.max_row + 1):
            a = clean_str(ws.cell(r, 1).value)
            if a.startswith("Timetable:"):
                m = re.search(r"TT-?\s*(\d+)", a, re.IGNORECASE)
                tt_num = m.group(1) if m else tt_num
                continue
            if a.startswith("Class / Room No:"):
                label = clean_str(a.split(":", 1)[1])
                m = re.match(r"^(C\d+)-(\d{3})$", label, re.IGNORECASE)
                if not m or not tt_num:
                    add_issue("WARNING", "UNPARSED_ROOM_ALLOCATION", "TIMETABLE", f"{semester}-{sheet_name}",
                              f"Could not read class/room '{label}' in {wb_name}/{sheet_name}", f"{wb_name}/{sheet_name}")
                    current = None
                    continue
                current = {"classCode": m.group(1).upper(), "roomLabel": label.upper(), "courses": []}
                roomwise_by_room[(semester, f"T{tt_num}", m.group(2))] = current
                rooms += 1
                course = None
                continue
            if current is None or a == "S.No":
                continue
            title = clean_str(ws.cell(r, 2).value)
            f1_raw, f2_raw, prog_raw = ws.cell(r, 4).value, ws.cell(r, 5).value, ws.cell(r, 6).value
            session = parse_lab_session(ws.cell(r, 7).value)
            remarks = clean_str(ws.cell(r, 8).value)
            src = f"{wb_name}/{sheet_name}"
            if a and title:
                m_code = re.search(r"\(([^()]+?)-(?:IV|VI)\)\s*$", title)
                code = m_code.group(1).strip() if m_code else ""
                plain_title = re.sub(r"\s*\([^()]*\)\s*$", "", title).strip()
                if code:
                    course_titles_by_code.setdefault(code.upper(), plain_title)
                f1_name, f1_phone = split_faculty_cell(f1_raw)
                course = {
                    "courseTitle": plain_title,
                    "courseCode": code,
                    "hoursPerWeek": ws.cell(r, 3).value if isinstance(ws.cell(r, 3).value, (int, float)) else None,
                    "faculty": f1_name,
                    "facultyId": resolve_roomwise_faculty(f1_name, f1_phone, src) or "",
                    "labSessions": [],
                    "remarks": [],
                }
                current["courses"].append(course)
            elif course is None or not (session or clean_str(f2_raw) or clean_str(prog_raw)):
                continue
            if remarks:
                course["remarks"].append(remarks)
            if session:
                lead_name, lead_phone = split_faculty_cell(f1_raw) if not a else ("", "")
                f2_name, f2_phone = split_faculty_cell(f2_raw)
                p_name, p_phone = split_faculty_cell(prog_raw)
                course["labSessions"].append({
                    **session,
                    "secondFaculty": f2_name,
                    "secondFacultyId": resolve_roomwise_faculty(f2_name, f2_phone, src) or "",
                    "programmer": p_name,
                    "programmerId": resolve_roomwise_faculty(p_name, p_phone, src) or "",
                })
    return rooms

wb_comb = openpyxl.load_workbook(os.path.join(DATA_DIR, COMBINED_TT_WB), data_only=True)
ind_fac_count = parse_individual_blocks(wb_comb["Individual timetables"], "Individual timetables", COMBINED_TT_WB)
ind_prog_count = parse_individual_blocks(wb_comb["Programmers"], "Programmers", COMBINED_TT_WB, is_programmer_sheet=True)

# Room-wise files after the individual timetables, so faculty resolve to their registered Emp IDs
roomwise_room_count = sum(parse_roomwise_workbook(sem, name) for sem, name in ROOMWISE_WBS)
for code, title in course_titles_by_code.items():
    SUBJECT_TITLES.setdefault(code, title)
for rec in staff_by_emp.values():
    for day_slots in rec["weeklySchedule"].values():
        for entries in day_slots.values():
            for entry in entries:
                if entry.get("subjectName") == entry.get("subjectCode"):
                    entry["subjectName"] = SUBJECT_TITLES.get(str(entry["subjectCode"]).upper(), entry["subjectName"])

# 2B. Parse Section Timetables (VI Sem & IV Sem)
section_timetables = []   # list of normalized section timetable objects
classroom_allocations = {}  # (sem, tt_code, class_code) -> {roomNo, building, floor, facultyBySubject}

def parse_section_timetable_sheet(ws, workbook_name, sheet_name, expected_sem):
    mmap = build_merged_map(ws)
    # Find semester & timetable title & header row ("Day\Time")
    tt_line = ""
    wef_line = ""
    day_header_row = None
    for r in range(1, min(20, ws.max_row + 1)):
        row_txt = " ".join(clean_str(ws.cell(r, c).value) for c in range(1, 10) if ws.cell(r, c).value)
        if "Time Table" in row_txt or "TimeTable" in row_txt:
            tt_line = row_txt
        m_wef = re.search(r"W\.E\.F[:\s]+([0-9-]+)", row_txt)
        if m_wef:
            wef_line = m_wef.group(1)
        c1 = clean_str(ws.cell(r, 1).value)
        if c1.startswith("Day") and day_header_row is None:
            day_header_row = r


    if day_header_row is None:
        return None

    # Extract canonical section key
    m_tt = re.search(r"(?:Time\s*Table|TimeTable)\s*:\s*(.+?)(?:\s+W\.E\.F|$)", tt_line, re.IGNORECASE)
    tt_raw = clean_str(m_tt.group(1)) if m_tt else sheet_name
    # Normalize TT code e.g. T1..T11 (handles T4CA2, T5CA3, T11(GOOGLE), etc.)
    m_num = re.search(r"(?:T|TT-?)(\d+)", tt_raw, re.IGNORECASE)
    tt_num = m_num.group(1) if m_num else ""
    canonical_code = f"{expected_sem}-T{tt_num}" if tt_num else f"{expected_sem}-{sheet_name}"

    # Parse 6 day rows
    days_data = {}
    for dr in range(day_header_row + 1, day_header_row + 7):
        if dr > ws.max_row:
            break
        day_val = clean_str(ws.cell(dr, 1).value)
        if day_val not in DAYS:
            continue
        slots = {}
        for c in range(2, 10):
            slot_meta = PERIOD_SLOTS[c - 2]
            slot_id = slot_meta["id"]
            val, fill_rgb, is_origin, cs, rs, origin_c = get_cell_info(ws, mmap, dr, c)
            val_clean = clean_str(val)
            is_lunch = val_clean.upper() == "LUNCH"
            is_activity = "ACTIVITY" in val_clean.upper()
            if val_clean.upper() in ("NO CLASSES", "NO CLASS"):
                val_clean = ""
            slots[slot_id] = {
                "slotId": slot_id,
                "startTime": slot_meta["start"],
                "endTime": slot_meta["end"],
                "timeRange": slot_meta["timeRange"],
                "subjectCode": val_clean if val_clean else "FREE",
                "subjectName": SUBJECT_TITLES.get(val_clean.upper(), val_clean or "Free / Unscheduled"),
                "isBreak": is_lunch,
                "isActivity": is_activity,
                "isFree": not bool(val_clean),
                "blockSpan": cs,
                "isMergedContinuation": (not is_origin and cs > 1),
            }
        days_data[day_val] = slots

    # Parse footer Room No / Subject / Faculty table
    room_header_row = None
    for r in range(day_header_row + 7, ws.max_row + 1):
        if clean_str(ws.cell(r, 1).value).lower().startswith("room"):
            room_header_row = r
            break

    classrooms = []
    if room_header_row:
        subj_headers = [clean_str(ws.cell(room_header_row, c).value) for c in range(2, ws.max_column + 1)]
        for rr in range(room_header_row + 1, ws.max_row + 1):
            room_cell = clean_str(ws.cell(rr, 1).value)
            if not room_cell or "time table in-charge" in room_cell.lower():
                break
            if re.match(r"^\d{3}$", room_cell):
                # Combined workbook lists bare room numbers; class codes come from the room-wise files
                rw = roomwise_by_room.get((expected_sem, f"T{tt_num}", room_cell))
                if rw:
                    room_cell = rw["roomLabel"]
                else:
                    add_issue("WARNING", "ROOM_WITHOUT_CLASS_CODE", "TIMETABLE", f"{canonical_code}/{room_cell}",
                              f"Room {room_cell} of {canonical_code} has no class code in the room-wise allocation files",
                              f"{workbook_name}/{sheet_name}")
                    room_cell = f"R{room_cell}-{room_cell}"
            if not re.match(r"^[CR]\d+", room_cell, re.IGNORECASE):
                continue
            class_code = room_cell.split("-")[0].strip().upper()
            bldg, floor, room_num = infer_building_and_floor(room_cell)
            fac_map = {}
            for idx, subj_title in enumerate(subj_headers):
                if not subj_title:
                    continue
                fac_raw = clean_str(ws.cell(rr, idx + 2).value)
                if not fac_raw or re.match(r"^to be allotted$", fac_raw, re.IGNORECASE):
                    continue
                fac_id = resolve_staff_id(fac_raw)
                if fac_id and fac_id not in staff_by_emp:
                    fac_id = register_staff(fac_id, fac_raw, designation="External / Softskills & Aptitude Trainer", department="Training & Placement / External", source=f"{workbook_name}/{sheet_name}")
                if not fac_id and fac_raw not in ("F1", "CCT-1"):
                    add_issue("WARNING", "UNMATCHED_FACULTY_IN_TIMETABLE", "TIMETABLE",
                              f"{canonical_code}/{room_cell}",
                              f"Faculty '{fac_raw}' for '{subj_title}' not found in Staff Master",
                              f"{workbook_name}/{sheet_name}")
                fac_map[subj_title] = {
                    "subjectTitle": subj_title,
                    "facultyRaw": fac_raw,
                    "facultyId": fac_id or "",
                    "facultyName": get_staff_name_safe(fac_id, fac_raw),
                }
            classrooms.append({
                "classCode": class_code,
                "roomLabel": room_cell,
                "roomNo": room_num or room_cell,
                "building": bldg,
                "floor": floor,
                "facultyBySubject": fac_map,
                "courses": (roomwise_by_room.get((expected_sem, f"T{tt_num}", room_num)) or {}).get("courses", []),
            })
            classroom_allocations[(expected_sem, f"T{tt_num}", class_code)] = classrooms[-1]

    return {
        "sectionKey": canonical_code,
        "semester": expected_sem,
        "ttCode": f"T{tt_num}" if tt_num else sheet_name,
        "title": tt_raw,
        "wef": wef_line or "07-12-2026",
        "academicYear": "2026-27",
        "sourceWorkbook": workbook_name,
        "sourceWorksheet": sheet_name,
        "classrooms": classrooms,
        "days": days_data,
    }

for s in wb_comb.sheetnames:
    m_sheet = re.match(r"^(IV|VI)-T\d+$", s)
    if not m_sheet:
        continue
    parsed = parse_section_timetable_sheet(wb_comb[s], COMBINED_TT_WB, s, m_sheet.group(1))
    if parsed:
        section_timetables.append(parsed)

# Cross-fill staff subject/room enrichments from section timetables when INDIVIDUALS omitted room
section_tt_by_key = {st["sectionKey"]: st for st in section_timetables}
for eid, rec in staff_by_emp.items():
    for day in DAYS:
        for slot_id, entries in rec["weeklySchedule"][day].items():
            for entry in entries:
                if entry["type"] == "BREAK":
                    continue
                if not entry.get("room") and entry.get("semester") and entry.get("section"):
                    m_t = re.search(r"TT-?(\d+)", entry["section"], re.IGNORECASE)
                    if m_t:
                        sk = f"{entry['semester']}-T{m_t.group(1)}"
                        st = section_tt_by_key.get(sk)
                        if st:
                            # If only 1 classroom, assign its room
                            if len(st["classrooms"]) == 1:
                                cr = st["classrooms"][0]
                                entry["room"] = cr["roomNo"]
                                entry["roomLabel"] = cr["roomLabel"]
                                entry["building"] = cr["building"]
                                entry["floor"] = cr["floor"]
                                rec["assignedClassrooms"].add(cr["roomNo"])
                            else:
                                # Match by facultyId in classrooms
                                matched_rooms = []
                                for cr in st["classrooms"]:
                                    for fm in cr["facultyBySubject"].values():
                                        if fm["facultyId"] == eid:
                                            matched_rooms.append(cr)
                                            break
                                if len(matched_rooms) == 1:
                                    cr = matched_rooms[0]
                                    entry["room"] = cr["roomNo"]
                                    entry["roomLabel"] = cr["roomLabel"]
                                    entry["building"] = cr["building"]
                                    entry["floor"] = cr["floor"]
                                    rec["assignedClassrooms"].add(cr["roomNo"])

# Check conflicting staff schedules (same staff, same day & slot, >1 distinct non-break rooms or >1 distinct subjects)
for eid, rec in staff_by_emp.items():
    for day in DAYS:
        for slot_id, entries in rec["weeklySchedule"][day].items():
            teaching = [e for e in entries if e["type"] != "BREAK"]
            if len(teaching) > 1:
                rooms = {e.get("room") for e in teaching if e.get("room")}
                # Multiple sections in same slot (e.g. combined ESIII/APT) vs conflicting rooms
                if len(rooms) > 1:
                    add_issue(
                        "WARNING",
                        "CONFLICTING_FACULTY_SCHEDULE",
                        "STAFF",
                        eid,
                        f"{rec['name']} has multiple rooms in {day} {slot_id}: {', '.join(sorted(rooms))}",
                        rec.get("timetableSource") or "",
                        {"day": day, "slotId": slot_id, "assignments": [e["rawText"] for e in teaching]},
                    )

# ---------------------------------------------------------------------------
# STEP 3: Student Master & Proctor Mapping Integration
# ---------------------------------------------------------------------------

students_by_key = {}  # (semester, rollNo) -> student dict
proctors_map = {}     # proctorKey -> proctor summary

def normalize_tt_track(raw_tt, semester):
    s = clean_str(raw_tt)
    m = re.search(r"Time\s*Table\s*-?\s*(\d+)\s*(\([^)]+\))?", s, re.IGNORECASE)
    if m:
        num = m.group(1)
        tag = m.group(2) or ""
        if tag == "(S1)":
            tag = "(SI)"
        return f"T{num}{tag}", f"T{num}"
    return s, ""

def ensure_student(roll_no, name, semester, branch="AIML", source=""):
    roll = clean_str(roll_no).upper()
    key = (semester, roll)
    if key not in students_by_key:
        students_by_key[key] = {
            "rollNo": roll,
            "name": clean_str(name),
            "gender": None,
            "branch": branch or "AIML",
            "degree": "B.Tech",
            "semester": semester,
            "academicYear": "2026-27",
            "section": "",
            "ttCode": "",
            "classCode": "",
            "assignedRoom": "",
            "building": "",
            "floor": "",
            "phone": "",
            "email": f"{roll.lower()}@adityauniversity.in",
            "academicProctor": None,
            "cloudProgramProctor": None,
            "proctorConflicts": [],
            "courseAllocations": [],
            "sources": [],
        }
    st = students_by_key[key]
    if name and not st["name"]:
        st["name"] = clean_str(name)
    if source and source not in st["sources"]:
        st["sources"].append(source)
    return st

def parse_selection_sheet(ws, sheet_name, semester, start_row):
    headers = [clean_str(ws.cell(start_row - 1, c).value) for c in range(1, ws.max_column + 1)]
    seen = set()
    for r in range(start_row, ws.max_row + 1):
        roll = clean_str(ws.cell(r, 2).value).upper()
        name = clean_str(ws.cell(r, 3).value)
        tt_raw = clean_str(ws.cell(r, 4).value)
        if not roll:
            continue
        if roll in seen:
            add_issue("ERROR", "DUPLICATE_ROLL_NO", "STUDENT", roll,
                      f"Duplicate roll number {roll} in AIML(IV&VI).xlsx/{sheet_name}", f"AIML(IV&VI).xlsx/{sheet_name}")
        seen.add(roll)
        st = ensure_student(roll, name, semester, source=f"AIML(IV&VI).xlsx/{sheet_name}")
        sec_label, tt_code = normalize_tt_track(tt_raw, semester)
        # In IV-SEM(MS), Time Table-1(MS) -> T9(MICROSOFT1), Time Table-2(MS) -> T10(MICROSOFT2)
        if sheet_name == "IV-SEM(MS)":
            if tt_code == "T1":
                tt_code = "T9"
                sec_label = "T9(MICROSOFT1)"
            elif tt_code == "T2":
                tt_code = "T10"
                sec_label = "T10(MICROSOFT2)"
        st["section"] = sec_label
        st["ttCode"] = tt_code

        # Parse course allocations (col 5..max_col)
        allocs = []
        fac_ids_for_room = set()
        for c in range(5, ws.max_column + 1):
            course_code = headers[c - 1] if c - 1 < len(headers) else ""
            val = clean_str(ws.cell(r, c).value)
            if not val or not course_code:
                continue
            m = re.match(r"^(\d{3,6})\s*-\s*(.+)$", val)
            fid = m.group(1) if m else resolve_staff_id(val)
            fname = m.group(2).strip() if m else val
            if fid and fid in staff_by_emp:
                fname = staff_by_emp[fid]["name"]
                fac_ids_for_room.add(fid)
            allocs.append({
                "courseCode": course_code,
                "facultyId": fid or "",
                "facultyName": fname,
                "raw": val,
            })
        st["courseAllocations"] = allocs

        # Determine exact classroom (C1..C23) by matching allocated facultyIds against section timetable classrooms
        sec_tt = section_tt_by_key.get(f"{semester}-{tt_code}")
        if sec_tt and sec_tt["classrooms"]:
            best_cr = None
            best_score = -1
            for cr in sec_tt["classrooms"]:
                cr_fids = {fm["facultyId"] for fm in cr["facultyBySubject"].values() if fm.get("facultyId")}
                score = len(cr_fids & fac_ids_for_room)
                if score > best_score:
                    best_score = score
                    best_cr = cr
            if best_cr and (best_score > 0 or len(sec_tt["classrooms"]) == 1):
                st["classCode"] = best_cr["classCode"]
                st["assignedRoom"] = best_cr["roomNo"]
                st["building"] = best_cr["building"]
                st["floor"] = best_cr["floor"]

parse_selection_sheet(wb_sel["VI-SEM"], "VI-SEM", "VI", 12)
parse_selection_sheet(wb_sel["IV-SEM(AIML)"], "IV-SEM(AIML)", "IV", 11)
parse_selection_sheet(wb_sel["IV-SEM(MS)"], "IV-SEM(MS)", "IV", 11)

# 3B. Parse VI Sem Proctoring Mapping
wb_vi_proc = openpyxl.load_workbook(os.path.join(DATA_DIR, "2026-27_VI sem Proctoring Mapping.xlsx"), data_only=True)
ws_vip = wb_vi_proc["Student list"]
for r in range(8, ws_vip.max_row + 1):
    roll = clean_str(ws_vip.cell(r, 2).value).upper()
    name = clean_str(ws_vip.cell(r, 3).value)
    branch = clean_str(ws_vip.cell(r, 4).value) or "AIML"
    sem = clean_str(ws_vip.cell(r, 5).value) or "VI"
    proctor_raw = clean_str(ws_vip.cell(r, 6).value)
    if not roll:
        continue
    in_sel = ("VI", roll) in students_by_key
    st = ensure_student(roll, name, "VI", branch, source="2026-27_VI sem Proctoring Mapping.xlsx")
    if not in_sel:
        add_issue("WARNING", "MISSING_TIMETABLE_SELECTION", "STUDENT", roll,
                  f"VI-Sem student {roll} ({name}) present in Proctoring Mapping but absent from AIML(IV&VI).xlsx/VI-SEM",
                  "2026-27_VI sem Proctoring Mapping.xlsx")
    pid = resolve_staff_id(proctor_raw)
    st["academicProctor"] = {
        "name": staff_by_emp[pid]["name"] if pid else proctor_raw,
        "empId": pid or "",
        "rawName": proctor_raw,
        "source": "2026-27_VI sem Proctoring Mapping.xlsx",
    }

# 3C. Parse IV Sem Proctoring Mapping (Sheet1 & Sheet2)
wb_iv_proc = openpyxl.load_workbook(os.path.join(DATA_DIR, "IV sem proctoring list_final.xlsx"), data_only=True)
ws_ivp1 = wb_iv_proc["Sheet1"]
for r in range(6, ws_ivp1.max_row + 1):
    roll = clean_str(ws_ivp1.cell(r, 2).value).upper()
    name = clean_str(ws_ivp1.cell(r, 3).value)
    branch = clean_str(ws_ivp1.cell(r, 4).value) or "AIML"
    proctor_raw = clean_str(ws_ivp1.cell(r, 6).value)
    if not roll:
        continue
    st = ensure_student(roll, name, "IV", branch, source="IV sem proctoring list_final.xlsx/Sheet1")
    pid = resolve_staff_id(proctor_raw)
    if not pid and proctor_raw:
        pid = register_staff("", proctor_raw, department="AIML / Proctoring", source="IV sem proctoring list_final.xlsx/Sheet1")
    st["academicProctor"] = {
        "name": staff_by_emp[pid]["name"] if pid else proctor_raw,
        "empId": pid or "",
        "rawName": proctor_raw,
        "source": "IV sem proctoring list_final.xlsx/Sheet1",
    }

ws_ivp2 = wb_iv_proc["Sheet2"]
for r in range(5, ws_ivp2.max_row + 1):
    roll = clean_str(ws_ivp2.cell(r, 3).value).upper()
    name = clean_str(ws_ivp2.cell(r, 4).value)
    branch = clean_str(ws_ivp2.cell(r, 5).value) or "AIML"
    proctor_raw = clean_str(ws_ivp2.cell(r, 6).value)
    if not roll:
        continue
    st = ensure_student(roll, name, "IV", branch, source="IV sem proctoring list_final.xlsx/Sheet2")
    pid = resolve_staff_id(proctor_raw)
    if not pid and proctor_raw:
        pid = register_staff("", proctor_raw, department="AIML / Proctoring", source="IV sem proctoring list_final.xlsx/Sheet2")
    incoming_proc = {
        "name": staff_by_emp[pid]["name"] if pid else proctor_raw,
        "empId": pid or "",
        "rawName": proctor_raw,
        "source": "IV sem proctoring list_final.xlsx/Sheet2",
    }
    if st["academicProctor"] and norm_name_key(st["academicProctor"]["rawName"]) != norm_name_key(proctor_raw):
        st["proctorConflicts"].append({
            "existing": st["academicProctor"],
            "incoming": incoming_proc,
        })
        add_issue("ERROR", "PROCTOR_MAPPING_CONFLICT", "STUDENT", roll,
                  f"Conflicting academic proctor for {roll}: Sheet1='{st['academicProctor']['rawName']}' vs Sheet2='{proctor_raw}'",
                  "IV sem proctoring list_final.xlsx")
    else:
        st["academicProctor"] = incoming_proc

# 3D. Parse Microsoft & Google Cloud Proctor Mapping (NEVER overwrites academicProctor!)
wb_mg = openpyxl.load_workbook(os.path.join(DATA_DIR, "2026-27_IV_Microsoft_Google Cloud_Proctor mapping.xlsx"), data_only=True)
for sheet_name, prog_label in [("Microsoft", "Microsoft"), ("Google Cloud", "Google Cloud")]:
    ws_mg = wb_mg[sheet_name]
    start_r = 3 if sheet_name == "Microsoft" else 2
    for r in range(start_r, ws_mg.max_row + 1):
        roll = clean_str(ws_mg.cell(r, 2).value).upper()
        name = clean_str(ws_mg.cell(r, 3).value)
        branch = clean_str(ws_mg.cell(r, 4).value) or "AIML"
        proctor_raw = clean_str(ws_mg.cell(r, 6).value)
        if not roll:
            continue
        st = ensure_student(roll, name, "IV", branch, source=f"2026-27_IV_Microsoft_Google Cloud_Proctor mapping.xlsx/{sheet_name}")
        pid = resolve_staff_id(proctor_raw)
        st["cloudProgramProctor"] = {
            "program": prog_label,
            "name": staff_by_emp[pid]["name"] if pid else proctor_raw,
            "empId": pid or "",
            "rawName": proctor_raw,
            "source": f"2026-27_IV_Microsoft_Google Cloud_Proctor mapping.xlsx/{sheet_name}",
        }
        # If Google Cloud student has no section yet, tag timetable track T11(GOOGLE) if T11 exists
        if prog_label == "Google Cloud" and not st["section"]:
            st["section"] = "T11(GOOGLE)"
            st["ttCode"] = "T11"
            cr = classroom_allocations.get(("IV", "T11", "C20"))
            if cr:
                st["classCode"] = cr["classCode"]
                st["assignedRoom"] = cr["roomNo"]
                st["building"] = cr["building"]
                st["floor"] = cr["floor"]
        elif prog_label == "Microsoft" and not st["section"]:
            st["section"] = "MS (Unassigned T9/T10)"

# ---------------------------------------------------------------------------
# STEP 4: Parse Course Allocation (.xls) for Course Allocation Master
# ---------------------------------------------------------------------------
course_allocations_master = []
sh_ca = wb_ca.sheet_by_name("on 02-07-2026")
current_sem = "III (Historical Odd Sem)"
for r in range(sh_ca.nrows):
    row_vals = [clean_str(sh_ca.cell_value(r, c)) for c in range(sh_ca.ncols)]
    joined = " ".join(row_vals)
    if "VI Semester" in joined:
        current_sem = "VI"
        continue
    if "III Semester" in joined:
        current_sem = "III (Historical Odd Sem)"
        continue
    subj = row_vals[2] if len(row_vals) > 2 else ""
    if not subj or subj.startswith(("III Semester", "VI Semester")):
        continue
    l_val, t_val, p_val, c_val = row_vals[4:8]
    alloc_entries = []
    for c in range(9, sh_ca.ncols):
        fv = row_vals[c]
        if fv and fv != "A":
            fid = resolve_staff_id(fv)
            alloc_entries.append({
                "colIndex": c,
                "facultyRaw": fv,
                "facultyId": fid or "",
            })
    if alloc_entries:
        course_allocations_master.append({
            "semester": current_sem,
            "courseCode": row_vals[1],
            "courseTitle": subj,
            "credits": c_val,
            "assignments": alloc_entries,
        })

# ---------------------------------------------------------------------------
# STEP 5: Data Validation & Summaries
# ---------------------------------------------------------------------------

unmapped_students = []
missing_tt_students = []
for (sem, roll), st in sorted(students_by_key.items()):
    if not st["academicProctor"]:
        unmapped_students.append({
            "rollNo": roll,
            "name": st["name"],
            "semester": sem,
            "hasCloudProctor": bool(st["cloudProgramProctor"]),
        })
        add_issue(
            "WARNING",
            "UNMAPPED_ACADEMIC_PROCTOR",
            "STUDENT",
            roll,
            f"Student {roll} ({st['name']}, Sem {sem}) has no academic proctor assigned" +
            (f" (has {st['cloudProgramProctor']['program']} proctor: {st['cloudProgramProctor']['name']})" if st["cloudProgramProctor"] else ""),
            ", ".join(st["sources"]),
        )
    if not st["section"]:
        missing_tt_students.append({"rollNo": roll, "name": st["name"], "semester": sem})
        add_issue(
            "WARNING",
            "MISSING_TIMETABLE_ASSIGNMENT",
            "STUDENT",
            roll,
            f"Student {roll} ({st['name']}, Sem {sem}) has no section/timetable assignment in AIML(IV&VI).xlsx",
            ", ".join(st["sources"]),
        )

# Build Proctors Master
proctor_agg = defaultdict(lambda: {
    "empId": "",
    "name": "",
    "academicWardsVI": [],
    "academicWardsIV": [],
    "cloudWards": [],
    "program": "Academic",
})

for (sem, roll), st in sorted(students_by_key.items()):
    ap = st["academicProctor"]
    if ap:
        pkey = ap["empId"] or norm_name_key(ap["name"])
        p = proctor_agg[pkey]
        p["empId"] = ap["empId"]
        p["name"] = ap["name"]
        if sem == "VI":
            p["academicWardsVI"].append(roll)
        else:
            p["academicWardsIV"].append(roll)
    cp = st["cloudProgramProctor"]
    if cp:
        pkey = cp["empId"] or norm_name_key(cp["name"])
        p = proctor_agg[pkey]
        p["empId"] = cp["empId"]
        p["name"] = cp["name"]
        p["cloudWards"].append({"rollNo": roll, "program": cp["program"]})

# Check staff without timetable & invalid contacts
staff_without_tt = []
invalid_contacts = []
synthetic_staff = []
for eid, rec in sorted(staff_by_emp.items()):
    if rec["isSyntheticId"]:
        synthetic_staff.append({"empId": eid, "name": rec["name"], "sources": rec["sources"]})
        add_issue("INFO", "UNMATCHED_FACULTY_EMPID", "STAFF", eid,
                  f"Staff '{rec['name']}' appears in schedules/proctoring without an Emp ID in staff list.xlsx",
                  ", ".join(rec["sources"]))
    if not rec["hasVerifiedTimetable"]:
        staff_without_tt.append({"empId": eid, "name": rec["name"], "category": rec["category"]})
    if not rec["mobile"] or len(rec["mobile"]) != 10:
        invalid_contacts.append({"empId": eid, "name": rec["name"], "mobile": rec["mobile"]})
        if not rec["isSyntheticId"]:
            add_issue("WARNING", "INVALID_CONTACT", "STAFF", eid,
                      f"Staff {rec['name']} ({eid}) has missing or non-10-digit mobile: '{rec['mobile']}'",
                      ", ".join(rec["sources"]))

# Serialize staffMaster.json
staff_list_out = []
for idx, (eid, rec) in enumerate(sorted(staff_by_emp.items(), key=lambda kv: (kv[1]["isSyntheticId"], kv[1]["name"])), start=1):
    # Compute teaching hours summary
    teaching_periods = 0
    lab_support_periods = 0
    programmer_periods = 0
    for d in DAYS:
        for slot_id, entries in rec["weeklySchedule"][d].items():
            for e in entries:
                if e["type"] == "TEACHING":
                    teaching_periods += 1
                elif e["type"] == "LAB_SUPPORT":
                    lab_support_periods += 1
                elif e["type"] == "PROGRAMMER_LAB":
                    programmer_periods += 1

    staff_list_out.append({
        "sNo": idx,
        "empId": rec["empId"],
        "isSyntheticId": rec["isSyntheticId"],
        "name": rec["name"],
        "designation": rec["designation"],
        "department": rec["department"],
        "category": rec["category"],
        "mobile": rec["mobile"],
        "email": rec["email"],
        "duties": rec["duties"],
        "teachingSubjects": sorted(rec["teachingSubjects"]),
        "assignedSemesters": sorted(rec["assignedSemesters"]),
        "assignedSections": sorted(rec["assignedSections"]),
        "assignedClassrooms": sorted(rec["assignedClassrooms"]),
        "programmerResponsibilities": rec["programmerResponsibilities"],
        "hasVerifiedTimetable": rec["hasVerifiedTimetable"],
        "timetableSource": rec["timetableSource"],
        "reportedLoad": rec["reportedLoad"],
        "weeklyStats": {
            "teachingPeriods": teaching_periods,
            "labSupportPeriods": lab_support_periods,
            "programmerPeriods": programmer_periods,
            "totalAssignedPeriods": teaching_periods + lab_support_periods + programmer_periods,
        },
        "weeklySchedule": rec["weeklySchedule"],
        "sourceNames": rec["sourceNames"],
        "sources": rec["sources"],
    })

students_out = [st for (_, _), st in sorted(students_by_key.items())]
proctors_out = []
for pkey, p in sorted(proctor_agg.items(), key=lambda kv: kv[1]["name"]):
    st_rec = staff_by_emp.get(p["empId"], {})
    proctors_out.append({
        "empId": p["empId"],
        "name": p["name"],
        "designation": st_rec.get("designation", "Faculty Proctor"),
        "department": st_rec.get("department", "Department of AIML"),
        "mobile": st_rec.get("mobile", ""),
        "academicWardsVI": p["academicWardsVI"],
        "academicWardsIV": p["academicWardsIV"],
        "cloudWards": p["cloudWards"],
        "totalWards": len(p["academicWardsVI"]) + len(p["academicWardsIV"]) + len(p["cloudWards"]),
    })

vi_count = sum(1 for s in students_out if s["semester"] == "VI")
iv_count = sum(1 for s in students_out if s["semester"] == "IV")

data_quality_report = {
    "generatedAt": datetime.now().isoformat(),
    "summary": {
        "totalUniqueStaff": len(staff_list_out),
        "aimlCoreStaffWithEmpId": sum(1 for s in staff_list_out if not s["isSyntheticId"]),
        "staffWithVerifiedTimetable": sum(1 for s in staff_list_out if s["hasVerifiedTimetable"]),
        "staffWithoutTimetable": len(staff_without_tt),
        "totalStudents": len(students_out),
        "studentsBySemester": {"IV": iv_count, "VI": vi_count},
        "totalProctors": len(proctors_out),
        "unmappedAcademicProctorStudents": len(unmapped_students),
        "missingTimetableStudents": len(missing_tt_students),
        "unmatchedFacultyWithoutEmpId": len(synthetic_staff),
        "invalidOrMissingContacts": len(invalid_contacts),
        "totalIssues": len(issues),
        "errorsCount": sum(1 for i in issues if i["severity"] == "ERROR"),
        "warningsCount": sum(1 for i in issues if i["severity"] == "WARNING"),
        "infoCount": sum(1 for i in issues if i["severity"] == "INFO"),
    },
    "issues": issues,
}

with open(os.path.join(OUT_DIR, "staffMaster.json"), "w", encoding="utf-8") as fp:
    json.dump(staff_list_out, fp, indent=2, ensure_ascii=False)

with open(os.path.join(OUT_DIR, "studentsMaster.json"), "w", encoding="utf-8") as fp:
    json.dump(students_out, fp, indent=2, ensure_ascii=False)

with open(os.path.join(OUT_DIR, "proctorsMaster.json"), "w", encoding="utf-8") as fp:
    json.dump(proctors_out, fp, indent=2, ensure_ascii=False)

with open(os.path.join(OUT_DIR, "timetablesMaster.json"), "w", encoding="utf-8") as fp:
    json.dump({"periodSlots": PERIOD_SLOTS, "sections": section_timetables}, fp, indent=2, ensure_ascii=False)

with open(os.path.join(OUT_DIR, "courseAllocations.json"), "w", encoding="utf-8") as fp:
    json.dump(course_allocations_master, fp, indent=2, ensure_ascii=False)

with open(os.path.join(OUT_DIR, "dataQualityReport.json"), "w", encoding="utf-8") as fp:
    json.dump(data_quality_report, fp, indent=2, ensure_ascii=False)

print("=== INSTITUTIONAL DATA EXTRACTION COMPLETE ===")
print(json.dumps(data_quality_report["summary"], indent=2))
