// Node script to convert any ISO dates in NEW_FMS to DD/MM/YYYY
import { execSync } from 'child_process';
import fs from 'fs';

function toDMY(val) {
  if (!val || typeof val !== 'string') return val;
  val = val.trim();
  if (!val) return val;

  // If already DD/MM/YYYY
  if (/^\d{2}\/\d{2}\/\d{4}$/.test(val)) {
    return val;
  }
  if (/^\d{1,2}\/\d{1,2}\/\d{4}$/.test(val)) {
    const parts = val.split('/');
    return `${parts[0].padStart(2, '0')}/${parts[1].padStart(2, '0')}/${parts[2]}`;
  }

  // If ISO string or YYYY-MM-DD
  const d = new Date(val);
  if (!isNaN(d.getTime())) {
    return d.toLocaleDateString('en-GB', { timeZone: 'Asia/Kolkata' });
  }

  return val;
}

async function run() {
  console.log('Fetching NEW_FMS date columns...');
  const res = execSync('npx wrangler d1 execute crm --remote --json --command="SELECT id, timestamp, followup_date, lead_start_date, lead_planned_date, lead_actual_date, meeting_planned_date, meeting_actual_date, meeting_followup_date, reschedule_date FROM NEW_FMS"', { encoding: 'utf-8' });
  const parsed = JSON.parse(res);
  const rows = parsed[0]?.results || [];
  console.log(`Found ${rows.length} rows in NEW_FMS table.`);

  const dateCols = [
    'timestamp', 'followup_date', 'lead_start_date', 'lead_planned_date', 
    'lead_actual_date', 'meeting_planned_date', 'meeting_actual_date', 
    'meeting_followup_date', 'reschedule_date'
  ];

  const updateStatements = [];

  for (const row of rows) {
    const sets = [];
    for (const col of dateCols) {
      const orig = row[col];
      if (orig && typeof orig === 'string' && (orig.includes('T') || orig.includes('-') && orig.length === 10 && orig[4] === '-')) {
        const formatted = toDMY(orig);
        if (formatted !== orig) {
          sets.push(`${col} = '${formatted}'`);
        }
      }
    }
    if (sets.length > 0) {
      updateStatements.push(`UPDATE NEW_FMS SET ${sets.join(', ')} WHERE id = '${row.id}';`);
    }
  }

  console.log(`Generated ${updateStatements.length} updates for NEW_FMS table.`);

  if (updateStatements.length > 0) {
    fs.writeFileSync('scratch/update_new_fms_dates.sql', updateStatements.join('\n'));
    console.log('Executing SQL batch on remote D1...');
    execSync('npx wrangler d1 execute crm --remote --file=scratch/update_new_fms_dates.sql', { stdio: 'inherit' });
    console.log('Successfully updated NEW_FMS table dates to DD/MM/YYYY!');
  }
}

run().catch(console.error);
