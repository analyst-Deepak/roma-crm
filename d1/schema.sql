-- ==========================================================
-- CLOUDFLARE D1 DATABASE SCHEMA (EXACT GOOGLE SHEETS NAMES)
-- ==========================================================

-- 1. Login Sheet (Users & Authentication)
CREATE TABLE IF NOT EXISTS Login (
    id TEXT PRIMARY KEY,                  -- ID
    password TEXT NOT NULL,               -- PASSWORD
    name TEXT NOT NULL,                   -- USER NAME
    role TEXT NOT NULL DEFAULT 'SALES',   -- ROLE (ADMIN, CRM, MANAGER, SALES)
    email TEXT UNIQUE NOT NULL,           -- GMAIL
    mobile TEXT DEFAULT '',               -- MOBILE NO.
    manager_id TEXT DEFAULT '',           -- MAINAGER
    crm TEXT DEFAULT '',                  -- CRM
    profile_url TEXT DEFAULT '',          -- PROFILE URL
    last_login TEXT DEFAULT '',           -- LAST LOGIN DATE AND TIME
    created_at TEXT DEFAULT (datetime('now', 'localtime')),
    updated_at TEXT DEFAULT (datetime('now', 'localtime'))
);

-- 2. NEW_FMS Sheet (Main Leads & All 8 Stages - Exact Sequence)
CREATE TABLE IF NOT EXISTS NEW_FMS (
    timestamp TEXT DEFAULT '',
    id TEXT PRIMARY KEY,
    party_name TEXT NOT NULL DEFAULT '',
    address TEXT DEFAULT '',
    person_name TEXT DEFAULT '',
    mobile_no TEXT DEFAULT '',
    mcb_kit_url TEXT DEFAULT '',
    last_remarks TEXT DEFAULT '',
    district TEXT DEFAULT '',
    state TEXT DEFAULT '',
    sales_person_name TEXT DEFAULT '',
    source TEXT DEFAULT '',
    gmail_id TEXT DEFAULT '',
    followup_date TEXT DEFAULT '',
    stage TEXT NOT NULL DEFAULT 'COLD',
    lead_planned_date TEXT DEFAULT '',
    lead_actual_date TEXT DEFAULT '',
    lead_status TEXT DEFAULT '',
    product_details TEXT DEFAULT '',
    mcb_requirement_url TEXT DEFAULT '',
    pain_points TEXT DEFAULT '',
    kit_url TEXT DEFAULT '',
    meeting_followup_date TEXT DEFAULT '',
    meeting_planned_date TEXT DEFAULT '',
    meeting_actual_date TEXT DEFAULT '',
    meeting_status TEXT DEFAULT '',
    reschedule_date TEXT DEFAULT '',
    discussion_points TEXT DEFAULT '',
    meeting_person_name TEXT DEFAULT '',
    meeting_contact_number TEXT DEFAULT '',
    bullet_point_remarks TEXT DEFAULT '',
    picture_of_meeting_url TEXT DEFAULT '',
    tech_planned_date TEXT DEFAULT '',
    tech_actual_date TEXT DEFAULT '',
    tech_status TEXT DEFAULT '',
    tech_product TEXT DEFAULT '',
    tech_density TEXT DEFAULT '',
    tech_gcv TEXT DEFAULT '',
    tech_flash_point TEXT DEFAULT '',
    tech_moisture TEXT DEFAULT '',
    tech_carbon_content TEXT DEFAULT '',
    tech_sulphur TEXT DEFAULT '',
    tech_remarks TEXT DEFAULT '',
    tech_sediment TEXT DEFAULT '',
    tech_kit_attachment_url TEXT DEFAULT '',
    tech_time_delay TEXT DEFAULT '',
    negotiation_planned_date TEXT DEFAULT '',
    negotiation_actual_date TEXT DEFAULT '',
    negotiation_status TEXT DEFAULT '',
    quotation_url TEXT DEFAULT '',
    unit TEXT DEFAULT '',
    final_price TEXT DEFAULT '',
    quantity TEXT DEFAULT '',
    payment_terms TEXT DEFAULT '',
    delivery_schedule TEXT DEFAULT '',
    party_type TEXT DEFAULT '',
    negotiation_remark TEXT DEFAULT '',
    negotiation_kit_url TEXT DEFAULT '',
    negotiation_time_delay TEXT DEFAULT '',
    order_planned_date TEXT DEFAULT '',
    order_actual_date TEXT DEFAULT '',
    order_copy_url TEXT DEFAULT '',
    delivery_in TEXT DEFAULT '',
    unloading TEXT DEFAULT '',
    motor_pump_requirement TEXT DEFAULT '',
    transport TEXT DEFAULT '',
    order_remark TEXT DEFAULT '',
    order_attachment_url TEXT DEFAULT '',
    order_status TEXT DEFAULT '',
    order_time_delay TEXT DEFAULT '',
    closed_at TEXT DEFAULT '',
    close_reason TEXT DEFAULT '',
    close_remark TEXT DEFAULT '',
    sample_planned_date TEXT DEFAULT '',
    sample_actual_date TEXT DEFAULT '',
    sample_status TEXT DEFAULT '',
    sample_product_name TEXT DEFAULT '',
    sample_qty TEXT DEFAULT '',
    sample_dispatch_date TEXT DEFAULT '',
    sample_remark TEXT DEFAULT '',
    sample_attachment TEXT DEFAULT '',
    entry_by_id TEXT DEFAULT '',
    delete_marker TEXT DEFAULT '',
    lead_start_date TEXT DEFAULT '',
    gst_number TEXT DEFAULT '',
    designation TEXT DEFAULT '',
    owner_id TEXT DEFAULT '',
    is_deleted INTEGER DEFAULT 0,
    created_at TEXT DEFAULT (datetime('now', 'localtime')),
    updated_at TEXT DEFAULT (datetime('now', 'localtime'))
);

