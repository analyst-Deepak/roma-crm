const fs = require('fs');
const path = require('path');

const content = fs.readFileSync(path.join(__dirname, '..', 'NEW_FMS.csv'), 'utf8');
const lines = content.split(/\r?\n/);
console.log('Total lines in CSV:', lines.length);

function parseCsvLine(line) {
  const parts = [];
  let inQuotes = false;
  let current = '';
  for (let c = 0; c < line.length; c++) {
    const char = line[c];
    if (char === '"') {
      inQuotes = !inQuotes;
    } else if (char === ',' && !inQuotes) {
      parts.push(current.trim());
      current = '';
    } else {
      current += char;
    }
  }
  parts.push(current.trim());
  return parts;
}

const headers = parseCsvLine(lines[0]);
console.log('Total Columns in Header:', headers.length);
headers.forEach((h, i) => console.log(`${i}: "${h}"`));

for (let r = 1; r <= 6; r++) {
  if (lines[r]) {
    console.log(`\n--- Line ${r + 1} ---`);
    const row = parseCsvLine(lines[r]);
    console.log(`Col 0 (Timestamp): ${row[0]}, Col 1 (Id): ${row[1]}, Col 2 (Party): ${row[2]}, Col 3 (Address): ${row[3]}, Col 4 (Person): ${row[4]}, Col 5 (Mobile): ${row[5]}`);
  }
}
