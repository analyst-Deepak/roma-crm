/// <reference types="@cloudflare/workers-types" />
import { Hono } from 'hono';
import { cors } from 'hono/cors';
import { jwt, sign, verify } from 'hono/jwt';
import bcrypt from 'bcryptjs';

export type Bindings = {
  DB: D1Database;
  JWT_SECRET: string;
  CLOUDINARY_CLOUD_NAME?: string;
  CLOUDINARY_API_KEY?: string;
  CLOUDINARY_API_SECRET?: string;
  CLOUDINARY_UPLOAD_PRESET?: string;
  GOOGLE_SCRIPT_URL?: string;
  GOOGLE_DRIVE_FOLDER_ID?: string;
  ASSETS: Fetcher;
};

export type Env = Bindings;

export type Variables = {
  user: {
    id: string;
    email: string;
    role: string;
    name: string;
    employee_id?: string;
    profile_url?: string;
  };
};

const app = new Hono<{ Bindings: Bindings; Variables: Variables }>();

// Enable CORS
app.use('*', cors({
  origin: '*',
  allowMethods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowHeaders: ['Content-Type', 'Authorization'],
}));

// Helper: Normalize Stage Names
const normalizePipelineStage = (value: any) => {
  const stage = String(value ?? '').trim().toUpperCase().replace(/[\s-]+/g, '_');
  if (stage === 'TECH') return 'TECHNICAL_DISCUSSION';
  const allowedStages = new Set([
    'COLD',
    'LEAD',
    'MEETING',
    'SAMPLE',
    'TECHNICAL_DISCUSSION',
    'NEGOTIATION',
    'ORDER',
    'CLOSED',
  ]);
  return allowedStages.has(stage) ? stage : 'COLD';
};

const formatDMY = (d: Date = new Date()): string => {
  return d.toLocaleDateString('en-GB', { timeZone: 'Asia/Kolkata' });
};

const parseToDMY = (val: any): string => {
  if (!val) return '';
  if (typeof val !== 'string') {
    if (val instanceof Date) return formatDMY(val);
    val = String(val);
  }
  val = val.trim();
  if (!val) return '';

  // If already DD/MM/YYYY
  if (/^\d{2}\/\d{2}\/\d{4}$/.test(val)) {
    return val;
  }
  if (/^\d{1,2}\/\d{1,2}\/\d{4}$/.test(val)) {
    const parts = val.split('/');
    return `${parts[0].padStart(2, '0')}/${parts[1].padStart(2, '0')}/${parts[2]}`;
  }

  // If YYYY-MM-DD or ISO timestamp
  const d = new Date(val);
  if (!isNaN(d.getTime())) {
    return d.toLocaleDateString('en-GB', { timeZone: 'Asia/Kolkata' });
  }

  return val;
};

const addDaysToDMY = (days: number, base: Date = new Date()): string => {
  const d = new Date(base);
  d.setDate(d.getDate() + days);
  return formatDMY(d);
};

// --- Middleware: JWT Authentication ---
const authMiddleware = async (c: any, next: any) => {
  const authHeader = c.req.header('Authorization');
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return c.json({ error: 'Access token is missing' }, 401);
  }

  const token = authHeader.substring(7);
  try {
    const payload = await verify(token, c.env.JWT_SECRET || 'piramal-crm-super-secret-key-2026', 'HS256');
    c.set('user', payload);
    await next();
  } catch (err: any) {
    const isExpired = err.message?.includes('expired');
    return c.json({
      error: isExpired ? 'JWT Error: TokenExpiredError: jwt expired' : `JWT Verification Error: ${err.message}`,
      expired: isExpired,
    }, 401);
  }
};

// --- Middleware: Role Authorization ---
const authorizeRoles = (...roles: string[]) => {
  return async (c: any, next: any) => {
    const user = c.get('user');
    if (!user || !roles.includes(user.role)) {
      return c.json({ error: 'Access denied. Insufficient permissions.' }, 403);
    }
    await next();
  };
};

// Helper: Subordinate calculation for hierarchy
async function getSubordinates(db: D1Database, currentUserId: string, currentUserName: string) {
  const { results: allUsers } = await db.prepare("SELECT id, name, manager_id FROM Login").all();
  const subIds = new Set<string>();
  const subNames = new Set<string>();

  const queue: string[] = [];
  if (currentUserId) queue.push(currentUserId.toLowerCase());
  if (currentUserName && currentUserName.toLowerCase() !== currentUserId.toLowerCase()) {
    queue.push(currentUserName.toLowerCase());
  }

  const visited = new Set<string>();

  while (queue.length > 0) {
    const mgr = queue.shift()!;
    if (visited.has(mgr)) continue;
    visited.add(mgr);

    (allUsers as any[]).forEach((u) => {
      const uMgr = String(u.manager_id || '').toLowerCase().trim();
      if (uMgr === mgr) {
        const uId = String(u.id || '').toLowerCase().trim();
        const uName = String(u.name || '').toLowerCase().trim();
        if (uId && !subIds.has(uId)) {
          subIds.add(uId);
          queue.push(uId);
        }
        if (uName && !subNames.has(uName)) {
          subNames.add(uName);
          queue.push(uName);
        }
      }
    });
  }

  return { subIds, subNames };
}

// -------------------------------------------------------------
// 1. Health & Debug Routes
// -------------------------------------------------------------
app.get('/api/health', (c) => {
  return c.json({ status: 'ok', timestamp: new Date().toISOString(), platform: 'cloudflare-d1' });
});

// -------------------------------------------------------------
// 2. Auth Routes
// -------------------------------------------------------------
app.post('/api/auth/login', async (c) => {
  try {
    const { email, password } = await c.req.json();
    if (!email || !password) {
      return c.json({ error: 'Email and password are required' }, 400);
    }

    const searchIdentifier = email.toLowerCase().trim();
    const user: any = await c.env.DB.prepare(`
      SELECT * FROM Login 
      WHERE LOWER(email) = ? OR LOWER(id) = ?
    `).bind(searchIdentifier, searchIdentifier).first();

    if (!user) {
      return c.json({ error: 'User not found' }, 401);
    }

    const isMatch = user.password.startsWith('$2a$') || user.password.startsWith('$2b$')
      ? await bcrypt.compare(password, user.password)
      : user.password === password;

    if (!isMatch) {
      return c.json({ error: 'Invalid password' }, 401);
    }

    const payload = {
      id: user.id,
      email: user.email,
      role: (user.role || 'SALES').toUpperCase(),
      name: user.name,
      employee_id: user.id,
      senior_sales_id: user.crm || '',
      profile_url: user.profile_url || '',
      exp: Math.floor(Date.now() / 1000) + (8 * 60 * 60),
    };

    const token = await sign(payload, c.env.JWT_SECRET || 'piramal-crm-super-secret-key-2026', 'HS256');

    await c.env.DB.prepare("UPDATE Login SET last_login = datetime('now', 'localtime') WHERE id = ?")
      .bind(user.id).run();

    return c.json({ token, user: payload });
  } catch (err: any) {
    return c.json({ error: err.message }, 500);
  }
});

// Profile: Update Avatar
app.post('/api/users/profile', authMiddleware, async (c) => {
  try {
    const { profile_url } = await c.req.json();
    const user = c.get('user');

    await c.env.DB.prepare("UPDATE Login SET profile_url = ?, updated_at = datetime('now', 'localtime') WHERE id = ?")
      .bind(profile_url || '', user.id).run();

    return c.json({ success: true, profile_url });
  } catch (err: any) {
    return c.json({ error: err.message }, 500);
  }
});

// Global in-worker memory caches to reduce Cloudflare D1 row reads while ensuring instant reactivity
let cachedLeads: any[] | null = null;
let cachedLeadsTimestamp = 0;
const LEADS_CACHE_TTL = 3 * 60 * 1000; // 3 minutes in-worker memory cache (instantly invalidated on any change)

let cachedAvatars: any[] | null = null;
let cachedAvatarsTimestamp = 0;

let cachedMasterData: any[] | null = null;
let cachedMasterTimestamp = 0;
const MASTER_CACHE_TTL = 30 * 60 * 1000; // 30 minutes

app.get('/api/users/avatars', authMiddleware, async (c) => {
  try {
    const now = Date.now();
    if (cachedAvatars && (now - cachedAvatarsTimestamp < MASTER_CACHE_TTL)) {
      c.header('Cache-Control', 'private, max-age=600');
      return c.json(cachedAvatars);
    }
    const { results } = await c.env.DB.prepare("SELECT name, profile_url FROM Login").all();
    cachedAvatars = results || [];
    cachedAvatarsTimestamp = now;
    c.header('Cache-Control', 'private, max-age=600');
    return c.json(cachedAvatars);
  } catch (err: any) {
    return c.json({ error: err.message }, 500);
  }
});

// -------------------------------------------------------------
// 3. Leads Routes (NEW_FMS Table)
// -------------------------------------------------------------
app.get('/api/leads', authMiddleware, async (c) => {
  try {
    const user = c.get('user');
    const { role, id, name } = user;
    const forceRefresh = c.req.query('force') === 'true';

    const now = Date.now();
    let leads: any[];

    if (!forceRefresh && cachedLeads && (now - cachedLeadsTimestamp < LEADS_CACHE_TTL)) {
      leads = cachedLeads;
    } else {
      let query = "SELECT * FROM NEW_FMS WHERE (is_deleted = 0 OR is_deleted IS NULL) ORDER BY rowid DESC";
      const { results: allLeads } = await c.env.DB.prepare(query).all();

      leads = (allLeads || []) as any[];
      // Mutate in-place to minimize memory and CPU allocations
      for (let i = 0; i < leads.length; i++) {
        const l = leads[i];
        l.company_name = l.party_name;
        l.contact_person = l.person_name;
        l.mobile = l.mobile_no;
        l.email = l.gmail_id;
        l.status = l.stage;
        l.sales_person_name = l.sales_person_name || l.owner_id || '';
        l.sales_person = l.sales_person_name || l.owner_id || '';
        l['Sales Person Name'] = l.sales_person_name || l.owner_id || '';
        l['Party Name'] = l.party_name;
        l['Person Name'] = l.person_name;
        l['Mobile No. '] = l.mobile_no;
        l['Gmail ID'] = l.gmail_id;
        l['Source'] = l.source;
        l['District'] = l.district;
        l['Follow Up date'] = l.followup_date;
        l['MCBs. (KIT) URl'] = l.mcb_kit_url;
        l['Last Remarks'] = l.last_remarks;
        l.timestamp = l.timestamp || l.Timestamp || '';
        l.Timestamp = l.timestamp || l.Timestamp || '';
        l.mcb_requirement = l.mcb_requirement_url || '';
        l.kit_details = l.kit_url || '';
        l.meeting_number = l.meeting_contact_number || '';
        l.meeting_url = l.picture_of_meeting_url || '';
        l.tech_kit_url = l.tech_kit_attachment_url || '';
      }

      cachedLeads = leads;
      cachedLeadsTimestamp = now;
    }

    // Set Cache-Control and ETag headers
    c.header('Cache-Control', 'private, no-cache');
    const etag = `"${cachedLeadsTimestamp}-${role === 'ADMIN' || role === 'CRM' ? 'all' : id}"`;
    c.header('ETag', etag);

    if (c.req.header('if-none-match') === etag && !forceRefresh) {
      return c.body(null, 304);
    }

    if (role === 'ADMIN' || role === 'CRM') {
      return c.json(leads);
    }

    const { subIds, subNames } = await getSubordinates(c.env.DB, id, name);
    const userId = (id || '').toLowerCase();
    const userName = (name || '').toLowerCase();

    const filtered = leads.filter((l) => {
      const isOwner = (l.owner_id || '').toLowerCase() === userId;
      const isNamedSales = (l.sales_person_name || '').toLowerCase() === userName;
      const isEntryCreator = (l.entry_by_id || '').toLowerCase() === userId;

      const leadOwnerId = (l.owner_id || '').toLowerCase();
      const leadSalesName = (l.sales_person_name || '').toLowerCase();

      const isSubordinateOwner = leadOwnerId && subIds.has(leadOwnerId);
      const isSubordinateSales = leadSalesName && subNames.has(leadSalesName);

      return isOwner || isNamedSales || isEntryCreator || isSubordinateOwner || isSubordinateSales;
    });

    return c.json(filtered);
  } catch (err: any) {
    return c.json({ error: err.message }, 500);
  }
});