-- 3. Master Sheet (All Columns A to J)
CREATE TABLE IF NOT EXISTS Master (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    source TEXT DEFAULT '',                      -- Source (Col A)
    notice TEXT DEFAULT '',                      -- Notice (Col B)
    product_details TEXT DEFAULT '',             -- Product details. (Col C)
    payment_terms TEXT DEFAULT '',               -- Payment Terms (Col D)
    party_type_classification TEXT DEFAULT '',   -- Party Type classification: (Col E)
    unit TEXT DEFAULT '',                        -- Unit (Col F)
    delivery_in TEXT DEFAULT '',                 -- Delivery In (Col G)
    unloading TEXT DEFAULT '',                   -- Unloading (Col H)
    transport TEXT DEFAULT '',                   -- Transport: (Col I)
    order_status TEXT DEFAULT '',                -- Order Status (Col J)
    created_at TEXT DEFAULT (datetime('now', 'localtime'))
);

-- 4. Reschedule Sheet (Reschedule History)
CREATE TABLE IF NOT EXISTS Reschedule (
    id TEXT PRIMARY KEY,
    timestamp TEXT DEFAULT '',            -- Timestamp (Col A)
    lead_id TEXT NOT NULL,                -- Id (Col B)
    party_name TEXT DEFAULT '',           -- Party Name (Col C)
    reschedule_date TEXT DEFAULT '',      -- Reschedule Date (Col D)
    remark TEXT DEFAULT '',               -- Remark (Col E)
    stage TEXT DEFAULT '',                -- Stage (Col F)
    sales_person TEXT DEFAULT '',         -- Sales Person (Col G)
    created_at TEXT DEFAULT (datetime('now', 'localtime'))
);

