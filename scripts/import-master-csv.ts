import fs from 'fs';
import path from 'path';

function csvToSql() {
  const csvPath = path.resolve('Master.csv');
  if (!fs.existsSync(csvPath)) {
    console.error('Master.csv not found');
    return;
  }

  const content = fs.readFileSync(csvPath, 'utf-8');
  const lines = content.split(/\r?\n/).filter(line => line.trim() !== '');

  // Helper to parse CSV line with quoted strings
  const parseCsvLine = (line: string) => {
    const result: string[] = [];
    let current = '';
    let inQuotes = false;
    for (let i = 0; i < line.length; i++) {
      const char = line[i];
      if (char === '"') {
        inQuotes = !inQuotes;
      } else if (char === ',' && !inQuotes) {
        result.push(current.trim());
        current = '';
      } else {
        current += char;
      }
    }
    result.push(current.trim());
    return result;
  };

  const esc = (val: string) => {
    if (!val) return "''";
    return `'${val.replace(/'/g, "''").trim()}'`;
  };

  const sqlStatements: string[] = [
    'DELETE FROM Master;', // Clear old rows to insert exact CSV
  ];

  const dataRows = lines.slice(1);
  for (const row of dataRows) {
    const cols = parseCsvLine(row);
    const source = cols[0] || '';
    const notice = cols[1] || '';
    const productDetails = cols[2] || '';
    const paymentTerms = cols[3] || '';
    const partyType = cols[4] || '';
    const unit = cols[5] || '';
    const deliveryIn = cols[6] || '';
    const unloading = cols[7] || '';
    const transport = cols[8] || '';
    const orderStatus = cols[9] || '';

    sqlStatements.push(`
      INSERT INTO Master (source, notice, product_details, payment_terms, party_type_classification, unit, delivery_in, unloading, transport, order_status)
      VALUES (${esc(source)}, ${esc(notice)}, ${esc(productDetails)}, ${esc(paymentTerms)}, ${esc(partyType)}, ${esc(unit)}, ${esc(deliveryIn)}, ${esc(unloading)}, ${esc(transport)}, ${esc(orderStatus)});
    `);
  }

  const outSql = path.resolve('d1/push_master.sql');
  fs.writeFileSync(outSql, sqlStatements.join('\n'), 'utf-8');
  console.log(`Generated SQL for ${dataRows.length} rows from Master.csv at ${outSql}`);
}

csvToSql();