// Create Lead Handler (Auto ID RF-26-XXXX)
const handleCreateLead = async (c: any) => {
  try {
    const leadData = await c.req.json();
    const user = c.get('user');
    const entryUserId = user.employee_id || user.id || '';

    // Calculate maximum numeric sequence ID in database
    const latestLead: any = await c.env.DB.prepare(`
      SELECT id FROM NEW_FMS 
      WHERE id LIKE 'RF-26-%' 
      ORDER BY CAST(SUBSTR(id, 7) AS INTEGER) DESC 
      LIMIT 1
    `).first();

    let nextNum = 1;
    if (latestLead && latestLead.id) {
      const match = latestLead.id.match(/RF-26-(\d+)/);
      if (match) {
        nextNum = parseInt(match[1], 10) + 1;
      }
    }

    let leadId = `RF-26-${String(nextNum).padStart(4, '0')}`;
    // If client requested a specific ID, verify it does not already exist
    const requestedId = String(leadData.Id || leadData.id || '').trim();
    if (requestedId && requestedId.startsWith('RF-26-')) {
      const existing: any = await c.env.DB.prepare("SELECT id FROM NEW_FMS WHERE id = ?").bind(requestedId).first();
      if (!existing) {
        leadId = requestedId;
      }
    }

    // Current Date for Timestamp in DD/MM/YYYY format
    const now = new Date();
    const currentTimestamp = formatDMY(now);

    const partyName = leadData['Party Name'] || leadData.party_name || leadData.company_name || '';
    const personName = leadData['Person Name'] || leadData.person_name || leadData.contact_person || '';
    const mobile = leadData['Mobile No. '] || leadData['Mobile No.'] || leadData.mobile_no || leadData.mobile || '';
    const email = leadData['Gmail ID'] || leadData.gmail_id || leadData.email || '';
    const address = leadData['Address'] || leadData.address || '';
    const state = leadData['State'] || leadData.state || '';
    const district = leadData['District'] || leadData.district || '';
    const source = leadData['Source'] || leadData.source || '';
    const designation = leadData['Designation'] || leadData.designation || '';
    const stage = normalizePipelineStage(leadData['Pramoted To'] || leadData['Stage'] || leadData.stage || leadData.status || 'COLD');
    const salesPerson = leadData['Sales Person Name'] || leadData.sales_person_name || '';
    const ownerId = salesPerson || 'SYSTEM_FMS';
    const followupDate = parseToDMY(leadData['Follow Up date'] || leadData.follow_up_date || leadData.followup_date || '');
    const leadStartDate = parseToDMY(leadData['Lead Start date'] || leadData.lead_start_date || '');
    const gstNumber = leadData['Gst Number'] || leadData.gst_number || '';
    const mcbKitUrl = leadData['MCBs. (KIT) URl'] || leadData.mcb_kit_url || '';
    const lastRemarks = leadData['Last Remarks'] || leadData.last_remarks || '';
    const leadPlannedDate = parseToDMY(followupDate || leadData.lead_planned_date || (stage === 'LEAD' ? formatDMY(now) : ''));

    await c.env.DB.prepare(`
      INSERT INTO NEW_FMS (
        timestamp, id, party_name, person_name, mobile_no, gmail_id, address, state, district,
        source, designation, stage, sales_person_name, owner_id, entry_by_id,
        followup_date, lead_start_date, gst_number, mcb_kit_url, last_remarks, lead_planned_date,
        is_deleted, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, datetime('now', 'localtime'), datetime('now', 'localtime'))
    `).bind(
      currentTimestamp, leadId, partyName, personName, mobile, email, address, state, district,
      source, designation, stage, salesPerson, ownerId, entryUserId,
      followupDate, leadStartDate, gstNumber, mcbKitUrl, lastRemarks, leadPlannedDate
    ).run();

    const newLeadObj: any = {
      ...leadData,
      id: leadId,
      Id: leadId,
      party_name: partyName,
      company_name: partyName,
      person_name: personName,
      contact_person: personName,
      mobile_no: mobile,
      mobile: mobile,
      gmail_id: email,
      email: email,
      address: address,
      state: state,
      district: district,
      source: source,
      stage: stage,
      status: stage,
      sales_person_name: salesPerson,
      owner_id: ownerId,
      followup_date: followupDate,
      lead_planned_date: leadPlannedDate,
      timestamp: currentTimestamp,
      Timestamp: currentTimestamp,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
      is_deleted: 0
    };

    cachedLeads = null;
    cachedLeadsTimestamp = 0;

    return c.json(newLeadObj, 201);
  } catch (err: any) {
    return c.json({ error: err.message }, 500);
  }
};

app.post('/api/leads', authMiddleware, handleCreateLead);
app.post('/api/leads/entry', authMiddleware, handleCreateLead);