-- 5. Deleted Sheet (Deleted Leads Log)
CREATE TABLE IF NOT EXISTS Deleted (
    id TEXT PRIMARY KEY,                  -- Id (Col A)
    delete_marker TEXT DEFAULT '',        -- DELETE (Col B)
    entry_by_id TEXT DEFAULT '',          -- Entry By Id (Col C)
    deleted_by TEXT DEFAULT '',           -- Deleted By (Col D)
    deleted_at TEXT DEFAULT '',           -- Deleted At (Col E)
    party_name TEXT DEFAULT '',           -- Party Name (Col F)
    person_name TEXT DEFAULT '',          -- Person Name (Col G)
    mobile_no TEXT DEFAULT '',            -- Mobile No (Col H)
    owner TEXT DEFAULT '',                -- Owner (Col I)
    status TEXT DEFAULT '',               -- Status (Col J)
    source TEXT DEFAULT '',               -- Source (Col K)
    sheet TEXT DEFAULT 'NEW_FMS'          -- Sheet (Col L)
);

-- 6. To Do Sheet (Tasks)
CREATE TABLE IF NOT EXISTS To_Do (
    id TEXT PRIMARY KEY,                  -- ID
    date TEXT DEFAULT '',                 -- Date
    sales_person_id TEXT DEFAULT '',      -- Sales Person ID
    sales_person_name TEXT DEFAULT '',    -- Sales Person Name
    task_plan TEXT NOT NULL,              -- Task Plan
    status TEXT DEFAULT 'Pending',        -- Status
    remarks TEXT DEFAULT '',              -- Evening Remarks
    created_at TEXT DEFAULT (datetime('now', 'localtime')),
    updated_at TEXT DEFAULT (datetime('now', 'localtime'))
);

-- 7. Product Negotiation Sheet
CREATE TABLE IF NOT EXISTS Product_Negotiation (
    id TEXT PRIMARY KEY,
    timestamp TEXT DEFAULT '',            -- Timestamp
    lead_id TEXT NOT NULL,                -- Id
    party_name TEXT DEFAULT '',           -- Party Name
    product_name TEXT DEFAULT '',         -- Product Name
    density TEXT DEFAULT '',              -- Density
    gcv TEXT DEFAULT '',                  -- GCV
    flash_point TEXT DEFAULT '',          -- Flash Point
    moisture TEXT DEFAULT '',             -- Moisture
    carbon_content TEXT DEFAULT '',       -- Carbon Content
    sulphur TEXT DEFAULT '',              -- Sulphur
    remarks TEXT DEFAULT '',              -- Remarks in Detail.
    sediment TEXT DEFAULT '',             -- Sediment.
    kit_attachment_url TEXT DEFAULT '',   -- Kit Attachment Url
    tech_status TEXT DEFAULT '',          -- Technical Status
    created_at TEXT DEFAULT (datetime('now', 'localtime'))
);

-- 8. Followups Sheet
CREATE TABLE IF NOT EXISTS Followups (
    id TEXT PRIMARY KEY,
    lead_id TEXT NOT NULL,
    user_id TEXT DEFAULT '',
    followup_date TEXT DEFAULT '',
    remarks TEXT DEFAULT '',
    next_date TEXT DEFAULT '',
    created_at TEXT DEFAULT (datetime('now', 'localtime'))
);

-- 9. Meeting Checklist Sheet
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
    created_at TEXT DEFAULT (datetime('now', 'localtime')),
    updated_at TEXT DEFAULT (datetime('now', 'localtime'))
);

