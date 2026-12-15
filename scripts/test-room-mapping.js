const fs = require('fs');
const roster = JSON.parse(fs.readFileSync('src/data/realStudentRoster.json', 'utf8'));

// Room allocation rules based on V-SEMESTER table:
// T1: C1 -> Room 224
// T2: C2 -> Room 301
// T3: C3 -> Room 303 (1st half, 69 students) & C4 -> Room 304 (2nd half, 69 students)
// T4: C5 -> Room 305 (1st half, 62 students) & C6 -> Room 306 (2nd half, 61 students)
// T5(T Hub): C7 -> Room 113
// T6: C8 -> Room 114

const enrichedRoster = roster.map(student => {
  let classCode = '';
  let roomNo = '';
  let floor = '';
  let building = '';

  if (student.timetableCode === 'T1(NS)') {
    classCode = 'C1';
    roomNo = '224';
    floor = '2nd Floor';
    building = 'Bill Gates Bhavan';
  } else if (student.timetableCode === 'T2(MAD)') {
    classCode = 'C2';
    roomNo = '301';
    floor = '3rd Floor';
    building = 'Bill Gates Bhavan';
  } else if (student.timetableCode === 'T3(CA1)') {
    // S.No 123 to 260 (138 students)
    // First 69: S.No 123 to 191 -> C3 (Room 303)
    // Next 69: S.No 192 to 260 -> C4 (Room 304)
    if (student.sNo <= 191) {
      classCode = 'C3';
      roomNo = '303';
      floor = '3rd Floor';
      building = 'Bill Gates Bhavan';
    } else {
      classCode = 'C4';
      roomNo = '304';
      floor = '3rd Floor';
      building = 'Bill Gates Bhavan';
    }
  } else if (student.timetableCode === 'T4(CA2)') {
    // S.No 261 to 383 (123 students)
    // First 62: S.No 261 to 322 -> C5 (Room 305)
    // Next 61: S.No 323 to 383 -> C6 (Room 306)
    if (student.sNo <= 322) {
      classCode = 'C5';
      roomNo = '305';
      floor = '3rd Floor';
      building = 'Bill Gates Bhavan';
    } else {
      classCode = 'C6';
      roomNo = '306';
      floor = '3rd Floor';
      building = 'Bill Gates Bhavan';
    }
  } else if (student.timetableCode === 'T5(T-HUB)') {
    classCode = 'C7';
    roomNo = '113';
    floor = '1st Floor';
    building = 'Cotton Bhavan / T-Hub Block';
  } else if (student.timetableCode === 'T6(CA3)') {
    classCode = 'C8';
    roomNo = '114';
    floor = '1st Floor';
    building = 'Cotton Bhavan / T-Hub Block';
  }

  return {
    ...student,
    classCode,
    roomNo,
    floor,
    building
  };
});

// Count by Class and Room
const roomCounts = {};
enrichedRoster.forEach(s => {
  const key = `Class ${s.classCode} (Room ${s.roomNo}) [${s.timetableCode}]`;
  roomCounts[key] = (roomCounts[key] || 0) + 1;
});

console.log('Room Allocation Counts:');
for (const [k, count] of Object.entries(roomCounts)) {
  console.log(`  ${k.padEnd(45)}: ${count} students`);
}

console.log('\nTotal Mapped Students:', enrichedRoster.length);

fs.writeFileSync('src/data/realStudentRoster.json', JSON.stringify(enrichedRoster, null, 2));
console.log('Updated src/data/realStudentRoster.json with classCode, roomNo, floor, building.');