// Update Lead (Stage Movement, Reschedule, Tech Negotiation)
app.patch('/api/leads/:id', authMiddleware, async (c) => {
  try {
    const id = c.req.param('id');
    const updateData = await c.req.json();
    const user = c.get('user');

    const existing: any = await c.env.DB.prepare("SELECT * FROM NEW_FMS WHERE id = ?").bind(id).first();
    if (!existing) {
      return c.json({ error: 'Lead not found' }, 404);
    }

    if (updateData.owner_id && user.role !== 'ADMIN' && existing.owner_id !== updateData.owner_id) {
      return c.json({ error: 'Only admins can reassign leads.' }, 403);
    }

    const now = new Date();
    const todayFormatted = formatDMY(now);
    const nextPlannedFormatted = addDaysToDMY(2, now);

    const stagesSeq = [
      'LEAD',
      'MEETING',
      'SAMPLE',
      'TECHNICAL_DISCUSSION',
      'NEGOTIATION',
      'ORDER',
      'CLOSED'
    ];

    const targetStage = updateData.status ? normalizePipelineStage(updateData.status) : (updateData.stage ? normalizePipelineStage(updateData.stage) : undefined);

    if (targetStage) {
      const targetIndex = stagesSeq.indexOf(targetStage);

      // If moving from COLD directly to LEAD
      if (targetStage === 'LEAD') {
        if (!existing.lead_planned_date && !updateData.lead_planned_date) {
          updateData.lead_planned_date = todayFormatted;
        }
      }

      // For all stages strictly before targetStage (completed or skipped):
      // Both planned_date and actual_date MUST be filled so skipped stages are not pending!
      if (targetIndex > stagesSeq.indexOf('LEAD')) {
        if (!existing.lead_planned_date && !updateData.lead_planned_date) {
          updateData.lead_planned_date = todayFormatted;
        }
        if (!existing.lead_actual_date && !updateData.lead_actual_date && updateData.custom_status !== 'Reschedule' && updateData.lead_status !== 'Reschedule') {
          updateData.lead_actual_date = todayFormatted;
        }
      }

      if (targetIndex > stagesSeq.indexOf('MEETING')) {
        if (!existing.meeting_planned_date && !updateData.meeting_planned_date) {
          updateData.meeting_planned_date = updateData.meeting_followup_date || todayFormatted;
        }
        if (!existing.meeting_actual_date && !updateData.meeting_actual_date && updateData.meeting_status !== 'Reschedule') {
          updateData.meeting_actual_date = todayFormatted;
        }
      }

      if (targetIndex > stagesSeq.indexOf('SAMPLE')) {
        if (!existing.sample_planned_date && !updateData.sample_planned_date) {
          updateData.sample_planned_date = todayFormatted;
        }
        if (!existing.sample_actual_date && !updateData.sample_actual_date && updateData.sample_status !== 'Reschedule') {
          updateData.sample_actual_date = todayFormatted;
        }
      }

      if (targetIndex > stagesSeq.indexOf('TECHNICAL_DISCUSSION')) {
        if (!existing.tech_planned_date && !updateData.tech_planned_date) {
          updateData.tech_planned_date = todayFormatted;
        }
        if (!existing.tech_actual_date && !updateData.tech_actual_date && updateData.tech_status !== 'Reschedule') {
          updateData.tech_actual_date = todayFormatted;
        }
      }

      if (targetIndex > stagesSeq.indexOf('NEGOTIATION')) {
        if (!existing.negotiation_planned_date && !updateData.negotiation_planned_date) {
          updateData.negotiation_planned_date = todayFormatted;
        }
        if (!existing.negotiation_actual_date && !updateData.negotiation_actual_date && updateData.negotiation_status !== 'Reschedule') {
          updateData.negotiation_actual_date = todayFormatted;
        }
      }

      if (targetIndex > stagesSeq.indexOf('ORDER') || (targetStage === 'ORDER' && (updateData.order_status === 'Recieved' || updateData.order_status === 'Received'))) {
        if (!existing.order_planned_date && !updateData.order_planned_date) {
          updateData.order_planned_date = todayFormatted;
        }
        if (!existing.order_actual_date && !updateData.order_actual_date && updateData.order_status !== 'Reschedule') {
          updateData.order_actual_date = todayFormatted;
        }
      }

      // For the active targetStage itself: generate planned_date (+2 days) if not already set, actual_date remains empty
      if (targetStage === 'MEETING') {
        if (!existing.meeting_planned_date && !updateData.meeting_planned_date) {
          updateData.meeting_planned_date = updateData.meeting_followup_date || nextPlannedFormatted;
        }
      } else if (targetStage === 'SAMPLE') {
        if (!existing.sample_planned_date && !updateData.sample_planned_date) {
          updateData.sample_planned_date = nextPlannedFormatted;
        }
      } else if (targetStage === 'TECHNICAL_DISCUSSION') {
        if (!existing.tech_planned_date && !updateData.tech_planned_date) {
          updateData.tech_planned_date = nextPlannedFormatted;
        }
      } else if (targetStage === 'NEGOTIATION') {
        if (!existing.negotiation_planned_date && !updateData.negotiation_planned_date) {
          updateData.negotiation_planned_date = nextPlannedFormatted;
        }
      } else if (targetStage === 'ORDER') {
        if (!existing.order_planned_date && !updateData.order_planned_date) {
          updateData.order_planned_date = nextPlannedFormatted;
        }
      } else if (targetStage === 'CLOSED') {
        if (!existing.closed_at && !updateData.closed_at) {
          updateData.closed_at = todayFormatted;
        }
      }
    }

    const fieldsToUpdate: string[] = [];
    const values: any[] = [];

    const fieldMap: Record<string, any> = {
      party_name: updateData.company_name || updateData['Party Name'],
      person_name: updateData.contact_person || updateData['Person Name'],
      mobile_no: updateData.mobile || updateData['Mobile No. '] || updateData['Mobile No.'],
      gmail_id: updateData.email || updateData['Gmail ID'],
      address: updateData.address || updateData['Address'],
      state: updateData.state || updateData['State'],
      district: updateData.district || updateData['District'],
      source: updateData.source || updateData['Source'],
      designation: updateData.designation || updateData['Designation'],
      stage: updateData.status ? normalizePipelineStage(updateData.status) : undefined,
      sales_person_name: updateData.sales_person_name || updateData['Sales Person Name'],
      owner_id: updateData.owner_id,
      followup_date: (updateData.followup_date || updateData['Follow Up date'] || updateData.follow_up_date) ? parseToDMY(updateData.followup_date || updateData['Follow Up date'] || updateData.follow_up_date) : undefined,
      last_remarks: updateData.last_remarks || updateData['Last Remarks'],
      mcb_kit_url: updateData.mcb_kit_url || updateData['MCBs. (KIT) URl'],

      // Lead stage
      lead_planned_date: (updateData.lead_planned_date || updateData.followup_date || updateData['Follow Up date'] || updateData.follow_up_date) ? parseToDMY(updateData.lead_planned_date || updateData.followup_date || updateData['Follow Up date'] || updateData.follow_up_date) : undefined,
      lead_actual_date: updateData.lead_actual_date ? parseToDMY(updateData.lead_actual_date) : undefined,
      lead_status: updateData.lead_status || updateData.custom_status,
      product_details: updateData.product_details,
      mcb_requirement_url: updateData.mcb_requirement_url ?? updateData.mcb_requirement ?? updateData['MCB according to requirement. Url'] ?? updateData['MCB according to requirement.'],
      pain_points: updateData.pain_points,
      kit_url: updateData.kit_url ?? updateData.kit_details ?? updateData['Kit details'],
      meeting_followup_date: updateData.meeting_followup_date ? parseToDMY(updateData.meeting_followup_date) : undefined,

      // Meeting stage
      meeting_planned_date: updateData.meeting_planned_date ? parseToDMY(updateData.meeting_planned_date) : undefined,
      meeting_actual_date: updateData.meeting_actual_date ? parseToDMY(updateData.meeting_actual_date) : undefined,
      meeting_status: updateData.meeting_status,
      reschedule_date: updateData.reschedule_date ? parseToDMY(updateData.reschedule_date) : undefined,
      discussion_points: updateData.discussion_points,
      meeting_person_name: updateData.meeting_person_name,
      meeting_contact_number: updateData.meeting_contact_number ?? updateData.meeting_number,
      bullet_point_remarks: updateData.bullet_point_remarks,
      picture_of_meeting_url: updateData.picture_of_meeting_url ?? updateData.meeting_url,

      // Tech stage
      tech_planned_date: updateData.tech_planned_date ? parseToDMY(updateData.tech_planned_date) : undefined,
      tech_actual_date: updateData.tech_actual_date ? parseToDMY(updateData.tech_actual_date) : undefined,
      tech_status: updateData.tech_status,
      tech_kit_attachment_url: updateData.tech_kit_attachment_url ?? updateData.tech_kit_url,

      // Sample stage
      sample_planned_date: updateData.sample_planned_date ? parseToDMY(updateData.sample_planned_date) : undefined,
      sample_actual_date: updateData.sample_actual_date ? parseToDMY(updateData.sample_actual_date) : undefined,
      sample_status: updateData.sample_status,
      sample_product_name: updateData.sample_product_name,
      sample_qty: updateData.sample_qty,
      sample_dispatch_date: updateData.sample_dispatch_date ? parseToDMY(updateData.sample_dispatch_date) : undefined,
      sample_remark: updateData.sample_remark,
      sample_attachment: updateData.sample_attachment,

      // Negotiation stage
      negotiation_planned_date: updateData.negotiation_planned_date ? parseToDMY(updateData.negotiation_planned_date) : undefined,
      negotiation_actual_date: updateData.negotiation_actual_date ? parseToDMY(updateData.negotiation_actual_date) : undefined,
      negotiation_status: updateData.negotiation_status,
      quotation_url: updateData.quotation_url,
      unit: updateData.unit,
      final_price: updateData.final_price,
      quantity: updateData.quantity,
      payment_terms: updateData.payment_terms,
      delivery_schedule: updateData.delivery_schedule,
      party_type: updateData.party_type,
      negotiation_remark: updateData.negotiation_remark,
      negotiation_kit_url: updateData.negotiation_kit_url,

      // Order stage
      order_planned_date: updateData.order_planned_date ? parseToDMY(updateData.order_planned_date) : undefined,
      order_actual_date: updateData.order_actual_date ? parseToDMY(updateData.order_actual_date) : undefined,
      order_copy_url: updateData.order_copy_url,
      delivery_in: updateData.delivery_in,
      unloading: updateData.unloading,
      motor_pump_requirement: updateData.motor_pump_requirement,
      transport: updateData.transport,
      order_remark: updateData.order_remark,
      order_attachment_url: updateData.order_attachment_url,
      order_status: updateData.order_status,

      // Closed stage
      closed_at: updateData.closed_at ? parseToDMY(updateData.closed_at) : undefined,
      close_reason: updateData.close_reason,
      close_remark: updateData.close_remark,
    };

    for (const [col, val] of Object.entries(fieldMap)) {
      if (val !== undefined && val !== null) {
        fieldsToUpdate.push(`${col} = ?`);
        values.push(val);
      }
    }

    if (fieldsToUpdate.length > 0) {
      fieldsToUpdate.push("updated_at = datetime('now', 'localtime')");
      values.push(id);
      const query = `UPDATE NEW_FMS SET ${fieldsToUpdate.join(', ')} WHERE id = ?`;
      await c.env.DB.prepare(query).bind(...values).run();
    }

    // Reschedule Log
    const isRescheduleAction = 
      updateData.meeting_status === 'Reschedule' ||
      updateData.tech_status === 'Reschedule' ||
      updateData.negotiation_status === 'Reschedule' ||
      updateData.order_status === 'Reschedule' ||
      updateData.custom_status === 'Reschedule' ||
      updateData.lead_status === 'Reschedule' ||
      updateData.status === 'Reschedule' ||
      (updateData.reschedule_date && updateData.reschedule_date !== existing.reschedule_date);

    if (isRescheduleAction) {
      const nowFormatted = formatDMY(new Date());
      const rDate = parseToDMY(updateData.reschedule_date || updateData.meeting_followup_date || updateData.followup_date || existing.reschedule_date || '');
      const rRemark = updateData.reschedule_remark || updateData.bullet_point_remarks || updateData.discussion_points || updateData.custom_status || updateData.last_remarks || updateData.notes || 'Rescheduled';
      const rStage = targetStage || existing.stage || 'MEETING';
      const rSales = updateData.sales_person_name || existing.sales_person_name || user.name || '';

      await c.env.DB.prepare(`
        INSERT INTO Reschedule (id, timestamp, lead_id, party_name, reschedule_date, remark, stage, sales_person)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?)
      `).bind(
        `RS-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
        nowFormatted,
        id,
        updateData.company_name || existing.party_name || '',
        rDate,
        rRemark,
        rStage,
        rSales
      ).run();

      // Trigger Maytapi WhatsApp notification in background only if rescheduled for tomorrow (1 day before)
      try {
        const tomorrowFormatted = addDaysToDMY(1, now);
        if (rDate && rDate === tomorrowFormatted) {
          const leadMobile = updateData.mobile || updateData['Mobile No. '] || existing.mobile_no || '';
          const contactPerson = updateData.contact_person || updateData['Person Name'] || existing.person_name || '';
          const partyName = updateData.company_name || updateData['Party Name'] || existing.party_name || '';
          
          c.executionCtx.waitUntil(triggerRescheduleWhatsappNotification(c.env, {
            lead_id: id,
            party_name: partyName,
            contact_person: contactPerson,
            mobile: leadMobile,
            stage: rStage,
            reschedule_date: rDate,
            remarks: rRemark,
            sales_person: rSales,
          }));
        }
      } catch (waErr: any) {
        console.error('Failed to dispatch WhatsApp notification job:', waErr.message);
      }
    } else {
      // Meeting Scheduled Notification Trigger
      const isMeetingScheduleAction = 
        (targetStage === 'MEETING' && existing.stage !== 'MEETING') ||
        (updateData.status === 'MEETING' && existing.stage !== 'MEETING') ||
        (updateData.meeting_planned_date && updateData.meeting_planned_date !== existing.meeting_planned_date);

      if (isMeetingScheduleAction) {
        try {
          const leadMobile = updateData.mobile || updateData['Mobile No. '] || existing.mobile_no || '';
          const contactPerson = updateData.contact_person || updateData['Person Name'] || existing.person_name || '';
          const partyName = updateData.company_name || updateData['Party Name'] || existing.party_name || '';
          const address = updateData.address || updateData['Address'] || existing.address || '';
          const mDate = parseToDMY(updateData.meeting_planned_date || updateData.meeting_followup_date || 'Today');
          const rSales = updateData.sales_person_name || existing.sales_person_name || user.name || '';

          c.executionCtx.waitUntil(triggerMeetingScheduledWhatsappNotification(c.env, {
            lead_id: id,
            party_name: partyName,
            contact_person: contactPerson,
            mobile: leadMobile,
            address: address,
            meeting_date: mDate,
            sales_person: rSales,
          }));
        } catch (mErr: any) {
          console.error('Failed to dispatch meeting WhatsApp notification:', mErr.message);
        }
      }
    }

    // Tech Product Negotiation entries
    if (Array.isArray(updateData.tech_products) && updateData.tech_products.length > 0) {
      for (const prod of updateData.tech_products) {
        await c.env.DB.prepare(`
          INSERT INTO Product_Negotiation (
            id, timestamp, lead_id, party_name, product_name, density, gcv, flash_point, moisture,
            carbon_content, sulphur, remarks, sediment, kit_attachment_url, tech_status
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `).bind(
          `PN-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
          new Date().toLocaleDateString('en-GB'),
          id,
          updateData.company_name || existing.party_name,
          prod.product_name || '',
          prod.density || '',
          prod.gcv || '',
          prod.flash_point || '',
          prod.moisture || '',
          prod.carbon_content || '',
          prod.sulphur || '',
          prod.remarks || '',
          prod.sediment || '',
          updateData.tech_kit_url || '',
          updateData.tech_status || ''
        ).run();
      }
    }

    const updatedLeadData: any = {
      ...existing,
      ...updateData,
      id,
      company_name: updateData.company_name || existing.party_name,
      contact_person: updateData.contact_person || existing.person_name,
      mobile: updateData.mobile || existing.mobile_no,
      email: updateData.email || existing.gmail_id,
      status: targetStage || existing.stage,
      stage: targetStage || existing.stage,
      lead_planned_date: updateData.lead_planned_date ?? existing.lead_planned_date,
      lead_actual_date: updateData.lead_actual_date ?? existing.lead_actual_date,
      meeting_planned_date: updateData.meeting_planned_date ?? existing.meeting_planned_date,
      meeting_actual_date: updateData.meeting_actual_date ?? existing.meeting_actual_date,
      sample_planned_date: updateData.sample_planned_date ?? existing.sample_planned_date,
      sample_actual_date: updateData.sample_actual_date ?? existing.sample_actual_date,
      tech_planned_date: updateData.tech_planned_date ?? existing.tech_planned_date,
      tech_actual_date: updateData.tech_actual_date ?? existing.tech_actual_date,
      negotiation_planned_date: updateData.negotiation_planned_date ?? existing.negotiation_planned_date,
      negotiation_actual_date: updateData.negotiation_actual_date ?? existing.negotiation_actual_date,
      order_planned_date: updateData.order_planned_date ?? existing.order_planned_date,
      order_actual_date: updateData.order_actual_date ?? existing.order_actual_date,
      closed_at: updateData.closed_at ?? existing.closed_at,
    };

    cachedLeads = null;
    cachedLeadsTimestamp = 0;

    return c.json(updatedLeadData);
  } catch (err: any) {
    return c.json({ error: err.message }, 500);
  }
});

