import { clsx, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export function formatDateToDMY(dateInput: any): string {
  if (!dateInput) return '';
  
  const valStr = String(dateInput).trim();
  if (!valStr) return '';

  // Already DD/MM/YYYY?
  if (/^\d{2}\/\d{2}\/\d{4}$/.test(valStr)) {
    return valStr;
  }

  // If DD/MM/YYYY hh:mm:ss or similar, extraction:
  const dmyMatch = valStr.match(/^(\d{2})\/(\d{2})\/(\d{4})/);
  if (dmyMatch) {
    return `${dmyMatch[1]}/${dmyMatch[2]}/${dmyMatch[3]}`;
  }

  // If YYYY-MM-DD (but not full ISO string)
  if (valStr.length <= 10) {
    const ymdMatch = valStr.match(/^(\d{4})-(\d{2})-(\d{2})$/);
    if (ymdMatch) {
      return `${ymdMatch[3]}/${ymdMatch[2]}/${ymdMatch[1]}`;
    }
  }

  // Try parsing with Date object
  const date = new Date(valStr);
  if (!isNaN(date.getTime())) {
    const day = String(date.getDate()).padStart(2, '0');
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const year = date.getFullYear();
    return `${day}/${month}/${year}`;
  }

  return valStr;
}

export function addDaysToDMY(dateInput: any, days: number): string {
  let baseDate = new Date();
  if (dateInput) {
    const dmyMatch = String(dateInput).match(/^(\d{2})[/-](\d{2})[/-](\d{4})/);
    if (dmyMatch) {
      baseDate = new Date(Number(dmyMatch[3]), Number(dmyMatch[2]) - 1, Number(dmyMatch[1]));
    } else {
      const parsed = new Date(dateInput);
      if (!isNaN(parsed.getTime())) baseDate = parsed;
    }
  }
  const result = new Date(baseDate);
  result.setDate(result.getDate() + days);
  const day = String(result.getDate()).padStart(2, '0');
  const month = String(result.getMonth() + 1).padStart(2, '0');
  const year = result.getFullYear();
  return `${day}/${month}/${year}`;
}

export function formatDateToYMD(dateInput: any): string {
  if (!dateInput) return '';
  
  const valStr = String(dateInput).trim();
  if (!valStr) return '';

  // If it is in YYYY-MM-DD already
  if (/^\d{4}-\d{2}-\d{2}$/.test(valStr)) {
    return valStr;
  }

  // Parse DD/MM/YYYY
  const dmyMatch = valStr.match(/^(\d{2})\/(\d{2})\/(\d{4})/);
  if (dmyMatch) {
    return `${dmyMatch[3]}-${dmyMatch[2]}-${dmyMatch[1]}`;
  }

  const date = new Date(valStr);
  if (!isNaN(date.getTime())) {
    const day = String(date.getDate()).padStart(2, '0');
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const year = date.getFullYear();
    return `${year}-${month}-${day}`;
  }

  return '';
}

export function getEmbeddableUrl(url?: string): string {
  if (!url) return '';
  const match = url.match(/id=([a-zA-Z0-9_-]+)/);
  if (match && match[1]) {
    // lh3.googleusercontent.com/d/ID is generally unrestricted for rendering Drive images
    return `https://lh3.googleusercontent.com/d/${match[1]}`;
  }
  return url;
}

export function customDateSortFn(rowA: any, rowB: any, columnId: string) {
  const getMs = (val: any) => {
    if (!val) return 0;
    const str = String(val).trim();
    if (!str) return 0;
    
    // Match DD/MM/YYYY, optionally followed by time
    const dmyMatch = str.match(/^(\d{2})\/(\d{2})\/(\d{4})/);
    if (dmyMatch) {
      // Convert to YYYY-MM-DDT... for robust parsing
      const rest = str.substring(dmyMatch[0].length);
      const parsed = new Date(`${dmyMatch[3]}-${dmyMatch[2]}-${dmyMatch[1]}${rest}`);
      if (!isNaN(parsed.getTime())) return parsed.getTime();
    }
    
    const d = new Date(str);
    if (!isNaN(d.getTime())) return d.getTime();
    return 0;
  };

  const valA = rowA.getValue(columnId);
  const valB = rowB.getValue(columnId);
  
  const msA = getMs(valA);
  const msB = getMs(valB);
  
  if (msA === msB) return 0;
  return msA > msB ? 1 : -1;
}

export function customIdSortFn(rowA: any, rowB: any, columnId: string) {
  const a = String(rowA.getValue(columnId) || '');
  const b = String(rowB.getValue(columnId) || '');
  
  const numA = parseInt(a.split('-').pop() || '0', 10);
  const numB = parseInt(b.split('-').pop() || '0', 10);

  if (!isNaN(numA) && !isNaN(numB) && a.includes('-') && b.includes('-')) {
    return numA < numB ? -1 : numA > numB ? 1 : 0;
  }
  return a.localeCompare(b);
}

export function getLeadCurrentStage(lead: any): { label: string; key: string; color: string; bg: string; border: string } {
  if (!lead) return { label: 'Lead', key: 'lead', color: 'text-indigo-700', bg: 'bg-indigo-50', border: 'border-indigo-200' };

  // Explicit stage/status takes top priority
  const rawStatus = String(lead.status || lead.stage || '').trim().toUpperCase().replace(/[\s-]+/g, '_');

  if (lead.closed_at || rawStatus === 'CLOSED') {
    return { label: 'Lost Lead', key: 'closed', color: 'text-rose-700', bg: 'bg-rose-50', border: 'border-rose-200' };
  }
  if (rawStatus === 'ORDER' || (lead.order_status && String(lead.order_status).toLowerCase().trim() === 'recieved')) {
    return { label: 'Order Won', key: 'order', color: 'text-emerald-700', bg: 'bg-emerald-50', border: 'border-emerald-200' };
  }
  if (rawStatus === 'NEGOTIATION') {
    return { label: 'Negotiation', key: 'negotiation', color: 'text-violet-700', bg: 'bg-violet-50', border: 'border-violet-200' };
  }
  if (rawStatus === 'TECHNICAL_DISCUSSION' || rawStatus === 'TECH') {
    return { label: 'Tech Discussion', key: 'tech', color: 'text-cyan-700', bg: 'bg-cyan-50', border: 'border-cyan-200' };
  }
  if (rawStatus === 'SAMPLE') {
    return { label: 'Sample', key: 'sample', color: 'text-amber-700', bg: 'bg-amber-50', border: 'border-amber-200' };
  }
  if (rawStatus === 'MEETING') {
    return { label: 'Meeting', key: 'meeting', color: 'text-blue-700', bg: 'bg-blue-50', border: 'border-blue-200' };
  }
  if (rawStatus === 'COLD') {
    return { label: 'Cold Lead', key: 'cold', color: 'text-slate-700', bg: 'bg-slate-50', border: 'border-slate-200' };
  }
  if (rawStatus === 'LEAD') {
    return { label: 'Lead', key: 'lead', color: 'text-indigo-700', bg: 'bg-indigo-50', border: 'border-indigo-200' };
  }

  // Fallback to planned/actual dates if status is not explicitly set
  if (lead.order_planned_date && !lead.order_actual_date) {
    return { label: 'Order', key: 'order', color: 'text-emerald-700', bg: 'bg-emerald-50', border: 'border-emerald-200' };
  }
  if (lead.negotiation_planned_date && !lead.negotiation_actual_date) {
    return { label: 'Negotiation', key: 'negotiation', color: 'text-violet-700', bg: 'bg-violet-50', border: 'border-violet-200' };
  }
  if (lead.tech_planned_date && !lead.tech_actual_date) {
    return { label: 'Tech Discussion', key: 'tech', color: 'text-cyan-700', bg: 'bg-cyan-50', border: 'border-cyan-200' };
  }
  if (lead.sample_planned_date && !lead.sample_actual_date) {
    return { label: 'Sample', key: 'sample', color: 'text-amber-700', bg: 'bg-amber-50', border: 'border-amber-200' };
  }
  if (lead.meeting_planned_date && !lead.meeting_actual_date) {
    return { label: 'Meeting', key: 'meeting', color: 'text-blue-700', bg: 'bg-blue-50', border: 'border-blue-200' };
  }
  return { label: 'Lead', key: 'lead', color: 'text-indigo-700', bg: 'bg-indigo-50', border: 'border-indigo-200' };
}

export function normalizeSalesPersonName(nameInput: any): string {
  if (!nameInput) return 'Unassigned';
  const name = String(nameInput).trim();
  if (!name) return 'Unassigned';
  if (name.toUpperCase() === 'ADMIN') return 'Admin';
  // Standardize title casing (e.g. "JOHN DOE" or "john doe" -> "John Doe")
  return name.replace(/\w\S*/g, (txt) => txt.charAt(0).toUpperCase() + txt.substring(1).toLowerCase());
}

