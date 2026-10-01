import dotenv from 'dotenv';
import fs from 'fs';
import path from 'path';
dotenv.config();

/**
 * Migration Script: Imports ALL tables from Google Sheets into Cloudflare D1 Database
 * Using EXACT Google Sheet Tab Names
 */
async function migrateAll() {
  console.log('🚀 Starting Full Migration matching Google Sheet Names to D1...');

  const scriptUrl = process.env.GOOGLE_SCRIPT_URL?.trim();
  if (!scriptUrl) {
    console.error('❌ GOOGLE_SCRIPT_URL missing in .env');
    return;
  }

  const sqlStatements: string[] = [];

  const esc = (val: any) => {
    if (val === null || val === undefined) return "''";
    return `'${String(val).replace(/'/g, "''").trim()}'`;
  };

  // 1. Migrate Login Sheet
  console.log('\n1. Fetching Login Sheet...');
  try {
    const res = await fetch(`${scriptUrl}?sheet=Login`);
    const json: any = await res.json();
    if (json.success && json.data) {
      const rows = json.data.slice(1);
      for (const r of rows) {
        const id = r[0] || '';
        const password = r[1] || '123456';
        const name = r[2] || '';
        const role = (r[3] || 'SALES').toUpperCase();
        const email = (r[4] || '').toLowerCase();
        const managerId = r[5] || '';
        const crm = r[6] || '';
        const profileUrl = r[7] || '';

        if (id || email || name) {
          sqlStatements.push(`
            INSERT OR REPLACE INTO Login (id, password, name, role, email, manager_id, crm, profile_url)
            VALUES (${esc(id || `USER-${Date.now()}`)}, ${esc(password)}, ${esc(name)}, ${esc(role)}, ${esc(email)}, ${esc(managerId)}, ${esc(crm)}, ${esc(profileUrl)});
          `);
        }
      }
      console.log(`✅ Login: ${rows.length} rows`);
    }
  } catch (e: any) {
    console.error('Login fetch failed:', e.message);
  }

  // 2. Migrate NEW_FMS Sheet
  console.log('\n2. Fetching NEW_FMS Sheet...');
  try {
    const res = await fetch(`${scriptUrl}?sheet=NEW_FMS`);
    const json: any = await res.json();
    if (json.success && json.data) {
      const rows = json.data.slice(5);
      let count = 0;
      for (const r of rows) {
        const id = r[0] || '';
        const partyName = r[1] || '';
        const personName = r[2] || '';
        const mobile = r[3] || '';
        const email = r[4] || '';
        const address = r[5] || '';
        const state = r[6] || '';
        const district = r[7] || '';
        const source = r[8] || '';
        const salesPerson = r[10] || '';
        const mcbKitUrl = r[11] || '';
        const lastRemarks = r[12] || '';
        const followupDate = r[13] || '';
        const stage = r[14] || 'COLD';
        const designation = r[85] || '';

        if (id && partyName) {
          sqlStatements.push(`
            INSERT OR REPLACE INTO NEW_FMS (
              id, party_name, person_name, mobile_no, gmail_id, address, state, district,
              source, sales_person_name, owner_id, stage, designation, followup_date,
              mcb_kit_url, last_remarks
            ) VALUES (
              ${esc(id)}, ${esc(partyName)}, ${esc(personName)}, ${esc(mobile)}, ${esc(email)},
              ${esc(address)}, ${esc(state)}, ${esc(district)}, ${esc(source)}, ${esc(salesPerson)},
              ${esc(salesPerson || 'SYSTEM')}, ${esc(stage)}, ${esc(designation)}, ${esc(followupDate)},
              ${esc(mcbKitUrl)}, ${esc(lastRemarks)}
            );
          `);
          count++;
        }
      }
      console.log(`✅ NEW_FMS: ${count} rows`);
    }
  } catch (e: any) {
    console.error('NEW_FMS fetch failed:', e.message);
  }

  // 3. Migrate Master Sheet
  console.log('\n3. Fetching Master Sheet...');
  try {
    const res = await fetch(`${scriptUrl}?sheet=Master`);
    const json: any = await res.json();
    if (json.success && json.data && json.data.length > 1) {
      const rows = json.data.slice(1);
      let count = 0;
      for (const r of rows) {
        const source = r[0] || '';
        const notice = r[1] || '';
        const productDetails = r[2] || '';
        const paymentTerms = r[3] || '';
        const partyType = r[4] || '';
        const unit = r[5] || '';
        const deliveryIn = r[6] || '';
        const unloading = r[7] || '';
        const transport = r[8] || '';
        const orderStatus = r[9] || '';

        if (source || notice || productDetails || paymentTerms || partyType || unit || deliveryIn || unloading || transport || orderStatus) {
          sqlStatements.push(`
            INSERT INTO Master (source, notice, product_details, payment_terms, party_type_classification, unit, delivery_in, unloading, transport, order_status)
            VALUES (${esc(source)}, ${esc(notice)}, ${esc(productDetails)}, ${esc(paymentTerms)}, ${esc(partyType)}, ${esc(unit)}, ${esc(deliveryIn)}, ${esc(unloading)}, ${esc(transport)}, ${esc(orderStatus)});
          `);
          count++;
        }
      }
      console.log(`✅ Master: ${count} rows`);
    }
  } catch (e: any) {
    console.error('Master data fetch failed:', e.message);
  }

  // 4. Migrate Reschedule Sheet
  console.log('\n4. Fetching Reschedule Sheet...');
  try {
    const res = await fetch(`${scriptUrl}?sheet=Reschedule`);
    const json: any = await res.json();
    if (json.success && json.data && json.data.length > 1) {
      const rows = json.data.slice(1);
      let count = 0;
      for (const r of rows) {
        const timestamp = r[0] || '';
        const leadId = r[1] || '';
        const partyName = r[2] || '';
        const rescheduleDate = r[3] || '';
        const remark = r[4] || '';
        const stage = r[5] || 'MEETING';
        const salesPerson = r[6] || '';
        const id = leadId ? `${leadId}-${count}` : `RS-${Date.now()}-${count}`;

        if (leadId || partyName) {
          sqlStatements.push(`
            INSERT OR REPLACE INTO Reschedule (id, timestamp, lead_id, party_name, reschedule_date, remark, stage, sales_person)
            VALUES (${esc(id)}, ${esc(timestamp)}, ${esc(leadId)}, ${esc(partyName)}, ${esc(rescheduleDate)}, ${esc(remark)}, ${esc(stage)}, ${esc(salesPerson)});
          `);
          count++;
        }
      }
      console.log(`✅ Reschedule: ${count} rows`);
    }
  } catch (e: any) {
    console.log('Reschedule sheet fetch failed:', e.message);
  }

  // 5. Migrate Deleted Sheet
  console.log('\n5. Fetching Deleted Sheet...');
  try {
    const res = await fetch(`${scriptUrl}?sheet=Deleted`);
    const json: any = await res.json();
    if (json.success && json.data && json.data.length > 1) {
      const rows = json.data.slice(1);
      let count = 0;
      for (const r of rows) {
        const id = r[0] || '';
        const deleteMarker = r[1] || '';
        const entryById = r[2] || '';
        const deletedBy = r[3] || '';
        const deletedAt = r[4] || '';
        const partyName = r[5] || '';
        const personName = r[6] || '';
        const mobile = r[7] || '';
        const owner = r[8] || '';
        const status = r[9] || '';
        const source = r[10] || '';
        const sheet = r[11] || 'NEW_FMS';

        if (id || partyName) {
          sqlStatements.push(`
            INSERT OR REPLACE INTO Deleted (
              id, delete_marker, entry_by_id, deleted_by, deleted_at,
              party_name, person_name, mobile_no, owner, status, source, sheet
            ) VALUES (
              ${esc(id)}, ${esc(deleteMarker)}, ${esc(entryById)}, ${esc(deletedBy)}, ${esc(deletedAt)},
              ${esc(partyName)}, ${esc(personName)}, ${esc(mobile)}, ${esc(owner)}, ${esc(status)}, ${esc(source)}, ${esc(sheet)}
            );
          `);
          count++;
        }
      }
      console.log(`✅ Deleted: ${count} rows`);
    }
  } catch (e: any) {
    console.log('Deleted sheet fetch failed:', e.message);
  }

  // 6. Migrate To Do Sheet
  console.log('\n6. Fetching To Do Sheet...');
  try {
    const res = await fetch(`${scriptUrl}?sheet=To%20Do`);
    const json: any = await res.json();
    if (json.success && json.data && json.data.length > 1) {
      const rows = json.data.slice(1);
      let count = 0;
      for (const r of rows) {
        const id = r[0] || `TD-${Date.now()}-${count}`;
        const date = r[1] || '';
        const salesPersonId = r[2] || '';
        const salesPersonName = r[3] || '';
        const taskPlan = r[4] || '';
        const status = r[5] || 'Pending';
        const remarks = r[6] || '';

        if (taskPlan) {
          sqlStatements.push(`
            INSERT OR REPLACE INTO To_Do (id, date, sales_person_id, sales_person_name, task_plan, status, remarks)
            VALUES (${esc(id)}, ${esc(date)}, ${esc(salesPersonId)}, ${esc(salesPersonName)}, ${esc(taskPlan)}, ${esc(status)}, ${esc(remarks)});
          `);
          count++;
        }
      }
      console.log(`✅ To_Do: ${count} rows`);
    }
  } catch (e: any) {
    console.log('To Do sheet fetch failed:', e.message);
  }

  // 7. Migrate Product Negotiation Sheet
  console.log('\n7. Fetching Prodcut Negotiation Sheet...');
  try {
    const res = await fetch(`${scriptUrl}?sheet=Prodcut%20Negotiation`);
    const json: any = await res.json();
    if (json.success && json.data && json.data.length > 1) {
      const rows = json.data.slice(1);
      let count = 0;
      for (const r of rows) {
        const leadId = r[0] || '';
        const timestamp = r[1] || '';
        const partyName = r[2] || '';
        const prodName = r[3] || '';
        const density = r[4] || '';
        const gcv = r[5] || '';
        const flashPoint = r[6] || '';
        const moisture = r[7] || '';
        const carbon = r[8] || '';
        const sulphur = r[9] || '';
        const remarks = r[10] || '';
        const sediment = r[11] || '';
        const kitUrl = r[12] || '';
        const techStatus = r[13] || '';
        const id = `PN-${count}-${Date.now()}`;

        if (leadId || partyName) {
          sqlStatements.push(`
            INSERT OR REPLACE INTO Product_Negotiation (
              id, timestamp, lead_id, party_name, product_name, density, gcv, flash_point,
              moisture, carbon_content, sulphur, remarks, sediment, kit_attachment_url, tech_status
            ) VALUES (
              ${esc(id)}, ${esc(timestamp)}, ${esc(leadId)}, ${esc(partyName)}, ${esc(prodName)}, ${esc(density)},
              ${esc(gcv)}, ${esc(flashPoint)}, ${esc(moisture)}, ${esc(carbon)}, ${esc(sulphur)},
              ${esc(remarks)}, ${esc(sediment)}, ${esc(kitUrl)}, ${esc(techStatus)}
            );
          `);
          count++;
        }
      }
      console.log(`✅ Product_Negotiation: ${count} rows`);
    }
  } catch (e: any) {
    console.log('Product Negotiation fetch failed:', e.message);
  }

  // Save full seed SQL
  const outPath = path.resolve('d1/seed.sql');
  fs.writeFileSync(outPath, sqlStatements.join('\n'), 'utf-8');
  console.log(`\n🎉 Generated ${sqlStatements.length} queries matching exact Google Sheet names!`);
}

migrateAll();
