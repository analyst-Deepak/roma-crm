// Node script to convert ISO / other dates in Reschedule and NEW_FMS to DD/MM/YYYY (IST)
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
    // Convert to IST
    const istString = d.toLocaleDateString('en-GB', { timeZone: 'Asia/Kolkata' }); // "22/06/2026"
    return istString;
  }

  return val;
}

async function run() {
  console.log('Fetching all Reschedule rows from remote D1...');
  const fetchRes = execSync('npx wrangler d1 execute crm --remote --json --command="SELECT id, timestamp, reschedule_date FROM Reschedule"', { encoding: 'utf-8' });
  const parsed = JSON.parse(fetchRes);
  const rows = parsed[0]?.results || [];
  console.log(`Found ${rows.length} rows in Reschedule table.`);

  const updateStatements = [];
  for (const row of rows) {
    const newTimestamp = toDMY(row.timestamp);
    const newRescheduleDate = toDMY(row.reschedule_date);

    if (newTimestamp !== row.timestamp || newRescheduleDate !== row.reschedule_date) {
      updateStatements.push(`UPDATE Reschedule SET timestamp = '${newTimestamp}', reschedule_date = '${newRescheduleDate}' WHERE id = '${row.id}';`);
    }
  }

  console.log(`Generated ${updateStatements.length} updates for Reschedule table.`);

  if (updateStatements.length > 0) {
    fs.writeFileSync('scratch/update_reschedule_dates.sql', updateStatements.join('\n'));
    console.log('Executing SQL batch on remote D1...');
    execSync('npx wrangler d1 execute crm --remote --file=scratch/update_reschedule_dates.sql', { stdio: 'inherit' });
    console.log('Successfully updated Reschedule table dates to DD/MM/YYYY!');
  }
}

run().catch(console.error);