// Delete Lead (Move to Deleted Table)
app.delete('/api/leads/:id', authMiddleware, authorizeRoles('ADMIN', 'CRM'), async (c) => {
  try {
    const id = c.req.param('id');
    const user = c.get('user');

    const lead: any = await c.env.DB.prepare("SELECT * FROM NEW_FMS WHERE id = ?").bind(id).first();
    if (!lead) return c.json({ error: 'Lead not found' }, 404);

    await c.env.DB.prepare(`
      INSERT OR REPLACE INTO Deleted (id, delete_marker, entry_by_id, deleted_by, deleted_at, party_name, person_name, mobile_no, owner, status, source, sheet)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'NEW_FMS')
    `).bind(
      id,
      id,
      user.id,
      user.name || user.id,
      formatDMY(new Date()) + ' ' + new Date().toLocaleTimeString('en-GB', { timeZone: 'Asia/Kolkata' }),
      lead.party_name || '',
      lead.person_name || '',
      lead.mobile_no || '',
      lead.owner_id || '',
      lead.stage || '',
      lead.source || ''
    ).run();

    await c.env.DB.prepare("UPDATE NEW_FMS SET is_deleted = 1, updated_at = datetime('now', 'localtime') WHERE id = ?")
      .bind(id).run();

    cachedLeads = null;
    cachedLeadsTimestamp = 0;

    return c.json({ success: true });
  } catch (err: any) {
    return c.json({ error: err.message }, 500);
  }
});

// Revert Lead 1 Stage Back (ADMIN ONLY)
app.post('/api/leads/:id/revert-stage', authMiddleware, authorizeRoles('ADMIN'), async (c) => {
  try {
    const id = c.req.param('id');
    const lead: any = await c.env.DB.prepare("SELECT * FROM NEW_FMS WHERE id = ?").bind(id).first();
    if (!lead) return c.json({ error: 'Lead not found' }, 404);

    const stageUpper = String(lead.stage || '').toUpperCase();
    const fieldsToClear: string[] = [];
    let revertedToStage = 'LEAD';
    let deleteProductNegotiations = false;

    const clearLead = () => {
      fieldsToClear.push(
        "lead_actual_date = ''", "lead_status = ''", "product_details = ''",
        "mcb_requirement_url = ''", "pain_points = ''", "kit_url = ''", "meeting_followup_date = ''"
      );
    };
    const clearMeeting = (clearPlanned = true) => {
      if (clearPlanned) fieldsToClear.push("meeting_planned_date = ''");
      fieldsToClear.push(
        "meeting_actual_date = ''", "meeting_status = ''", "discussion_points = ''",
        "meeting_person_name = ''", "meeting_contact_number = ''", "bullet_point_remarks = ''",
        "picture_of_meeting_url = ''"
      );
    };
    const clearSample = (clearPlanned = true) => {
      if (clearPlanned) fieldsToClear.push("sample_planned_date = ''");
      fieldsToClear.push(
        "sample_actual_date = ''", "sample_status = ''", "sample_product_name = ''",
        "sample_qty = ''", "sample_dispatch_date = ''", "sample_remark = ''", "sample_attachment = ''"
      );
    };
    const clearTech = (clearPlanned = true) => {
      if (clearPlanned) fieldsToClear.push("tech_planned_date = ''");
      fieldsToClear.push(
        "tech_actual_date = ''", "tech_status = ''", "tech_kit_attachment_url = ''", "tech_kit_url = ''",
        "tech_product = ''", "tech_density = ''", "tech_gcv = ''", "tech_flash_point = ''",
        "tech_moisture = ''", "tech_carbon_content = ''", "tech_sulphur = ''", "tech_remarks = ''", "tech_sediment = ''"
      );
      deleteProductNegotiations = true;
    };
    const clearNegotiation = (clearPlanned = true) => {
      if (clearPlanned) fieldsToClear.push("negotiation_planned_date = ''");
      fieldsToClear.push(
        "negotiation_actual_date = ''", "negotiation_status = ''", "quotation_url = ''",
        "unit = ''", "final_price = ''", "quantity = ''", "payment_terms = ''",
        "delivery_schedule = ''", "party_type = ''", "negotiation_remark = ''", "negotiation_kit_url = ''"
      );
    };
    const clearOrder = (clearPlanned = true) => {
      if (clearPlanned) fieldsToClear.push("order_planned_date = ''");
      fieldsToClear.push(
        "order_actual_date = ''", "order_copy_url = ''", "delivery_in = ''",
        "unloading = ''", "motor_pump_requirement = ''", "transport = ''",
        "order_remark = ''", "order_attachment_url = ''", "order_status = ''"
      );
    };

    if (lead.closed_at || stageUpper === 'CLOSED') {
      fieldsToClear.push("closed_at = ''", "close_reason = ''", "close_remark = ''");
      if (lead.order_planned_date) {
        clearOrder(false);
        revertedToStage = 'ORDER';
      } else if (lead.negotiation_planned_date) {
        clearNegotiation(false);
        revertedToStage = 'NEGOTIATION';
      } else if (lead.tech_planned_date) {
        clearTech(false);
        revertedToStage = 'TECHNICAL_DISCUSSION';
      } else if (lead.sample_planned_date) {
        clearSample(false);
        revertedToStage = 'SAMPLE';
      } else if (lead.meeting_planned_date) {
        clearMeeting(false);
        revertedToStage = 'MEETING';
      } else {
        clearLead();
        revertedToStage = 'LEAD';
      }
    } else if (lead.order_planned_date) {
      if (lead.order_actual_date) {
        clearOrder(false);
        revertedToStage = 'ORDER';
      } else {
        clearOrder(true);
        clearNegotiation(false);
        revertedToStage = 'NEGOTIATION';
      }
    } else if (lead.negotiation_planned_date) {
      clearNegotiation(true);
      clearTech(false);
      revertedToStage = 'TECHNICAL_DISCUSSION';
    } else if (lead.tech_planned_date) {
      clearTech(true);
      clearSample(false);
      revertedToStage = 'SAMPLE';
    } else if (lead.sample_planned_date) {
      clearSample(true);
      clearMeeting(false);
      revertedToStage = 'MEETING';
    } else if (lead.meeting_planned_date) {
      clearMeeting(true);
      clearLead();
      revertedToStage = 'LEAD';
    } else {
      return c.json({ error: 'Lead is already at the first stage (LEAD)' }, 400);
    }

    fieldsToClear.push("reschedule_date = ''");

    if (deleteProductNegotiations) {
      await c.env.DB.prepare("DELETE FROM Product_Negotiation WHERE lead_id = ?").bind(id).run();
    }

    await c.env.DB.prepare(
      `UPDATE NEW_FMS SET stage = ?, ${fieldsToClear.join(', ')}, updated_at = datetime('now', 'localtime') WHERE id = ?`
    ).bind(revertedToStage, id).run();

    cachedLeads = null;
    cachedLeadsTimestamp = 0;

    return c.json({ success: true, id, stage: revertedToStage });
  } catch (err: any) {
    return c.json({ error: err.message }, 500);
  }
});

// -------------------------------------------------------------
// 4. Followups, History & Tech Products
// -------------------------------------------------------------
app.get('/api/history/:leadId', authMiddleware, async (c) => {
  try {
    const leadId = c.req.param('leadId');
    const { results } = await c.env.DB.prepare(`
      SELECT * FROM Reschedule WHERE lead_id = ? ORDER BY created_at DESC
    `).bind(leadId).all();
    return c.json(results);
  } catch (err: any) {
    return c.json({ error: err.message }, 500);
  }
});

app.get('/api/leads/:id/tech-products', authMiddleware, async (c) => {
  try {
    const id = c.req.param('id');
    
    // Fetch lead details first to get party_name and fallback fields
    const leadRow: any = await c.env.DB.prepare(`
      SELECT party_name, tech_product, tech_density, tech_gcv, tech_flash_point, tech_moisture,
             tech_carbon_content, tech_sulphur, tech_remarks, tech_sediment, tech_kit_attachment_url,
             tech_kit_url, product_details, product
      FROM NEW_FMS WHERE id = ?
    `).bind(id).first();

    const partyName = leadRow?.party_name || '';

    // Search in Product_Negotiation table by lead_id OR party_name
    const { results } = await c.env.DB.prepare(`
      SELECT * FROM Product_Negotiation 
      WHERE (lead_id = ? AND lead_id != '') 
         OR (party_name = ? AND party_name != '')
      ORDER BY rowid DESC
    `).bind(id, partyName).all();

    if (results && results.length > 0) {
      return c.json(results);
    }

    // Fallback to NEW_FMS if not in Product_Negotiation table
    if (leadRow && (leadRow.tech_product || leadRow.tech_density || leadRow.tech_gcv || leadRow.product_details || leadRow.product)) {
      return c.json([{
        product_name: leadRow.tech_product || leadRow.product_details || leadRow.product || '',
        density: leadRow.tech_density || '',
        gcv: leadRow.tech_gcv || '',
        flash_point: leadRow.tech_flash_point || '',
        moisture: leadRow.tech_moisture || '',
        carbon_content: leadRow.tech_carbon_content || '',
        sulphur: leadRow.tech_sulphur || '',
        remarks: leadRow.tech_remarks || '',
        sediment: leadRow.tech_sediment || '',
        kit_attachment_url: leadRow.tech_kit_url || leadRow.tech_kit_attachment_url || '',
      }]);
    }

    return c.json([]);
  } catch (err: any) {
    return c.json({ error: err.message }, 500);
  }
});

app.get('/api/leads/:id/reschedules', authMiddleware, async (c) => {
  try {
    const id = c.req.param('id');
    const { results } = await c.env.DB.prepare(`
      SELECT * FROM Reschedule WHERE lead_id = ? ORDER BY rowid DESC
    `).bind(id).all();
    return c.json(results || []);
  } catch (err: any) {
    return c.json({ error: err.message }, 500);
  }
});

app.get('/api/reschedules', authMiddleware, async (c) => {
  try {
    const { results } = await c.env.DB.prepare(`
      SELECT * FROM Reschedule ORDER BY rowid DESC LIMIT 100
    `).all();
    return c.json(results || []);
  } catch (err: any) {
    return c.json({ error: err.message }, 500);
  }
});

app.get('/api/followups/:leadId', authMiddleware, async (c) => {
  try {
    const leadId = c.req.param('leadId');
    const { results } = await c.env.DB.prepare(`
      SELECT * FROM Followups WHERE lead_id = ? ORDER BY created_at DESC
    `).bind(leadId).all();
    return c.json(results);
  } catch (err: any) {
    return c.json({ error: err.message }, 500);
  }
});

app.post('/api/followups', authMiddleware, async (c) => {
  try {
    const body = await c.req.json();
    const user = c.get('user');
    const followupId = `FL-${Date.now()}`;

    await c.env.DB.prepare(`
      INSERT INTO Followups (id, lead_id, user_id, followup_date, remarks, next_date)
      VALUES (?, ?, ?, ?, ?, ?)
    `).bind(
      followupId,
      body.lead_id,
      user.id,
      body.followup_date || '',
      body.remarks || '',
      body.next_date || ''
    ).run();

    return c.json({ success: true, id: followupId, ...body }, 201);
  } catch (err: any) {
    return c.json({ error: err.message }, 500);
  }
});

