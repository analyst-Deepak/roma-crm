const fs = require('fs');
const path = require('path');

const csvPath = path.join(__dirname, '..', 'NEW_FMS.csv');
const content = fs.readFileSync(csvPath, 'utf8');

function parseCSV(text) {
  const rows = [];
  let currentRow = [];
  let currentVal = '';
  let inQuotes = false;
  
  for (let i = 0; i < text.length; i++) {
    const char = text[i];
    const nextChar = text[i + 1];

    if (char === '"') {
      if (inQuotes && nextChar === '"') {
        currentVal += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (char === ',' && !inQuotes) {
      currentRow.push(currentVal.trim());
      currentVal = '';
    } else if ((char === '\r' || char === '\n') && !inQuotes) {
      if (char === '\r' && nextChar === '\n') {
        i++;
      }
      currentRow.push(currentVal.trim());
      currentVal = '';
      if (currentRow.length > 1 || currentRow[0] !== '') {
        rows.push(currentRow);
      }
      currentRow = [];
    } else {
      currentVal += char;
    }
  }

  if (currentRow.length > 0 || currentVal !== '') {
    currentRow.push(currentVal.trim());
    if (currentRow.length > 1 || currentRow[0] !== '') {
      rows.push(currentRow);
    }
  }

  return rows;
}

const allRows = parseCSV(content);
console.log('Total parsed CSV rows:', allRows.length);

const headerRow = allRows[0];

// Filter data rows
const dataRows = [];
const seenIds = new Map();
let autoIdCounter = 1;

for (let r = 1; r < allRows.length; r++) {
  const row = allRows[r];
  const col0 = (row[0] || '').trim();
  const col1 = (row[1] || '').trim();
  const col2 = (row[2] || '').trim();

  if (col0 === 'Timestamp' && col1 === 'Id') continue;
  if (!col0 && !col1 && !col2) continue;
  if (col1.length === 0 && col2.length === 0) continue;

  let leadId = col1;
  if (!leadId) {
    leadId = `PPPL-26-${String(autoIdCounter++).padStart(4, '0')}`;
  } else if (seenIds.has(leadId)) {
    // If duplicate ID exists in sheet, make it unique so PRIMARY KEY doesn't fail
    const count = seenIds.get(leadId) + 1;
    seenIds.set(leadId, count);
    leadId = `${leadId}-${count}`;
  } else {
    seenIds.set(leadId, 1);
  }

  row[1] = leadId;
  dataRows.push(row);
}

console.log('Valid data rows to migrate:', dataRows.length);

// Let's define the exact column definitions for NEW_FMS
const columns = [
  { col: 0, name: 'timestamp', type: "TEXT DEFAULT ''" },
  { col: 1, name: 'id', type: "TEXT PRIMARY KEY" },
  { col: 2, name: 'party_name', type: "TEXT NOT NULL DEFAULT ''" },
  { col: 3, name: 'address', type: "TEXT DEFAULT ''" },
  { col: 4, name: 'person_name', type: "TEXT DEFAULT ''" },
  { col: 5, name: 'mobile_no', type: "TEXT DEFAULT ''" },
  { col: 6, name: 'mcb_kit_url', type: "TEXT DEFAULT ''" },
  { col: 7, name: 'last_remarks', type: "TEXT DEFAULT ''" },
  { col: 8, name: 'district', type: "TEXT DEFAULT ''" },
  { col: 9, name: 'state', type: "TEXT DEFAULT ''" },
  { col: 10, name: 'sales_person_name', type: "TEXT DEFAULT ''" },
  { col: 11, name: 'source', type: "TEXT DEFAULT ''" },
  { col: 12, name: 'gmail_id', type: "TEXT DEFAULT ''" },
  { col: 13, name: 'followup_date', type: "TEXT DEFAULT ''" },
  { col: 14, name: 'stage', type: "TEXT NOT NULL DEFAULT 'COLD'" },
  { col: 15, name: 'lead_planned_date', type: "TEXT DEFAULT ''" },
  { col: 16, name: 'lead_actual_date', type: "TEXT DEFAULT ''" },
  { col: 17, name: 'lead_status', type: "TEXT DEFAULT ''" },
  { col: 18, name: 'product_details', type: "TEXT DEFAULT ''" },
  { col: 19, name: 'mcb_requirement_url', type: "TEXT DEFAULT ''" },
  { col: 20, name: 'pain_points', type: "TEXT DEFAULT ''" },
  { col: 21, name: 'kit_url', type: "TEXT DEFAULT ''" },
  { col: 22, name: 'meeting_followup_date', type: "TEXT DEFAULT ''" },
  { col: 23, name: 'meeting_planned_date', type: "TEXT DEFAULT ''" },
  { col: 24, name: 'meeting_actual_date', type: "TEXT DEFAULT ''" },
  { col: 25, name: 'meeting_status', type: "TEXT DEFAULT ''" },
  { col: 26, name: 'reschedule_date', type: "TEXT DEFAULT ''" },
  { col: 27, name: 'discussion_points', type: "TEXT DEFAULT ''" },
  { col: 28, name: 'meeting_person_name', type: "TEXT DEFAULT ''" },
  { col: 29, name: 'meeting_contact_number', type: "TEXT DEFAULT ''" },
  { col: 30, name: 'bullet_point_remarks', type: "TEXT DEFAULT ''" },
  { col: 31, name: 'picture_of_meeting_url', type: "TEXT DEFAULT ''" },
  { col: 32, name: 'tech_planned_date', type: "TEXT DEFAULT ''" },
  { col: 33, name: 'tech_actual_date', type: "TEXT DEFAULT ''" },
  { col: 34, name: 'tech_status', type: "TEXT DEFAULT ''" },
  { col: 35, name: 'tech_product', type: "TEXT DEFAULT ''" },
  { col: 36, name: 'tech_density', type: "TEXT DEFAULT ''" },
  { col: 37, name: 'tech_gcv', type: "TEXT DEFAULT ''" },
  { col: 38, name: 'tech_flash_point', type: "TEXT DEFAULT ''" },
  { col: 39, name: 'tech_moisture', type: "TEXT DEFAULT ''" },
  { col: 40, name: 'tech_carbon_content', type: "TEXT DEFAULT ''" },
  { col: 41, name: 'tech_sulphur', type: "TEXT DEFAULT ''" },
  { col: 42, name: 'tech_remarks', type: "TEXT DEFAULT ''" },
  { col: 43, name: 'tech_sediment', type: "TEXT DEFAULT ''" },
  { col: 44, name: 'tech_kit_attachment_url', type: "TEXT DEFAULT ''" },
  { col: 45, name: 'tech_time_delay', type: "TEXT DEFAULT ''" },
  { col: 46, name: 'negotiation_planned_date', type: "TEXT DEFAULT ''" },
  { col: 47, name: 'negotiation_actual_date', type: "TEXT DEFAULT ''" },
  { col: 48, name: 'negotiation_status', type: "TEXT DEFAULT ''" },
  { col: 49, name: 'quotation_url', type: "TEXT DEFAULT ''" },
  { col: 50, name: 'unit', type: "TEXT DEFAULT ''" },
  { col: 51, name: 'final_price', type: "TEXT DEFAULT ''" },
  { col: 52, name: 'quantity', type: "TEXT DEFAULT ''" },
  { col: 53, name: 'payment_terms', type: "TEXT DEFAULT ''" },
  { col: 54, name: 'delivery_schedule', type: "TEXT DEFAULT ''" },
  { col: 55, name: 'party_type', type: "TEXT DEFAULT ''" },
  { col: 56, name: 'negotiation_remark', type: "TEXT DEFAULT ''" },
  { col: 57, name: 'negotiation_kit_url', type: "TEXT DEFAULT ''" },
  { col: 58, name: 'negotiation_time_delay', type: "TEXT DEFAULT ''" },
  { col: 59, name: 'order_planned_date', type: "TEXT DEFAULT ''" },
  { col: 60, name: 'order_actual_date', type: "TEXT DEFAULT ''" },
  { col: 61, name: 'order_copy_url', type: "TEXT DEFAULT ''" },
  { col: 62, name: 'delivery_in', type: "TEXT DEFAULT ''" },
  { col: 63, name: 'unloading', type: "TEXT DEFAULT ''" },
  { col: 64, name: 'motor_pump_requirement', type: "TEXT DEFAULT ''" },
  { col: 65, name: 'transport', type: "TEXT DEFAULT ''" },
  { col: 66, name: 'order_remark', type: "TEXT DEFAULT ''" },
  { col: 67, name: 'order_attachment_url', type: "TEXT DEFAULT ''" },
  { col: 68, name: 'order_status', type: "TEXT DEFAULT ''" },
  { col: 69, name: 'order_time_delay', type: "TEXT DEFAULT ''" },
  { col: 70, name: 'closed_at', type: "TEXT DEFAULT ''" },
  { col: 71, name: 'close_reason', type: "TEXT DEFAULT ''" },
  { col: 72, name: 'close_remark', type: "TEXT DEFAULT ''" },
  { col: 73, name: 'sample_planned_date', type: "TEXT DEFAULT ''" },
  { col: 74, name: 'sample_actual_date', type: "TEXT DEFAULT ''" },
  { col: 75, name: 'sample_status', type: "TEXT DEFAULT ''" },
  { col: 76, name: 'sample_product_name', type: "TEXT DEFAULT ''" },
  { col: 77, name: 'sample_qty', type: "TEXT DEFAULT ''" },
  { col: 78, name: 'sample_dispatch_date', type: "TEXT DEFAULT ''" },
  { col: 79, name: 'sample_remark', type: "TEXT DEFAULT ''" },
  { col: 80, name: 'sample_attachment', type: "TEXT DEFAULT ''" },
  { col: 81, name: 'entry_by_id', type: "TEXT DEFAULT ''" },
  { col: 82, name: 'delete_marker', type: "TEXT DEFAULT ''" },
  { col: 83, name: 'lead_start_date', type: "TEXT DEFAULT ''" },
  { col: 84, name: 'gst_number', type: "TEXT DEFAULT ''" }
];

let sql = `-- Drop and recreate NEW_FMS table with exact Google Sheets header sequence
DROP TABLE IF EXISTS NEW_FMS;

CREATE TABLE IF NOT EXISTS NEW_FMS (
${columns.map(c => `    ${c.name} ${c.type}`).join(',\n')},
    designation TEXT DEFAULT '',
    owner_id TEXT DEFAULT '',
    is_deleted INTEGER DEFAULT 0,
    created_at TEXT DEFAULT (datetime('now', 'localtime')),
    updated_at TEXT DEFAULT (datetime('now', 'localtime'))
);

`;

const colNames = columns.map(c => c.name).join(', ');

for (let i = 0; i < dataRows.length; i++) {
  const row = dataRows[i];
  const vals = columns.map(c => {
    let val = (row[c.col] || '').trim();
    // Escape single quotes for SQL
    val = val.replace(/'/g, "''");
    return `'${val}'`;
  });

  sql += `INSERT INTO NEW_FMS (${colNames}) VALUES (${vals.join(', ')});\n`;
}

const outSqlPath = path.join(__dirname, '..', 'd1', 'push_new_fms.sql');
fs.writeFileSync(outSqlPath, sql, 'utf8');
console.log('Successfully written push_new_fms.sql with', dataRows.length, 'rows! Size:', Math.round(sql.length / 1024), 'KB');