-- Backward-Compatibility Views
CREATE VIEW IF NOT EXISTS users AS SELECT id, name, email, password, role, manager_id, profile_url, last_login, created_at, updated_at FROM Login;
CREATE VIEW IF NOT EXISTS leads AS SELECT id, party_name as company_name, person_name as contact_person, mobile_no as mobile, gmail_id as email, address, state, district, source, sales_person_name, owner_id, stage as status, designation, is_deleted, mcb_kit_url, last_remarks, followup_date, lead_planned_date, lead_actual_date, lead_status, product_details, mcb_requirement, pain_points, kit_details, meeting_followup_date, meeting_planned_date, meeting_actual_date, meeting_status, reschedule_date, discussion_points, meeting_person_name, meeting_number, bullet_point_remarks, meeting_url, tech_planned_date, tech_actual_date, tech_status, tech_kit_url, sample_planned_date, sample_actual_date, sample_status, sample_product_name, sample_qty, sample_dispatch_date, sample_remark, sample_attachment, negotiation_planned_date, negotiation_actual_date, negotiation_status, quotation_url, unit, final_price, quantity, payment_terms, delivery_schedule, party_type, negotiation_remark, negotiation_kit_url, order_planned_date, order_actual_date, order_copy_url, delivery_in, unloading, motor_pump_requirement, transport, order_remark, order_attachment_url, order_status, closed_at, close_reason, close_remark, created_at, updated_at FROM NEW_FMS;
CREATE VIEW IF NOT EXISTS reschedules AS SELECT * FROM Reschedule;
CREATE VIEW IF NOT EXISTS deleted_leads AS SELECT * FROM Deleted;
CREATE VIEW IF NOT EXISTS todos AS SELECT * FROM To_Do;
CREATE VIEW IF NOT EXISTS product_negotiations AS SELECT * FROM Product_Negotiation;
CREATE VIEW IF NOT EXISTS followups AS SELECT * FROM Followups;
CREATE VIEW IF NOT EXISTS meeting_checklists AS SELECT * FROM Meeting_Checklist;
CREATE VIEW IF NOT EXISTS master_records AS SELECT id, 'SOURCE' as category, source as label, source as value, '{}' as extra_json, id as sort_order, created_at FROM Master WHERE source != '' UNION ALL SELECT id, 'NOTICE' as category, 'General Notice' as label, notice as value, '{}' as extra_json, id as sort_order, created_at FROM Master WHERE notice != '';

-- 10. Quick Access Sheet (Tools & External Forms)
CREATE TABLE IF NOT EXISTS Quick_Access (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    title TEXT NOT NULL,
    url TEXT NOT NULL,
    category TEXT DEFAULT 'OTHER',
    sort_order INTEGER DEFAULT 0,
    created_at TEXT DEFAULT (datetime('now', 'localtime')),
    updated_at TEXT DEFAULT (datetime('now', 'localtime'))
);
CREATE VIEW IF NOT EXISTS quick_access_tools AS SELECT * FROM Quick_Access;

-- 11. System Configuration / WhatsApp Settings
CREATE TABLE IF NOT EXISTS System_Settings (
    key TEXT PRIMARY KEY,
    value TEXT NOT NULL,
    updated_at TEXT DEFAULT (datetime('now', 'localtime'))
);

-- 12. WhatsApp Logs Sheet / Table
CREATE TABLE IF NOT EXISTS WhatsApp_Logs (
    id TEXT PRIMARY KEY,
    mobile TEXT DEFAULT '',
    timestamp TEXT DEFAULT '',
    lead_id TEXT DEFAULT '',
    party_name TEXT DEFAULT '',
    reschedule_date TEXT DEFAULT '',
    remark TEXT DEFAULT '',
    stage TEXT DEFAULT '',
    sales_person TEXT DEFAULT '',
    approved_link TEXT DEFAULT '',
    send_file TEXT DEFAULT '',
    schedule TEXT DEFAULT 'Immediate',
    status TEXT DEFAULT 'SENT',
    response_payload TEXT DEFAULT '',
    created_at TEXT DEFAULT (datetime('now', 'localtime'))
);
-- Performance Indexes for Ultra-Fast Lookups and Zero Redundant DB Scans
CREATE INDEX IF NOT EXISTS idx_new_fms_deleted ON NEW_FMS(is_deleted);
CREATE INDEX IF NOT EXISTS idx_new_fms_stage ON NEW_FMS(stage);
CREATE INDEX IF NOT EXISTS idx_new_fms_sales_person ON NEW_FMS(sales_person_name);
CREATE INDEX IF NOT EXISTS idx_new_fms_owner ON NEW_FMS(owner_id);
CREATE INDEX IF NOT EXISTS idx_followups_lead_id ON Followups(lead_id);
CREATE INDEX IF NOT EXISTS idx_reschedule_lead_id ON Reschedule(lead_id);
CREATE INDEX IF NOT EXISTS idx_login_email ON Login(email);