// -------------------------------------------------------------
// 5. User Management (Login Table)
// -------------------------------------------------------------
app.get('/api/users', authMiddleware, authorizeRoles('ADMIN', 'CRM'), async (c) => {
  try {
    const { results } = await c.env.DB.prepare(`
      SELECT id, name, email, role, manager_id, crm, profile_url, mobile, last_login, created_at
      FROM Login ORDER BY name ASC
    `).all();
    return c.json(results);
  } catch (err: any) {
    return c.json({ error: err.message }, 500);
  }
});

app.post('/api/users', authMiddleware, authorizeRoles('ADMIN', 'CRM'), async (c) => {
  try {
    const { password, ...userData } = await c.req.json();
    const hashedPassword = await bcrypt.hash(password || '123456', 10);
    const userId = userData.employee_id || userData.id || `USER-${Date.now()}`;

    await c.env.DB.prepare(`
      INSERT INTO Login (id, name, email, password, role, manager_id, crm, profile_url, mobile)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).bind(
      userId,
      userData.name,
      userData.email.toLowerCase(),
      hashedPassword,
      userData.role || 'SALES',
      userData.manager_id || '',
      userData.crm || '',
      userData.profile_url || '',
      userData.mobile || ''
    ).run();

    return c.json({ id: userId, ...userData }, 201);
  } catch (err: any) {
    return c.json({ error: err.message }, 500);
  }
});

app.put('/api/users/:id', authMiddleware, authorizeRoles('ADMIN', 'CRM'), async (c) => {
  try {
    const id = c.req.param('id');
    const { password, ...userData } = await c.req.json();

    if (password && password.trim() !== '') {
      const hashedPassword = await bcrypt.hash(password, 10);
      await c.env.DB.prepare(`
        UPDATE Login SET name = ?, email = ?, role = ?, password = ?, mobile = ?, updated_at = datetime('now', 'localtime')
        WHERE id = ?
      `).bind(userData.name, userData.email.toLowerCase(), userData.role, hashedPassword, userData.mobile || '', id).run();
    } else {
      await c.env.DB.prepare(`
        UPDATE Login SET name = ?, email = ?, role = ?, mobile = ?, updated_at = datetime('now', 'localtime')
        WHERE id = ?
      `).bind(userData.name, userData.email.toLowerCase(), userData.role, userData.mobile || '', id).run();
    }

    return c.json({ success: true });
  } catch (err: any) {
    return c.json({ error: err.message }, 500);
  }
});

app.post('/api/users/send-whatsapp', authMiddleware, authorizeRoles('ADMIN', 'CRM'), async (c) => {
  try {
    const { userId, mobile, message } = await c.req.json();
    if (!mobile || !message) {
      return c.json({ error: 'Mobile number and message content are required' }, 400);
    }

    const row: any = await c.env.DB.prepare(`
      SELECT value FROM System_Settings WHERE key = 'maytapi_config'
    `).first();

    if (!row?.value) {
      return c.json({ error: 'WhatsApp (Maytapi) is not configured in Settings' }, 400);
    }

    const config = JSON.parse(row.value);
    if (!config?.product_id || !config?.phone_id || !config?.api_token) {
      return c.json({ error: 'Maytapi Product ID, Phone ID or API Token missing in Settings' }, 400);
    }

    let targetUserName = 'User';
    if (userId) {
      const u: any = await c.env.DB.prepare("SELECT name FROM Login WHERE id = ?").bind(userId).first();
      if (u?.name) targetUserName = u.name;
    }

    const result = await sendMaytapiMessage(c.env, mobile, message, config);

    // Log to WhatsApp_Logs
    try {
      const nowTimestamp = new Date().toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' });
      await c.env.DB.prepare(`
        INSERT INTO WhatsApp_Logs (
          id, mobile, timestamp, lead_id, party_name, reschedule_date, remark,
          stage, sales_person, approved_link, send_file, schedule, status, response_payload
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `).bind(
        `WL-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
        mobile,
        nowTimestamp,
        userId || 'DIRECT-USER',
        targetUserName,
        'Today',
        'Direct Staff Message from User Management',
        'DIRECT_STAFF',
        c.get('user')?.name || 'Admin',
        '',
        '',
        'Immediate',
        result.success ? 'SENT' : 'FAILED',
        JSON.stringify(result.data || result.error || {})
      ).run();
    } catch (e: any) {
      console.error('Direct WhatsApp log write failed:', e.message);
    }

    if (!result.success) {
      return c.json({ error: result.error || 'Failed to send WhatsApp message via Maytapi' }, 400);
    }

    return c.json({ success: true, result: result.data });
  } catch (err: any) {
    return c.json({ error: err.message }, 500);
  }
});

app.delete('/api/users/:id', authMiddleware, authorizeRoles('ADMIN', 'CRM'), async (c) => {
  try {
    const id = c.req.param('id');
    await c.env.DB.prepare("DELETE FROM Login WHERE id = ?").bind(id).run();
    return c.json({ success: true });
  } catch (err: any) {
    return c.json({ error: err.message }, 500);
  }
});

// -------------------------------------------------------------
// 6. Stats & Dashboard
// -------------------------------------------------------------
app.get('/api/stats', authMiddleware, async (c) => {
  try {
    const user = c.get('user');
    let allLeads: any[];
    if (cachedLeads && (Date.now() - cachedLeadsTimestamp < LEADS_CACHE_TTL)) {
      allLeads = cachedLeads;
    } else {
      const { results } = await c.env.DB.prepare("SELECT * FROM NEW_FMS WHERE (is_deleted = 0 OR is_deleted IS NULL)").all();
      allLeads = results || [];
    }

    let filtered = allLeads;
    if (user.role !== 'ADMIN' && user.role !== 'CRM') {
      const { subIds, subNames } = await getSubordinates(c.env.DB, user.id, user.name);
      const userId = user.id.toLowerCase();
      const userName = user.name.toLowerCase();

      filtered = (allLeads as any[]).filter((l) => {
        const isOwner = (l.owner_id || '').toLowerCase() === userId;
        const isNamedSales = (l.sales_person_name || '').toLowerCase() === userName;
        const isEntryCreator = (l.entry_by_id || '').toLowerCase() === userId;
        const isSubOwner = (l.owner_id && subIds.has(l.owner_id.toLowerCase()));
        const isSubSales = (l.sales_person_name && subNames.has(l.sales_person_name.toLowerCase()));

        return isOwner || isNamedSales || isEntryCreator || isSubOwner || isSubSales;
      });
    }

    const stats = {
      totalLeads: filtered.length,
      activeLeads: (filtered as any[]).filter((l) => l.stage !== 'CLOSED' && l.stage !== 'ORDER').length,
      closedLeads: (filtered as any[]).filter((l) => l.stage === 'CLOSED').length,
      convertedOrders: (filtered as any[]).filter((l) => l.stage === 'ORDER').length,
    };

    return c.json(stats);
  } catch (err: any) {
    return c.json({ error: err.message }, 500);
  }
});

// -------------------------------------------------------------
// 7. Master Data, Notice & Quick Access
// -------------------------------------------------------------
app.get('/api/master-data', authMiddleware, async (c) => {
  try {
    const now = Date.now();
    if (cachedMasterData && cachedMasterData.length > 0 && (now - cachedMasterTimestamp < MASTER_CACHE_TTL)) {
      return c.json(cachedMasterData);
    }
    const { results } = await c.env.DB.prepare("SELECT * FROM Master").all();
    const mapped = (results || []).map((row: any) => ({
      ...row,
      'Source': row.source || '',
      'Notice': row.notice || '',
      'Product details.': row.product_details || '',
      'Product details': row.product_details || '',
      'Payment Terms': row.payment_terms || '',
      'Party Type classification:': row.party_type_classification || '',
      'Party Type': row.party_type_classification || '',
      'Unit': row.unit || '',
      'Delivery In': row.delivery_in || '',
      'Delivery In:': row.delivery_in || '',
      'Unloading': row.unloading || '',
      'Transport': row.transport || '',
      'Transport:': row.transport || '',
      'Order Status': row.order_status || '',
      'Stage': row.stage || '',
    }));
    cachedMasterData = mapped;
    cachedMasterTimestamp = now;
    return c.json(cachedMasterData);
  } catch (err: any) {
    return c.json({ error: err.message }, 500);
  }
});

app.get('/api/notice', authMiddleware, async (c) => {
  try {
    const record: any = await c.env.DB.prepare("SELECT notice FROM Master WHERE notice != '' LIMIT 1").first();
    return c.json({ notice: record?.notice || '' });
  } catch (err: any) {
    return c.json({ error: err.message }, 500);
  }
});

app.post('/api/notice', authMiddleware, authorizeRoles('ADMIN', 'CRM'), async (c) => {
  try {
    const { notice } = await c.req.json();
    await c.env.DB.prepare(`
      UPDATE Master SET notice = ? WHERE id = (SELECT id FROM Master LIMIT 1)
    `).bind(notice || '').run();

    return c.json({ success: true, notice });
  } catch (err: any) {
    return c.json({ error: err.message }, 500);
  }
});

// Quick Access Tools
app.get('/api/quick-access', async (c) => {
  try {
    const { results } = await c.env.DB.prepare(`
      SELECT id, name, title, url, category, sort_order, created_at 
      FROM Quick_Access 
      ORDER BY sort_order ASC, id ASC
    `).all();
    return c.json(results || []);
  } catch (err: any) {
    return c.json({ error: err.message }, 500);
  }
});

app.post('/api/quick-access', authMiddleware, authorizeRoles('ADMIN', 'CRM'), async (c) => {
  try {
    const { name, title, url, category, sort_order } = await c.req.json();
    const toolName = name || title;
    if (!toolName || !url) {
      return c.json({ error: 'Name and URL are required' }, 400);
    }
    const res = await c.env.DB.prepare(`
      INSERT INTO Quick_Access (name, title, url, category, sort_order)
      VALUES (?, ?, ?, ?, ?)
    `).bind(
      toolName,
      toolName,
      url,
      category || 'OTHER',
      Number(sort_order) || 0
    ).run();

    return c.json({ success: true, id: res.meta.last_row_id }, 201);
  } catch (err: any) {
    return c.json({ error: err.message }, 500);
  }
});


// -------------------------------------------------------------
// 8. To-Do Tasks API (To_Do Table)
// -------------------------------------------------------------
app.get('/api/todo', authMiddleware, async (c) => {
  try {
    const user = c.get('user');
    let query = "SELECT * FROM To_Do ORDER BY created_at DESC";
    let bindings: any[] = [];

    if (user.role !== 'ADMIN' && user.role !== 'CRM') {
      query = "SELECT * FROM To_Do WHERE LOWER(sales_person_id) = ? ORDER BY created_at DESC";
      bindings = [user.id.toLowerCase()];
    }

    const { results } = await c.env.DB.prepare(query).bind(...bindings).all();
    return c.json(results);
  } catch (err: any) {
    return c.json({ error: err.message }, 500);
  }
});

