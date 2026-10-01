const fs = require('fs');
const path = require('path');

const csvPath = path.join(__dirname, 'Meeting Checklist.csv');
const csvRaw = fs.readFileSync(csvPath, 'utf8').trim();
const lines = csvRaw.split(/\r?\n/);

const headers = lines[0].split(',').map(h => h.trim());
console.log('Headers count:', headers.length);

// Column mappings
const items = [
  'appointment_scheduled',
  'verify_client_location',
  'inform_staff',
  'car_arrangement',
  'reach_on_time',
  'questionnaire_sheet',
  'gift',
  'two_pens',
  'pad_tablet',
  'notepad_sticky_pad',
  'visiting_cards',
  'pppl_badge',
  'formal_attire',
  'review_customer_records',
  'present_company_profile',
  'understand_client_process',
  'discuss_fuel_usage',
  'ask_for_referrals',
  'click_photographs',
  'request_testimonial_feedback',
  'send_thank_you_email'
];

const checklistLabels = [
  'Appointment scheduled through CRM',
  "Verify and obtain the client's location from CRM before travel",
  'Inform concerned staff via WhatsApp/Email about the visit',
  "Inform Varsha Ma'am one day before for car arrangement",
  'Reach the meeting location on time',
  'Questionnaire Sheet',
  'Gift (as per designation)',
  '2 Pens',
  'Pad/Tablet',
  'Notepad/Sticky Pad',
  'Visiting Cards',
  'PPPL Badge',
  'Formal Attire',
  'Review customer records before meeting',
  'Present company profile/System/Sales Deck',
  "Understand client's process",
  'Discuss usage of our fuel in their process',
  'Ask for referrals',
  'Click photographs',
  'Request testimonial/feedback',
  'Send thank-you email with photo attachment'
];

let sql = `-- Migration for Meeting_Checklist
DROP TABLE IF EXISTS Meeting_Checklist;

CREATE TABLE IF NOT EXISTS Meeting_Checklist (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    date TEXT DEFAULT '',
    party_name TEXT DEFAULT '',
    appointment_scheduled TEXT DEFAULT 'FALSE',
    verify_client_location TEXT DEFAULT 'FALSE',
    inform_staff TEXT DEFAULT 'FALSE',
    car_arrangement TEXT DEFAULT 'FALSE',
    reach_on_time TEXT DEFAULT 'FALSE',
    questionnaire_sheet TEXT DEFAULT 'FALSE',
    gift TEXT DEFAULT 'FALSE',
    two_pens TEXT DEFAULT 'FALSE',
    pad_tablet TEXT DEFAULT 'FALSE',
    notepad_sticky_pad TEXT DEFAULT 'FALSE',
    visiting_cards TEXT DEFAULT 'FALSE',
    pppl_badge TEXT DEFAULT 'FALSE',
    formal_attire TEXT DEFAULT 'FALSE',
    review_customer_records TEXT DEFAULT 'FALSE',
    present_company_profile TEXT DEFAULT 'FALSE',
    understand_client_process TEXT DEFAULT 'FALSE',
    discuss_fuel_usage TEXT DEFAULT 'FALSE',
    ask_for_referrals TEXT DEFAULT 'FALSE',
    click_photographs TEXT DEFAULT 'FALSE',
    request_testimonial_feedback TEXT DEFAULT 'FALSE',
    send_thank_you_email TEXT DEFAULT 'FALSE',
    checklist_json TEXT DEFAULT '{}',
    completed_count INTEGER DEFAULT 0,
    total_count INTEGER DEFAULT 21,
    created_at TEXT DEFAULT (datetime('now', 'localtime'))
);

`;

for (let i = 1; i < lines.length; i++) {
  const line = lines[i].trim();
  if (!line) continue;
  
  // Parse CSV line taking commas inside quotes into account if any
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

  const date = (parts[0] || '').replace(/'/g, "''");
  const partyName = (parts[1] || '').replace(/'/g, "''");
  
  const values = [];
  const jsonMap = {};
  let completed = 0;

  for (let j = 0; j < 21; j++) {
    const val = (parts[j + 2] || 'FALSE').toUpperCase() === 'TRUE' ? 'TRUE' : 'FALSE';
    values.push(`'${val}'`);
    jsonMap[checklistLabels[j]] = val === 'TRUE';
    if (val === 'TRUE') completed++;
  }

  const jsonStr = JSON.stringify(jsonMap).replace(/'/g, "''");
  
  sql += `INSERT INTO Meeting_Checklist (date, party_name, ${items.join(', ')}, checklist_json, completed_count, total_count) VALUES ('${date}', '${partyName}', ${values.join(', ')}, '${jsonStr}', ${completed}, 21);\n`;
}

fs.writeFileSync(path.join(__dirname, 'd1', 'push_meeting_checklist.sql'), sql, 'utf8');
console.log('Generated d1/push_meeting_checklist.sql successfully with', lines.length - 1, 'rows.');