-- Default Admin User
INSERT OR IGNORE INTO Login (id, password, name, role, email)
VALUES ('Admin', 'Admin123', 'Admin', 'ADMIN', 'admin@crm.local');

-- Default Product Master (Roma Foods)
INSERT INTO Master (product_details)
SELECT 'Tuttifutti' WHERE NOT EXISTS (SELECT 1 FROM Master WHERE product_details = 'Tuttifutti');
INSERT INTO Master (product_details)
SELECT 'Butterscotch' WHERE NOT EXISTS (SELECT 1 FROM Master WHERE product_details = 'Butterscotch');
INSERT INTO Master (product_details)
SELECT 'Compound Slab - Dark / Milk / White' WHERE NOT EXISTS (SELECT 1 FROM Master WHERE product_details = 'Compound Slab - Dark / Milk / White');
INSERT INTO Master (product_details)
SELECT 'Compound Slab - Flavoured' WHERE NOT EXISTS (SELECT 1 FROM Master WHERE product_details = 'Compound Slab - Flavoured');
INSERT INTO Master (product_details)
SELECT 'Choco Chips - Dark' WHERE NOT EXISTS (SELECT 1 FROM Master WHERE product_details = 'Choco Chips - Dark');
INSERT INTO Master (product_details)
SELECT 'Choco Chips - Milk' WHERE NOT EXISTS (SELECT 1 FROM Master WHERE product_details = 'Choco Chips - Milk');
INSERT INTO Master (product_details)
SELECT 'Choco Chips - White' WHERE NOT EXISTS (SELECT 1 FROM Master WHERE product_details = 'Choco Chips - White');
INSERT INTO Master (product_details)
SELECT 'Coins / Buttons - Dark' WHERE NOT EXISTS (SELECT 1 FROM Master WHERE product_details = 'Coins / Buttons - Dark');
INSERT INTO Master (product_details)
SELECT 'Coins / Buttons - Milk' WHERE NOT EXISTS (SELECT 1 FROM Master WHERE product_details = 'Coins / Buttons - Milk');
INSERT INTO Master (product_details)
SELECT 'Coins / Buttons - White' WHERE NOT EXISTS (SELECT 1 FROM Master WHERE product_details = 'Coins / Buttons - White');
INSERT INTO Master (product_details)
SELECT 'Choco Paste - Dark' WHERE NOT EXISTS (SELECT 1 FROM Master WHERE product_details = 'Choco Paste - Dark');
INSERT INTO Master (product_details)
SELECT 'Choco Paste - Milk' WHERE NOT EXISTS (SELECT 1 FROM Master WHERE product_details = 'Choco Paste - Milk');
INSERT INTO Master (product_details)
SELECT 'Choco Paste - White' WHERE NOT EXISTS (SELECT 1 FROM Master WHERE product_details = 'Choco Paste - White');
INSERT INTO Master (product_details)
SELECT 'Choco Paste - Flavoured' WHERE NOT EXISTS (SELECT 1 FROM Master WHERE product_details = 'Choco Paste - Flavoured');
INSERT INTO Master (product_details)
SELECT 'Choco Dip - Dark' WHERE NOT EXISTS (SELECT 1 FROM Master WHERE product_details = 'Choco Dip - Dark');
INSERT INTO Master (product_details)
SELECT 'Choco Dip - Milk' WHERE NOT EXISTS (SELECT 1 FROM Master WHERE product_details = 'Choco Dip - Milk');
INSERT INTO Master (product_details)
SELECT 'Choco Dip - White' WHERE NOT EXISTS (SELECT 1 FROM Master WHERE product_details = 'Choco Dip - White');