app.post('/api/todo', authMiddleware, async (c) => {
  try {
    const { date, plan } = await c.req.json();
    const user = c.get('user');

    if (!plan || !date) return c.json({ error: 'Date and plan required' }, 400);

    const plans = plan.split('\n').map((p: string) => p.trim()).filter(Boolean);
    const created: any[] = [];

    for (let i = 0; i < plans.length; i++) {
      const todoId = `TD-${Date.now()}-${i}`;
      await c.env.DB.prepare(`
        INSERT INTO To_Do (id, date, sales_person_id, sales_person_name, task_plan, status)
        VALUES (?, ?, ?, ?, ?, 'Pending')
      `).bind(todoId, date, user.id, user.name, plans[i]).run();

      created.push({ id: todoId, date, task_plan: plans[i], status: 'Pending' });
    }

    return c.json({ success: true, tasks: created }, 201);
  } catch (err: any) {
    return c.json({ error: err.message }, 500);
  }
});

app.patch('/api/todo/:id', authMiddleware, async (c) => {
  try {
    const id = c.req.param('id');
    const { status, remarks } = await c.req.json();

    await c.env.DB.prepare(`
      UPDATE To_Do 
      SET status = COALESCE(?, status), remarks = COALESCE(?, remarks), updated_at = datetime('now', 'localtime')
      WHERE id = ?
    `).bind(status || null, remarks || null, id).run();

    return c.json({ success: true, id });
  } catch (err: any) {
    return c.json({ error: err.message }, 500);
  }
});

// -------------------------------------------------------------
// 9. Meeting Checklist API
// -------------------------------------------------------------
app.get('/api/meeting-checklist', authMiddleware, async (c) => {
  try {
    const { results } = await c.env.DB.prepare("SELECT * FROM Meeting_Checklist ORDER BY created_at DESC, id DESC").all();
    const parsed = (results as any[]).map((r) => {
      let checklist = {};
      try {
        if (r.checklist_json && r.checklist_json !== '{}') {
          checklist = JSON.parse(r.checklist_json);
        }
      } catch (e) {}

      if (Object.keys(checklist).length === 0) {
        checklist = {
          'Appointment scheduled through CRM': r.appointment_scheduled === 'TRUE',
          "Verify and obtain the client's location from CRM before travel": r.verify_client_location === 'TRUE',
          'Inform concerned staff via WhatsApp/Email about the visit': r.inform_staff === 'TRUE',
          "Inform Varsha Ma'am one day before for car arrangement": r.car_arrangement === 'TRUE',
          'Reach the meeting location on time': r.reach_on_time === 'TRUE',
          'Questionnaire Sheet': r.questionnaire_sheet === 'TRUE',
          'Gift (as per designation)': r.gift === 'TRUE',
          '2 Pens': r.two_pens === 'TRUE',
          'Pad/Tablet': r.pad_tablet === 'TRUE',
          'Notepad/Sticky Pad': r.notepad_sticky_pad === 'TRUE',
          'Visiting Cards': r.visiting_cards === 'TRUE',
          'PPPL Badge': r.pppl_badge === 'TRUE',
          'Formal Attire': r.formal_attire === 'TRUE',
          'Review customer records before meeting': r.review_customer_records === 'TRUE',
          'Present company profile/System/Sales Deck': r.present_company_profile === 'TRUE',
          "Understand client's process": r.understand_client_process === 'TRUE',
          'Discuss usage of our fuel in their process': r.discuss_fuel_usage === 'TRUE',
          'Ask for referrals': r.ask_for_referrals === 'TRUE',
          'Click photographs': r.click_photographs === 'TRUE',
          'Request testimonial/feedback': r.request_testimonial_feedback === 'TRUE',
          'Send thank-you email with photo attachment': r.send_thank_you_email === 'TRUE',
        };
      }

      const completedList = Object.keys(checklist).filter((k) => (checklist as any)[k]);
      return {
        id: String(r.id),
        rowIndex: r.id,
        date: r.date || '',
        partyName: r.party_name || '',
        checklist,
        completedItems: completedList,
        completedCount: r.completed_count || completedList.length,
        totalCount: r.total_count || 21,
      };
    });
    return c.json(parsed);
  } catch (err: any) {
    return c.json({ error: err.message }, 500);
  }
});

app.post('/api/meeting-checklist', authMiddleware, async (c) => {
  try {
    const { date, partyName, checklist } = await c.req.json();
    const cl = checklist || {};
    const keys = Object.keys(cl);
    const completed = keys.filter((k) => cl[k]).length;

    await c.env.DB.prepare(`
      INSERT INTO Meeting_Checklist (
        date, party_name,
        appointment_scheduled, verify_client_location, inform_staff, car_arrangement, reach_on_time,
        questionnaire_sheet, gift, two_pens, pad_tablet, notepad_sticky_pad, visiting_cards, pppl_badge,
        formal_attire, review_customer_records, present_company_profile, understand_client_process,
        discuss_fuel_usage, ask_for_referrals, click_photographs, request_testimonial_feedback, send_thank_you_email,
        checklist_json, completed_count, total_count
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).bind(
      date || '', partyName || '',
      cl['Appointment scheduled through CRM'] ? 'TRUE' : 'FALSE',
      cl["Verify and obtain the client's location from CRM before travel"] ? 'TRUE' : 'FALSE',
      cl['Inform concerned staff via WhatsApp/Email about the visit'] ? 'TRUE' : 'FALSE',
      cl["Inform Varsha Ma'am one day before for car arrangement"] ? 'TRUE' : 'FALSE',
      cl['Reach the meeting location on time'] ? 'TRUE' : 'FALSE',
      cl['Questionnaire Sheet'] ? 'TRUE' : 'FALSE',
      cl['Gift (as per designation)'] ? 'TRUE' : 'FALSE',
      cl['2 Pens'] ? 'TRUE' : 'FALSE',
      cl['Pad/Tablet'] ? 'TRUE' : 'FALSE',
      cl['Notepad/Sticky Pad'] ? 'TRUE' : 'FALSE',
      cl['Visiting Cards'] ? 'TRUE' : 'FALSE',
      cl['PPPL Badge'] ? 'TRUE' : 'FALSE',
      cl['Formal Attire'] ? 'TRUE' : 'FALSE',
      cl['Review customer records before meeting'] ? 'TRUE' : 'FALSE',
      cl['Present company profile/System/Sales Deck'] ? 'TRUE' : 'FALSE',
      cl["Understand client's process"] ? 'TRUE' : 'FALSE',
      cl['Discuss usage of our fuel in their process'] ? 'TRUE' : 'FALSE',
      cl['Ask for referrals'] ? 'TRUE' : 'FALSE',
      cl['Click photographs'] ? 'TRUE' : 'FALSE',
      cl['Request testimonial/feedback'] ? 'TRUE' : 'FALSE',
      cl['Send thank-you email with photo attachment'] ? 'TRUE' : 'FALSE',
      JSON.stringify(cl),
      completed,
      keys.length || 21
    ).run();

    return c.json({ success: true }, 201);
  } catch (err: any) {
    return c.json({ error: err.message }, 500);
  }
});

app.get('/api/meeting-checklist/party-names', authMiddleware, async (c) => {
  try {
    const { results } = await c.env.DB.prepare(`
      SELECT DISTINCT party_name as name, sales_person_name as salesPerson 
      FROM NEW_FMS 
      WHERE party_name != '' AND is_deleted = 0
      ORDER BY party_name ASC
    `).all();
    return c.json(results);
  } catch (err: any) {
    return c.json({ error: err.message }, 500);
  }
});

app.patch('/api/meeting-checklist/:id', authMiddleware, async (c) => {
  try {
    const id = c.req.param('id');
    const { checklist } = await c.req.json();
    const cl = checklist || {};
    const keys = Object.keys(cl);
    const completed = keys.filter((k) => cl[k]).length;

    await c.env.DB.prepare(`
      UPDATE Meeting_Checklist SET
        appointment_scheduled = ?,
        verify_client_location = ?,
        inform_staff = ?,
        car_arrangement = ?,
        reach_on_time = ?,
        questionnaire_sheet = ?,
        gift = ?,
        two_pens = ?,
        pad_tablet = ?,
        notepad_sticky_pad = ?,
        visiting_cards = ?,
        pppl_badge = ?,
        formal_attire = ?,
        review_customer_records = ?,
        present_company_profile = ?,
        understand_client_process = ?,
        discuss_fuel_usage = ?,
        ask_for_referrals = ?,
        click_photographs = ?,
        request_testimonial_feedback = ?,
        send_thank_you_email = ?,
        checklist_json = ?,
        completed_count = ?,
        total_count = ?,
        updated_at = datetime('now', 'localtime')
      WHERE id = ?
    `).bind(
      cl['Appointment scheduled through CRM'] ? 'TRUE' : 'FALSE',
      cl["Verify and obtain the client's location from CRM before travel"] ? 'TRUE' : 'FALSE',
      cl['Inform concerned staff via WhatsApp/Email about the visit'] ? 'TRUE' : 'FALSE',
      cl["Inform Varsha Ma'am one day before for car arrangement"] ? 'TRUE' : 'FALSE',
      cl['Reach the meeting location on time'] ? 'TRUE' : 'FALSE',
      cl['Questionnaire Sheet'] ? 'TRUE' : 'FALSE',
      cl['Gift (as per designation)'] ? 'TRUE' : 'FALSE',
      cl['2 Pens'] ? 'TRUE' : 'FALSE',
      cl['Pad/Tablet'] ? 'TRUE' : 'FALSE',
      cl['Notepad/Sticky Pad'] ? 'TRUE' : 'FALSE',
      cl['Visiting Cards'] ? 'TRUE' : 'FALSE',
      cl['PPPL Badge'] ? 'TRUE' : 'FALSE',
      cl['Formal Attire'] ? 'TRUE' : 'FALSE',
      cl['Review customer records before meeting'] ? 'TRUE' : 'FALSE',
      cl['Present company profile/System/Sales Deck'] ? 'TRUE' : 'FALSE',
      cl["Understand client's process"] ? 'TRUE' : 'FALSE',
      cl['Discuss usage of our fuel in their process'] ? 'TRUE' : 'FALSE',
      cl['Ask for referrals'] ? 'TRUE' : 'FALSE',
      cl['Click photographs'] ? 'TRUE' : 'FALSE',
      cl['Request testimonial/feedback'] ? 'TRUE' : 'FALSE',
      cl['Send thank-you email with photo attachment'] ? 'TRUE' : 'FALSE',
      JSON.stringify(cl),
      completed,
      keys.length || 21,
      id
    ).run();

    return c.json({ success: true });
  } catch (err: any) {
    return c.json({ error: err.message }, 500);
  }
});

// -------------------------------------------------------------
// 10. File & Image Upload (Cloudinary & Google Drive Support)
// -------------------------------------------------------------
app.post('/api/upload', authMiddleware, async (c) => {
  try {
    const body = await c.req.parseBody();
    const file = body['file'] as File;

    if (!file) {
      return c.json({ error: 'No file uploaded' }, 400);
    }

    const cloudName = c.env.CLOUDINARY_CLOUD_NAME;
    const uploadPreset = c.env.CLOUDINARY_UPLOAD_PRESET || 'crm_preset';

    if (cloudName) {
      try {
        const formData = new FormData();
        formData.append('file', file);
        formData.append('upload_preset', uploadPreset);

        const cloudinaryUrl = `https://api.cloudinary.com/v1_1/${cloudName}/auto/upload`;
        const res = await fetch(cloudinaryUrl, {
          method: 'POST',
          body: formData,
        });

        if (!res.ok) {
          const errText = await res.text();
          console.error('Cloudinary upload error:', errText);
          throw new Error(`Cloudinary upload failed: ${res.statusText}`);
        }

        const data: any = await res.json();
        return c.json({
          id: data.public_id || `cloud-${Date.now()}`,
          name: file.name,
          webViewLink: data.secure_url || data.url,
          url: data.secure_url || data.url,
        });
      } catch (cloudErr: any) {
        console.error('Cloudinary attempt failed, fallback to drive:', cloudErr.message);
      }
    }

    return c.json({ error: 'File upload destination (Cloudinary / Drive) not configured' }, 500);
  } catch (err: any) {
    return c.json({ error: err.message }, 500);
  }
});

// -------------------------------------------------------------
// 9. Maytapi WhatsApp Notification Helpers & API Routes
// -------------------------------------------------------------
async function sendMaytapiMessage(env: Env, toNumber: string, text: string, config: any) {
  try {
    if (!config?.product_id || !config?.phone_id || !config?.api_token) {
      return { success: false, error: 'Maytapi credentials missing' };
    }
    
    // Clean phone number: remove non-digits
    let cleanPhone = String(toNumber || '').replace(/\D/g, '');
    if (!cleanPhone || cleanPhone.length < 10) {
      return { success: false, error: 'Invalid phone number format' };
    }
    
    // If 10 digits (standard Indian number), prefix with '91'
    if (cleanPhone.length === 10) {
      cleanPhone = '91' + cleanPhone;
    }
    
    const url = `https://api.maytapi.com/api/${config.product_id}/${config.phone_id}/sendMessage`;
    
    const res = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-maytapi-key': config.api_token,
      },
      body: JSON.stringify({
        to_number: cleanPhone,
        type: 'text',
        message: text,
      }),
    });
    
    const result: any = await res.json().catch(() => null);
    if (!res.ok || (result && result.success === false)) {
      return { success: false, error: result?.message || result?.error || `HTTP ${res.status}` };
    }
    return { success: true, data: result };
  } catch (err: any) {
    console.error('Failed to send Maytapi WhatsApp message to', toNumber, err);
    return { success: false, error: err.message };
  }
}

async function triggerMeetingScheduledWhatsappNotification(env: Env, params: {
  lead_id: string;
  party_name: string;
  contact_person: string;
  mobile: string;
  address: string;
  meeting_date: string;
  sales_person: string;
}) {
  try {
    const row: any = await env.DB.prepare(`
      SELECT value FROM System_Settings WHERE key = 'maytapi_config'
    `).first();

    if (!row?.value) return;
    const config = JSON.parse(row.value);
    if (!config?.is_enabled || !config?.product_id || !config?.phone_id || !config?.api_token) return;

    let template = config.meeting_template || `🔔 **MEETING SCHEDULED REMINDER**

Dear **$(Sales Person Name)** 👋,

This is a friendly reminder that your **scheduled customer meeting** is planned for **Today**.

📅 **Meeting Date:** $(Meeting Date)
🆔 **Lead ID:** $(Id)
🏢 **Party Name:** $(Party Name)
👤 **Contact Person:** $(Person Name)
📞 **Mobile No.:** $(Mobile No. )
📍 **Address:** $(Address)

⚡ Please attend the meeting as scheduled and update the meeting outcome in the CRM after completion.

🙏 **Best Regards,**
🏢 **Piramal Petroleum Pvt. Ltd.`;

    const message = template
      .replace(/\$\(\s*Sales Person Name\s*\)|\$\(\s*Sales Person\s*\)|\$\(\s*sales_person\s*\)|{sales_person}|{salesPerson}/gi, params.sales_person || '')
      .replace(/\$\(\s*Id\s*\)|\$\(\s*Lead ID\s*\)|\$\(\s*lead_id\s*\)|{lead_id}|{id}/gi, params.lead_id || '')
      .replace(/\$\(\s*Party Name\s*\)|\$\(\s*party_name\s*\)|\$\(\s*Company Name\s*\)|{party_name}|{company_name}/gi, params.party_name || '')
      .replace(/\$\(\s*Person Name\s*\)|\$\(\s*Contact Person\s*\)|{contact_person}|{person_name}/gi, params.contact_person || '')
      .replace(/\$\(\s*Mobile No\.\s*\)|\$\(\s*Mobile No\s*\)|\$\(\s*Mobile\s*\)|\$\(\s*mobile\s*\)|{mobile}|{phone}/gi, params.mobile || '')
      .replace(/\$\(\s*Address\s*\)|\$\(\s*address\s*\)|{address}/gi, params.address || '-')
      .replace(/\$\(\s*Meeting Date\s*\)|\$\(\s*meeting_date\s*\)|{meeting_date}/gi, params.meeting_date || 'Today');

    const numbersToSend = new Set<string>();

    // 1. Sales person number lookup from Login table
    if (params.sales_person) {
      const spUser: any = await env.DB.prepare(`
        SELECT mobile FROM Login 
        WHERE LOWER(name) = ? OR LOWER(id) = ? OR LOWER(email) = ?
      `).bind(params.sales_person.toLowerCase(), params.sales_person.toLowerCase(), params.sales_person.toLowerCase()).first();

      if (spUser?.mobile) {
        numbersToSend.add(spUser.mobile);
      }
    }

    // 2. Extra Recipients (CC Numbers)
    if (Array.isArray(config.extra_recipients)) {
      for (const rec of config.extra_recipients) {
        if (rec.is_enabled && rec.phone) {
          numbersToSend.add(rec.phone);
        }
      }
    }

    const nowTimestamp = new Date().toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' });

    for (const num of numbersToSend) {
      const sendRes = await sendMaytapiMessage(env, num, message, config);
      
      try {
        const logId = `WL-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`;
        const logStatus = sendRes.success ? 'SENT' : 'FAILED';
        const responseJson = JSON.stringify(sendRes.data || sendRes.error || {});

        await env.DB.prepare(`
          INSERT INTO WhatsApp_Logs (
            id, mobile, timestamp, lead_id, party_name, reschedule_date, remark,
            stage, sales_person, approved_link, send_file, schedule, status, response_payload
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `).bind(
          logId,
          num,
          nowTimestamp,
          params.lead_id || '',
          params.party_name || '',
          params.meeting_date || 'Today',
          'Meeting Scheduled Notification',
          'MEETING',
          params.sales_person || '',
          '',
          '',
          'Immediate',
          logStatus,
          responseJson
        ).run();
      } catch (logErr: any) {
        console.error('Failed to write meeting WhatsApp log:', logErr.message);
      }
    }
  } catch (err) {
    console.error('Error in triggerMeetingScheduledWhatsappNotification:', err);
  }
}

async function triggerRescheduleWhatsappNotification(env: Env, params: {
  lead_id: string;
  party_name: string;
  contact_person: string;
  mobile: string;
  stage: string;
  reschedule_date: string;
  remarks: string;
  sales_person: string;
  sales_person_phone?: string;
  approved_link?: string;
  send_file?: string;
  schedule?: string;
}) {
  try {
    const row: any = await env.DB.prepare(`
      SELECT value FROM System_Settings WHERE key = 'maytapi_config'
    `).first();

    if (!row?.value) return;
    const config = JSON.parse(row.value);
    if (!config?.is_enabled || !config?.product_id || !config?.phone_id || !config?.api_token) return;

    let template = config.reschedule_template || `🔔 RESCHEDULED FOLLOW-UP REMINDER

Dear $(Sales Person) 👋,

This is a reminder that the follow-up date for the below lead is scheduled for **$(Reschedule Date)**.

🆔 Lead ID: $(Id)
🏢 Party Name: $(Party Name)
📅 Reschedule Date: $(Reschedule Date)
📍 Current Stage: $(Stage)
📝 Remark: $(Remark)

⚡ Please contact the customer and update the latest status in the CRM.

🙏 Best Regards,
🏢 Piramal Petroleum Pvt. Ltd.`;

    const message = template
      .replace(/\$\(\s*Sales Person\s*\)|\$\(\s*sales_person\s*\)|{sales_person}|{salesPerson}/gi, params.sales_person || '')
      .replace(/\$\(\s*Id\s*\)|\$\(\s*Lead ID\s*\)|\$\(\s*lead_id\s*\)|{lead_id}|{id}/gi, params.lead_id || '')
      .replace(/\$\(\s*Party Name\s*\)|\$\(\s*party_name\s*\)|\$\(\s*Company Name\s*\)|{party_name}|{company_name}/gi, params.party_name || '')
      .replace(/\$\(\s*Stage\s*\)|\$\(\s*stage\s*\)|{stage}|{status}/gi, params.stage || '')
      .replace(/\$\(\s*Remark\s*\)|\$\(\s*Remarks\s*\)|\$\(\s*remark\s*\)|\$\(\s*Reason\s*\)|{remarks}|{remark}|{reason}/gi, params.remarks || '')
      .replace(/\$\(\s*Reschedule Date\s*\)|\$\(\s*reschedule_date\s*\)|\$\(\s*Follow Up Date\s*\)|{reschedule_date}|{followup_date}/gi, params.reschedule_date || 'Today')
      .replace(/\$\(\s*Person Name\s*\)|\$\(\s*Contact Person\s*\)|{contact_person}|{person_name}/gi, params.contact_person || '')
      .replace(/\$\(\s*Mobile No\s*\)|\$\(\s*Mobile\s*\)|\$\(\s*mobile\s*\)|{mobile}|{phone}/gi, params.mobile || '');

    const numbersToSend = new Set<string>();

    if (config.send_to_lead && params.mobile) {
      numbersToSend.add(params.mobile);
    }

    if (config.send_to_sales_person && params.sales_person_phone) {
      numbersToSend.add(params.sales_person_phone);
    }

    if (Array.isArray(config.extra_recipients)) {
      for (const rec of config.extra_recipients) {
        if (rec.is_enabled && rec.phone) {
          numbersToSend.add(rec.phone);
        }
      }
    }

    const nowTimestamp = new Date().toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' });

    for (const num of numbersToSend) {
      const sendRes = await sendMaytapiMessage(env, num, message, config);
      
      // Log to WhatsApp_Logs table
      try {
        const logId = `WL-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`;
        const logStatus = sendRes.success ? 'SENT' : 'FAILED';
        const responseJson = JSON.stringify(sendRes.data || sendRes.error || {});

        await env.DB.prepare(`
          INSERT INTO WhatsApp_Logs (
            id, mobile, timestamp, lead_id, party_name, reschedule_date, remark,
            stage, sales_person, approved_link, send_file, schedule, status, response_payload
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `).bind(
          logId,
          num,
          nowTimestamp,
          params.lead_id || '',
          params.party_name || '',
          params.reschedule_date || 'Today',
          params.remarks || '',
          params.stage || '',
          params.sales_person || '',
          params.approved_link || '',
          params.send_file || '',
          params.schedule || 'Immediate',
          logStatus,
          responseJson
        ).run();
      } catch (logErr: any) {
        console.error('Failed to write to WhatsApp_Logs table:', logErr.message);
      }
    }
  } catch (err) {
    console.error('Error in triggerRescheduleWhatsappNotification:', err);
  }
}

app.get('/api/settings/whatsapp', authMiddleware, async (c) => {
  try {
    const row: any = await c.env.DB.prepare(`
      SELECT value FROM System_Settings WHERE key = 'maytapi_config'
    `).first();

    if (!row?.value) {
      return c.json({
        is_enabled: false,
        product_id: '',
        phone_id: '',
        api_token: '',
        send_to_lead: true,
        send_to_sales_person: false,
        extra_recipients: [],
        meeting_template: `🔔 **MEETING SCHEDULED REMINDER**

Dear **$(Sales Person Name)** 👋,

This is a friendly reminder that your **scheduled customer meeting** is planned for **Today**.

📅 **Meeting Date:** $(Meeting Date)
🆔 **Lead ID:** $(Id)
🏢 **Party Name:** $(Party Name)
👤 **Contact Person:** $(Person Name)
📞 **Mobile No.:** $(Mobile No. )
📍 **Address:** $(Address)

⚡ Please attend the meeting as scheduled and update the meeting outcome in the CRM after completion.

🙏 **Best Regards,**
🏢 **Piramal Petroleum Pvt. Ltd.`,
        custom_template: `🔔 **ACTION REQUIRED / CRM UPDATE**

Dear $(Sales Person) 👋,

Lead **$(Id)** - **$(Party Name)** requires your attention in the CRM.

📍 Current Stage: $(Stage)
📝 Status / Remarks: $(Remark)

⚡ Please take necessary action and update the CRM records.

🙏 Best Regards,
🏢 Piramal Petroleum Pvt. Ltd.`,
        reschedule_template: `🔔 RESCHEDULED FOLLOW-UP REMINDER

Dear $(Sales Person) 👋,

This is a reminder that the follow-up date for the below lead is scheduled for **$(Reschedule Date)**.

🆔 Lead ID: $(Id)
🏢 Party Name: $(Party Name)
📅 Reschedule Date: $(Reschedule Date)
📍 Current Stage: $(Stage)
📝 Remark: $(Remark)

⚡ Please contact the customer and update the latest status in the CRM.

🙏 Best Regards,
🏢 Piramal Petroleum Pvt. Ltd.`,
      });
    }

    return c.json(JSON.parse(row.value));
  } catch (err: any) {
    return c.json({ error: err.message }, 500);
  }
});

app.post('/api/settings/whatsapp', authMiddleware, authorizeRoles('ADMIN', 'CRM'), async (c) => {
  try {
    const body = await c.req.json();
    const jsonStr = JSON.stringify(body);

    await c.env.DB.prepare(`
      INSERT OR REPLACE INTO System_Settings (key, value, updated_at)
      VALUES ('maytapi_config', ?, datetime('now', 'localtime'))
    `).bind(jsonStr).run();

    return c.json({ success: true, message: 'WhatsApp configuration saved successfully' });
  } catch (err: any) {
    return c.json({ error: err.message }, 500);
  }
});

const DEFAULT_PAGE_VISIBILITY = {
  reports: true,
  meetingChecklist: false,
  todoList: false,
  other: true,
  allLeads: true,
  lead: true,
  meeting: true,
  sample: true,
  tech: true,
  negotiation: true,
  order: true,
  closed: true,
};

app.get('/api/page-visibility', authMiddleware, async (c) => {
  try {
    const row = await c.env.DB.prepare(
      `SELECT value FROM System_Settings WHERE key = 'page_visibility'`
    ).first<{ value: string }>();

    if (!row?.value) {
      return c.json(DEFAULT_PAGE_VISIBILITY);
    }

    const parsed = JSON.parse(row.value);
    return c.json({ ...DEFAULT_PAGE_VISIBILITY, ...parsed });
  } catch (err: any) {
    return c.json(DEFAULT_PAGE_VISIBILITY);
  }
});

app.post('/api/page-visibility', authMiddleware, authorizeRoles('ADMIN'), async (c) => {
  try {
    const body = await c.req.json();
    const merged = { ...DEFAULT_PAGE_VISIBILITY, ...body };
    await c.env.DB.prepare(`
      INSERT OR REPLACE INTO System_Settings (key, value, updated_at)
      VALUES ('page_visibility', ?, datetime('now', 'localtime'))
    `).bind(JSON.stringify(merged)).run();

    return c.json({ success: true, visibility: merged });
  } catch (err: any) {
    return c.json({ error: err.message }, 500);
  }
});

app.post('/api/settings/whatsapp/test', authMiddleware, authorizeRoles('ADMIN', 'CRM'), async (c) => {
  try {
    const { phone, config, message } = await c.req.json();
    if (!phone) {
      return c.json({ error: 'Recipient phone number is required' }, 400);
    }

    const testMsg = message || `🔔 *Test Message from Piramal CRM*

Maytapi WhatsApp integration is connected and working successfully! 🎉

_Timestamp: ${new Date().toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' })}_`;

    const result = await sendMaytapiMessage(c.env, phone, testMsg, config);

    // Also log test message in WhatsApp_Logs
    try {
      const nowTimestamp = new Date().toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' });
      await c.env.DB.prepare(`
        INSERT INTO WhatsApp_Logs (
          id, mobile, timestamp, lead_id, party_name, reschedule_date, remark,
          stage, sales_person, approved_link, send_file, schedule, status, response_payload
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `).bind(
        `WL-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
        phone,
        nowTimestamp,
        'TEST-LEAD',
        'Test Party',
        'Today',
        'Manual Test Dispatch',
        'TEST',
        c.get('user')?.name || 'Admin',
        '',
        '',
        'Immediate',
        result.success ? 'SENT' : 'FAILED',
        JSON.stringify(result.data || result.error || {})
      ).run();
    } catch (e: any) {
      console.error('Test log write failed:', e.message);
    }

    if (!result.success) {
      return c.json({ error: result.error || 'Failed to send WhatsApp message via Maytapi' }, 400);
    }

    return c.json({ success: true, result: result.data });
  } catch (err: any) {
    return c.json({ error: err.message }, 500);
  }
});

// Automated Daily Scheduled WhatsApp Reminder Dispatcher
async function dispatchDailyScheduledWhatsappReminders(env: Bindings) {
  try {
    const now = new Date();
    const todayFormatted = formatDMY(now);
    const tomorrowFormatted = addDaysToDMY(1, now); // Date for tomorrow (1 day before the target reschedule date)

    const settingRow: any = await env.DB.prepare(`
      SELECT value FROM System_Settings WHERE key = 'maytapi_config'
    `).first();
    if (!settingRow?.value) {
      return { count: 0, message: 'Maytapi settings not configured' };
    }

    const config = JSON.parse(settingRow.value);
    if (!config?.is_enabled || !config?.product_id || !config?.phone_id || !config?.api_token) {
      return { count: 0, message: 'WhatsApp integration is disabled or incomplete' };
    }

    let rescheduleCount = 0;
    let meetingCount = 0;

    // 1. Reschedule Follow-up Reminders (Send 1 day before reschedule_date, i.e., target reschedule_date = Tomorrow)
    const { results: rescheduleLeads } = await env.DB.prepare(`
      SELECT * FROM NEW_FMS 
      WHERE (reschedule_date = ? OR followup_date = ?)
        AND (is_deleted = 0 OR is_deleted IS NULL)
        AND stage NOT IN ('CLOSED', 'ORDER')
    `).bind(tomorrowFormatted, tomorrowFormatted).all();

    if (Array.isArray(rescheduleLeads)) {
      for (const lead of rescheduleLeads as any[]) {
        // Prevent duplicate dispatch for same lead on same day
        const alreadySent: any = await env.DB.prepare(`
          SELECT id FROM WhatsApp_Logs 
          WHERE lead_id = ? AND timestamp LIKE ? AND stage != 'MEETING'
          LIMIT 1
        `).bind(lead.id, `${todayFormatted}%`).first();

        if (!alreadySent) {
          const targetRescheduleDate = lead.reschedule_date || lead.followup_date || tomorrowFormatted;
          await triggerRescheduleWhatsappNotification(env, {
            lead_id: lead.id,
            party_name: lead.party_name || lead.company_name || '',
            contact_person: lead.person_name || lead.contact_person || '',
            mobile: lead.mobile_no || lead.mobile || '',
            stage: lead.stage || 'FOLLOW_UP',
            reschedule_date: targetRescheduleDate,
            remarks: lead.last_remarks || lead.bullet_point_remarks || 'Rescheduled follow-up scheduled for tomorrow',
            sales_person: lead.sales_person_name || '',
            schedule: '1 Day Before Reminder',
          });
          rescheduleCount++;
        }
      }
    }

    // 2. Meeting Scheduled Reminders (meeting_planned_date = Today OR meeting_followup_date = Today)
    const { results: meetingLeads } = await env.DB.prepare(`
      SELECT * FROM NEW_FMS 
      WHERE (meeting_planned_date = ? OR meeting_followup_date = ?)
        AND (is_deleted = 0 OR is_deleted IS NULL)
        AND stage NOT IN ('CLOSED')
    `).bind(todayFormatted, todayFormatted).all();

    if (Array.isArray(meetingLeads)) {
      for (const lead of meetingLeads as any[]) {
        const alreadySent: any = await env.DB.prepare(`
          SELECT id FROM WhatsApp_Logs 
          WHERE lead_id = ? AND timestamp LIKE ? AND stage = 'MEETING'
          LIMIT 1
        `).bind(lead.id, `${todayFormatted}%`).first();

        if (!alreadySent) {
          await triggerMeetingScheduledWhatsappNotification(env, {
            lead_id: lead.id,
            party_name: lead.party_name || lead.company_name || '',
            contact_person: lead.person_name || lead.contact_person || '',
            mobile: lead.mobile_no || lead.mobile || '',
            address: lead.address || '',
            meeting_date: 'Today',
            sales_person: lead.sales_person_name || '',
          });
          meetingCount++;
        }
      }
    }

    return { success: true, rescheduleCount, meetingCount, date: todayFormatted };
  } catch (err: any) {
    console.error('Error in dispatchDailyScheduledWhatsappReminders:', err);
    return { error: err.message };
  }
}

app.post('/api/whatsapp/dispatch-today-reminders', authMiddleware, authorizeRoles('ADMIN', 'CRM'), async (c) => {
  try {
    const result = await dispatchDailyScheduledWhatsappReminders(c.env);
    return c.json(result);
  } catch (err: any) {
    return c.json({ error: err.message }, 500);
  }
});

app.get('/api/whatsapp-logs', authMiddleware, async (c) => {
  try {
    const leadId = c.req.query('lead_id');
    let query = `SELECT * FROM WhatsApp_Logs ORDER BY created_at DESC LIMIT 250`;
    let params: any[] = [];

    if (leadId) {
      query = `SELECT * FROM WhatsApp_Logs WHERE lead_id = ? ORDER BY created_at DESC LIMIT 100`;
      params = [leadId];
    }

    const { results } = await c.env.DB.prepare(query).bind(...params).all();
    return c.json(results || []);
  } catch (err: any) {
    return c.json({ error: err.message }, 500);
  }
});

app.delete('/api/whatsapp-logs/:id', authMiddleware, authorizeRoles('ADMIN', 'CRM'), async (c) => {
  try {
    const id = c.req.param('id');
    await c.env.DB.prepare(`DELETE FROM WhatsApp_Logs WHERE id = ?`).bind(id).run();
    return c.json({ success: true });
  } catch (err: any) {
    return c.json({ error: err.message }, 500);
  }
});

// Fallback to static assets
app.all('*', async (c) => {
  if (c.req.path.startsWith('/api/')) {
    return c.json({ error: `Route not found: ${c.req.method} ${c.req.path}` }, 404);
  }
  if (c.env.ASSETS) {
    return c.env.ASSETS.fetch(c.req.raw);
  }
  return c.json({ status: 'ok', message: 'CRM Worker API is running' });
});

export default {
  fetch: app.fetch,
  async scheduled(event: any, env: Bindings, ctx: any) {
    ctx.waitUntil(dispatchDailyScheduledWhatsappReminders(env));
  }
};
