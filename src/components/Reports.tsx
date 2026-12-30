import { useState, useEffect, useMemo } from 'react';
import { createPortal } from 'react-dom';
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer,
  Cell,
  Legend
} from 'recharts';
import { formatDateToDMY, getEmbeddableUrl, normalizeSalesPersonName } from '../lib/utils';
import { Avatar, AvatarFallback, AvatarImage } from './ui/avatar';
import { 
  Download, 
  Filter, 
  FileSpreadsheet, 
  FileText, 
  Share2,
  Table as TableIcon,
  Calendar,
  X,
  RefreshCw
} from 'lucide-react';
import { useApi } from '../lib/api';
import { safeGetItem, safeSetItem } from '../lib/storage';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from './ui/card';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Label } from './ui/label';
import { 
  Select, 
  SelectContent, 
  SelectItem, 
  SelectTrigger, 
  SelectValue 
} from './ui/select';
import { Badge } from './ui/badge';
import { useGlobalFilter } from '../hooks/useGlobalFilter';
import { SearchableSelect } from './ui/searchable-select';

const COLORS = ['#6366f1', '#a855f7', '#ec4899', '#f43f5e', '#f59e0b', '#10b981', '#3b82f6'];

export default function Reports() {
  const { request, loading } = useApi();
  const [leads, setLeads] = useState<any[]>([]);
  const { salesPerson: selectedSalesPerson, setSalesPerson: setSelectedSalesPerson } = useGlobalFilter();
  const [avatars, setAvatars] = useState<Record<string, string>>({});
  const [isExportDialogOpen, setIsExportDialogOpen] = useState(false);
  const [exportDateFrom, setExportDateFrom] = useState('');
  const [exportDateTo, setExportDateTo] = useState('');
  const [datePreset, setDatePreset] = useState<string>('ALL');
  const [fromDate, setFromDate] = useState<string>('');
  const [toDate, setToDate] = useState<string>('');
  const [showFilters, setShowFilters] = useState<boolean>(false);
  const [filterMonth, setFilterMonth] = useState<string>(String(new Date().getMonth()));
  const [filterYear, setFilterYear] = useState<string>(String(new Date().getFullYear()));
  const [isSyncing, setIsSyncing] = useState<boolean>(false);

  const updateMonthWiseDates = (month: string, year: string) => {
    const m = parseInt(month, 10);
    const y = parseInt(year, 10);
    const firstDayStr = `${y}-${String(m + 1).padStart(2, '0')}-01`;
    const lastDay = new Date(y, m + 1, 0).getDate();
    const lastDayStr = `${y}-${String(m + 1).padStart(2, '0')}-${String(lastDay).padStart(2, '0')}`;
    setFromDate(firstDayStr);
    setToDate(lastDayStr);
  };

  const handlePresetChange = (preset: string) => {
    setDatePreset(preset);
    const today = new Date();
    
    if (preset === 'ALL') {
      setFromDate('');
      setToDate('');
    } else if (preset === 'THIS_MONTH') {
      const firstDay = new Date(today.getFullYear(), today.getMonth(), 1);
      const lastDay = new Date(today.getFullYear(), today.getMonth() + 1, 0);
      setFromDate(firstDay.toISOString().split('T')[0]);
      setToDate(lastDay.toISOString().split('T')[0]);
    } else if (preset === 'LAST_MONTH') {
      const firstDay = new Date(today.getFullYear(), today.getMonth() - 1, 1);
      const lastDay = new Date(today.getFullYear(), today.getMonth(), 0);
      setFromDate(firstDay.toISOString().split('T')[0]);
      setToDate(lastDay.toISOString().split('T')[0]);
    } else if (preset === 'LAST_30_DAYS') {
      const past30 = new Date();
      past30.setDate(today.getDate() - 30);
      setFromDate(past30.toISOString().split('T')[0]);
      setToDate(today.toISOString().split('T')[0]);
    } else if (preset === 'LAST_90_DAYS') {
      const past90 = new Date();
      past90.setDate(today.getDate() - 90);
      setFromDate(past90.toISOString().split('T')[0]);
      setToDate(today.toISOString().split('T')[0]);
    } else if (preset === 'MONTH_WISE') {
      updateMonthWiseDates(filterMonth, filterYear);
    }
  };

  const handleExportWithDates = () => {
    if (!leads || leads.length === 0) {
      import('sonner').then(({ toast }) => toast.error('No data available to export'));
      return;
    }

    // Filter leads by date range if dates are provided
    let filtered = leads;
    const dateFrom = exportDateFrom ? new Date(exportDateFrom) : null;
    const dateTo = exportDateTo ? new Date(exportDateTo) : null;

    if (dateFrom || dateTo) {
      filtered = leads.filter(lead => {
        const rawDate = lead.created_at || lead['Timestamp'] || lead.lead_actual_date || '';
        if (!rawDate) return !dateFrom; // include if no date and no from filter
        const leadDate = new Date(rawDate);
        if (isNaN(leadDate.getTime())) return true; // include if date unparseable
        if (dateFrom && leadDate < dateFrom) return false;
        if (dateTo) {
          // Make dateTo inclusive of the full day
          const toEnd = new Date(dateTo);
          toEnd.setHours(23, 59, 59, 999);
          if (leadDate > toEnd) return false;
        }
        return true;
      });

      if (filtered.length === 0) {
        import('sonner').then(({ toast }) => toast.error('No leads found in the selected date range'));
        return;
      }
    }

    // Extract all unique headers
    const headers = Array.from(new Set(filtered.flatMap(Object.keys)));
    
    // Create CSV content
    const csvContent = [
      headers.join(','),
      ...filtered.map(lead => 
        headers.map(header => {
          let cell = lead[header] === null || lead[header] === undefined ? '' : String(lead[header]);
          if (cell.includes(',') || cell.includes('"') || cell.includes('\n')) {
            cell = `"${cell.replace(/"/g, '""')}"`;
          }
          return cell;
        }).join(',')
      )
    ].join('\n');

    const fromStr = exportDateFrom ? exportDateFrom.replace(/-/g, '') : 'ALL';
    const toStr = exportDateTo ? exportDateTo.replace(/-/g, '') : 'ALL';
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    link.setAttribute('href', url);
    link.setAttribute('download', `CRM_Export_${fromStr}_to_${toStr}.csv`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    
    setIsExportDialogOpen(false);
    import('sonner').then(({ toast }) => toast.success(`Exported ${filtered.length} records successfully`));
  };

  useEffect(() => {
    async function loadData(force = false) {
      try {
        setIsSyncing(true);
        const url = force ? '/api/leads?force=true' : '/api/leads';
        const data = await request(url, { silent: !force });
        if (data && Array.isArray(data)) {
          setLeads(data);
          safeSetItem('crm_leads_cache', JSON.stringify(data));
        }
      } catch (err) {
        console.error('Failed to load report data:', err);
      } finally {
        setIsSyncing(false);
      }
    }
    async function loadAvatars() {
      try {
        const data = await request('/api/users/avatars');
        if (data && Array.isArray(data)) {
          const map: Record<string, string> = {};
          data.forEach(u => {
            if (u.name) map[u.name.toLowerCase().trim()] = u.profile_url;
          });
          setAvatars(map);
        }
      } catch (err) {}
    }
    const cached = safeGetItem('crm_leads_cache');
    if (cached) {
      try { setLeads(JSON.parse(cached)); } catch(e) {}
    }
    loadData();
    loadAvatars();

    const handleSync = (e: any) => {
      if (e.detail && Array.isArray(e.detail)) {
        setLeads(e.detail);
      }
    };
    const handleRefresh = () => {
      loadData(true);
    };

    window.addEventListener('crm_leads_updated', handleSync);
    window.addEventListener('crm_leads_refresh', handleRefresh);
    return () => {
      window.removeEventListener('crm_leads_updated', handleSync);
      window.removeEventListener('crm_leads_refresh', handleRefresh);
    };
  }, []);

  const salesPersonsList = useMemo(() => {
    const map = new Map<string, string>();
    leads.forEach(l => {
      const rawName = l.sales_person_name || l['Sales Person Name'] || l.sales_person || l.owner_id || 'Unassigned';
      if (rawName) {
        const name = normalizeSalesPersonName(rawName);
        map.set(name.toLowerCase(), name);
      }
    });
    return Array.from(map.values()).sort();
  }, [leads]);

  const filteredLeads = useMemo(() => {
    return leads.filter(l => {
      // 1. Sales Person filter
      if (selectedSalesPerson && selectedSalesPerson !== 'ALL') {
        const rawName = l.sales_person_name || l['Sales Person Name'] || l.sales_person || l.owner_id || 'Unassigned';
        const spName = normalizeSalesPersonName(rawName).toLowerCase().trim();
        if (spName !== selectedSalesPerson.toLowerCase().trim()) return false;
      }

      // 2. Date range filter
      const rawDate = l.created_at || l['Timestamp'] || '';
      if (rawDate) {
        const leadDate = new Date(rawDate);
        if (!isNaN(leadDate.getTime())) {
          if (fromDate) {
            const start = new Date(fromDate);
            start.setHours(0, 0, 0, 0);
            if (leadDate < start) return false;
          }
          if (toDate) {
            const end = new Date(toDate);
            end.setHours(23, 59, 59, 999);
            if (leadDate > end) return false;
          }
        }
      }
      return true;
    });
  }, [leads, selectedSalesPerson, fromDate, toDate]);

  const leadStats = useMemo(() => {
    const groups: Record<string, any> = {};
    const isWon = (l: any) => l.order_status && String(l.order_status).toLowerCase().trim() === 'recieved';
    
    filteredLeads.forEach((l: any) => {
      const rawName = l.sales_person_name || l['Sales Person Name'] || l.sales_person || l.owner_id || 'Unassigned';
      const name = normalizeSalesPersonName(rawName);
      const key = name.toLowerCase();

      if (!groups[key]) {
        groups[key] = { name, leads: 0, conversions: 0, value: 0 };
      }
      groups[key].leads++;
      if (isWon(l)) {
        groups[key].conversions++;
        groups[key].value += Number(l.expected_value || 0);
      }
    });

    return Object.values(groups).sort((a: any, b: any) => b.leads - a.leads);
  }, [filteredLeads]);

  const dashboardMetrics = useMemo(() => {
    let inHand = 0;
    let quotationShared = 0;
    let meetingDone = 0;
    let rateShared = 0;
    let negotiation = 0;
    let orderReceived = 0;

    const getLeadStage = (lead: any) => {
      if (lead.closed_at || String(lead.status || '').toUpperCase() === 'CLOSED') return 'closed';
      if (lead.order_planned_date && !lead.order_actual_date) return 'order';
      if (lead.negotiation_planned_date && !lead.negotiation_actual_date) return 'negotiation';
      if (lead.tech_planned_date && !lead.tech_actual_date) return 'tech';
      if (lead.sample_planned_date && !lead.sample_actual_date) return 'sample';
      if (lead.meeting_planned_date && !lead.meeting_actual_date) return 'meeting';
      if (lead.lead_planned_date && !lead.lead_actual_date) return 'lead';
      return 'cold';
    };

    filteredLeads.forEach((l: any) => {
      const stage = getLeadStage(l);
      
      // Active Leads in hand (not closed)
      if (stage !== 'closed') {
        inHand++;
      }
      
      // Quotation shared (has quotation url or stage is negotiation/order)
      if (l.quotation_url || l.negotiation_status?.toLowerCase().includes('quotation') || stage === 'negotiation' || stage === 'order') {
        quotationShared++;
      }

      // Meeting Done (has actual date or stage passed meeting)
      if (l.meeting_actual_date || stage === 'meeting' || stage === 'tech' || stage === 'sample' || stage === 'negotiation' || stage === 'order') {
        meetingDone++;
      }

      // Rate Shared (has final price)
      if (l.final_price) {
        rateShared++;
      }

      // Negotiation Stage
      if (stage === 'negotiation') {
        negotiation++;
      }

      // Order Received = WON (order_status === 'Recieved')
      if (l.order_status && String(l.order_status).toLowerCase().trim() === 'recieved') {
        orderReceived++;
      }
    });

    return { inHand, quotationShared, meetingDone, rateShared, negotiation, orderReceived };
  }, [filteredLeads]);


  return (
    <>
      <div className="space-y-4 animate-in zoom-in-95 duration-500 pb-6 lg:pb-0">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="text-lg lg:text-xl font-heading font-semibold text-slate-900 tracking-tight">Lead Reports</h1>
            {isSyncing && (
              <div className="flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-emerald-50 border border-emerald-100 text-emerald-600 text-[10px] font-sans font-bold uppercase tracking-wider animate-pulse">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-600 animate-ping" />
                Syncing
              </div>
            )}
          </div>
          <p className="text-slate-500 font-sans text-[11px] mt-0.5">Detailed statistics on lead conversion and performance.</p>
        </div>
        <div className="flex flex-row items-center gap-1.5 w-full sm:w-auto">
          <div className="flex-1 sm:w-60 z-[60] relative">
            <SearchableSelect 
              value={selectedSalesPerson} 
              onValueChange={setSelectedSalesPerson}
              options={salesPersonsList}
              allLabel="All Sales Persons"
            />
          </div>
          <Button 
            variant={showFilters ? "default" : "outline"}
            onClick={() => setShowFilters(!showFilters)}
            className={`h-9 px-3 shadow-sm rounded-xl flex items-center justify-center gap-1.5 transition-all shrink-0 ${
              showFilters 
                ? 'bg-emerald-50 border-emerald-300 text-emerald-600 hover:bg-emerald-100'
                : 'bg-white border-border text-slate-500 hover:text-slate-900'
            }`}
          >
            <Filter size={15} />
            <span className="hidden sm:inline text-xs font-semibold">Filters</span>
          </Button>
          <Button 
            variant="outline" 
            size="icon" 
            className="bg-white border-border text-slate-600 hover:text-slate-900 shadow-sm shrink-0 h-9 w-9 rounded-xl"
            onClick={() => {
              window.dispatchEvent(new CustomEvent('crm_leads_refresh'));
            }}
            disabled={isSyncing}
            title="Manual Refresh"
          >
            <RefreshCw size={16} className={isSyncing ? "animate-spin text-emerald-500" : ""} />
          </Button>
          <Button 
            onClick={() => setIsExportDialogOpen(true)}
            className="bg-emerald-600 hover:bg-emerald-700 text-white border-0 shadow-md shadow-emerald-500/20 text-[10px] font-heading font-medium uppercase tracking-wider h-9 px-4 rounded-xl shrink-0 gap-1.5"
          >
            <Calendar size={14} /> Export with Date
          </Button>
        </div>
      </div>

      {showFilters && (
        <div className="bg-white border border-slate-300/85 rounded-xl p-3 sm:p-4 grid grid-cols-1 sm:grid-cols-3 gap-3 animate-in slide-in-from-top-4 duration-300 shadow-sm">
          <div className="space-y-1">
            <Label className="text-[10px] font-bold text-slate-500 uppercase tracking-widest font-heading">Date Range Preset</Label>
            <Select value={datePreset} onValueChange={handlePresetChange}>
              <SelectTrigger className="bg-white border-border text-slate-900 h-9 rounded-xl shadow-sm focus:ring-emerald-500/20 font-sans text-xs">
                <SelectValue placeholder="Select Preset" />
              </SelectTrigger>
              <SelectContent className="bg-white">
                <SelectItem value="ALL">All Time</SelectItem>
                <SelectItem value="THIS_MONTH">This Month</SelectItem>
                <SelectItem value="LAST_MONTH">Last Month</SelectItem>
                <SelectItem value="LAST_30_DAYS">Last 30 Days</SelectItem>
                <SelectItem value="LAST_90_DAYS">Last 90 Days</SelectItem>
                <SelectItem value="MONTH_WISE">Month-wise Filter</SelectItem>
                <SelectItem value="CUSTOM">Custom Range</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {datePreset === 'MONTH_WISE' ? (
            <>
              <div className="space-y-1.5">
                <Label className="text-[10px] font-bold text-slate-500 uppercase tracking-widest font-heading">Select Month</Label>
                <Select 
                  value={filterMonth} 
                  onValueChange={(val) => {
                    setFilterMonth(val);
                    updateMonthWiseDates(val, filterYear);
                  }}
                >
                  <SelectTrigger className="bg-white border-border text-slate-900 h-10 rounded-xl shadow-sm focus:ring-indigo-500/20 font-sans text-xs">
                    <SelectValue placeholder="Select Month" />
                  </SelectTrigger>
                  <SelectContent className="bg-white">
                    <SelectItem value="0">January</SelectItem>
                    <SelectItem value="1">February</SelectItem>
                    <SelectItem value="2">March</SelectItem>
                    <SelectItem value="3">April</SelectItem>
                    <SelectItem value="4">May</SelectItem>
                    <SelectItem value="5">June</SelectItem>
                    <SelectItem value="6">July</SelectItem>
                    <SelectItem value="7">August</SelectItem>
                    <SelectItem value="8">September</SelectItem>
                    <SelectItem value="9">October</SelectItem>
                    <SelectItem value="10">November</SelectItem>
                    <SelectItem value="11">December</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1.5">
                <Label className="text-[10px] font-bold text-slate-500 uppercase tracking-widest font-heading">Select Year</Label>
                <Select 
                  value={filterYear} 
                  onValueChange={(val) => {
                    setFilterYear(val);
                    updateMonthWiseDates(filterMonth, val);
                  }}
                >
                  <SelectTrigger className="bg-white border-border text-slate-900 h-10 rounded-xl shadow-sm focus:ring-indigo-500/20 font-sans text-xs">
                    <SelectValue placeholder="Select Year" />
                  </SelectTrigger>
                  <SelectContent className="bg-white">
                    {Array.from({ length: new Date().getFullYear() - 2024 + 2 }, (_, i) => String(2024 + i)).map(y => (
                      <SelectItem key={y} value={y}>{y}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </>
          ) : (
            <>
              <div className="space-y-1.5">
                <Label className="text-[10px] font-bold text-slate-500 uppercase tracking-widest font-heading">From Date</Label>
                <Input 
                  type="date"
                  value={fromDate}
                  onChange={(e) => {
                    setFromDate(e.target.value);
                    setDatePreset('CUSTOM');
                  }}
                  className="bg-white border-border text-slate-900 h-10 rounded-xl shadow-sm focus-visible:ring-indigo-500/20 font-sans text-xs"
                />
              </div>

              <div className="space-y-1.5">
                <Label className="text-[10px] font-bold text-slate-500 uppercase tracking-widest font-heading">To Date</Label>
                <Input 
                  type="date"
                  value={toDate}
                  onChange={(e) => {
                    setToDate(e.target.value);
                    setDatePreset('CUSTOM');
                  }}
                  className="bg-white border-border text-slate-900 h-10 rounded-xl shadow-sm focus-visible:ring-indigo-500/20 font-sans text-xs"
                />
              </div>
            </>
          )}
        </div>
      )}

        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
          {[
            { label: 'Leads In Hand', value: dashboardMetrics.inHand, bg: 'from-white to-emerald-50/70', border: 'border-emerald-200/80', accent: 'from-emerald-400 to-teal-500', sub: 'text-emerald-700', shadow: 'hover:shadow-emerald-500/10' },
            { label: 'Meeting Done', value: dashboardMetrics.meetingDone, bg: 'from-white to-sky-50/70', border: 'border-sky-200/80', accent: 'from-sky-400 to-blue-500', sub: 'text-sky-700', shadow: 'hover:shadow-sky-500/10' },
            { label: 'Rate Shared', value: dashboardMetrics.rateShared, bg: 'from-white to-teal-50/70', border: 'border-teal-200/80', accent: 'from-teal-400 to-cyan-500', sub: 'text-teal-700', shadow: 'hover:shadow-teal-500/10' },
            { label: 'Quotation Shared', value: dashboardMetrics.quotationShared, bg: 'from-white to-amber-50/70', border: 'border-amber-200/80', accent: 'from-amber-400 to-orange-400', sub: 'text-amber-700', shadow: 'hover:shadow-amber-500/10' },
            { label: 'Negotiation', value: dashboardMetrics.negotiation, bg: 'from-white to-violet-50/70', border: 'border-violet-200/80', accent: 'from-violet-400 to-purple-500', sub: 'text-violet-700', shadow: 'hover:shadow-violet-500/10' },
            { label: 'Order Received', value: dashboardMetrics.orderReceived, bg: 'from-white to-rose-50/70', border: 'border-rose-200/80', accent: 'from-rose-400 to-pink-500', sub: 'text-rose-700', shadow: 'hover:shadow-rose-500/10' }
          ].map((stat, i) => (
            <Card key={i} className={`relative overflow-hidden bg-gradient-to-b ${stat.bg} border ${stat.border} shadow-sm rounded-xl group transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md ${stat.shadow}`}>
              <div className={`h-[3px] w-full bg-gradient-to-r ${stat.accent}`} />
              <CardContent className="px-3 py-2.5 flex flex-col justify-center items-center text-center relative z-10">
                <span className="text-2xl md:text-3xl font-heading font-extrabold tracking-tight leading-none text-slate-900">{stat.value}</span>
                <span className={`text-[10px] uppercase font-bold tracking-wider leading-tight mt-1.5 ${stat.sub}`}>{stat.label}</span>
              </CardContent>
            </Card>
          ))}
        </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <Card className="lg:col-span-2 bg-white border-border shadow-sm">
          <CardHeader className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 pb-2">
            <div>
               <CardTitle className="text-slate-900 font-heading text-xs font-semibold uppercase tracking-wider">Employee Performance</CardTitle>
               <CardDescription className="text-slate-500 font-sans text-[11px]">Total leads vs Converted deals by sales rep</CardDescription>
            </div>
            <Select defaultValue="month">
               <SelectTrigger className="w-full sm:w-28 bg-slate-50 border-border text-slate-600 h-8 text-xs">
                  <SelectValue />
               </SelectTrigger>
               <SelectContent className="bg-white">
                  <SelectItem value="week">This Week</SelectItem>
                  <SelectItem value="month">This Month</SelectItem>
                  <SelectItem value="quarter">This Quarter</SelectItem>
               </SelectContent>
            </Select>
          </CardHeader>
          <CardContent className="h-60 sm:h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={leadStats} layout="vertical" margin={{ left: -10, right: 20 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" horizontal={false} />
                <XAxis type="number" stroke="#1e293b" fontSize={11} fontWeight={700} tickLine={false} axisLine={false} />
                <YAxis dataKey="name" type="category" stroke="#1e293b" fontSize={11} fontWeight={700} tickLine={false} axisLine={false} width={100} />
                <Tooltip 
                  contentStyle={{ backgroundColor: '#fff', border: '1px solid #1e293b', borderRadius: '8px', fontSize: '12px', fontWeight: 'bold' }}
                />
                <Legend iconType="circle" wrapperStyle={{ fontSize: '10px', paddingTop: '10px' }} />
                <Bar dataKey="leads" name="Total Leads" fill="#059669" radius={[0, 4, 4, 0]} barSize={16} />
                <Bar dataKey="conversions" name="Conversions" fill="#0d9488" radius={[0, 4, 4, 0]} barSize={16} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <div className="space-y-4">
            <Card className="bg-white border-border shadow-sm">
              <CardHeader className="pb-2">
                 <CardTitle className="text-slate-900 font-heading text-xs font-semibold uppercase tracking-wider">Quick Summary</CardTitle>
              </CardHeader>
              <CardContent className="space-y-2.5 pt-0">
                 {[
                   { 
                     label: 'Avg. Conversion Rate', 
                     value: leadStats.length ? `${Math.round((leadStats.reduce((acc, curr) => acc + (curr.conversions/curr.leads), 0) / leadStats.length) * 100)}%` : '0%', 
                     change: 'Active', 
                     color: 'emerald' 
                   },
                   { 
                     label: 'Total Lead Value', 
                     value: `₹${leadStats.reduce((acc, curr) => acc + curr.value, 0).toLocaleString()}`, 
                     change: 'Net', 
                     color: 'teal' 
                   },
                   { 
                     label: 'Best Performer', 
                     value: leadStats[0]?.name || 'N/A', 
                     change: 'Top', 
                     color: 'amber',
                     isPerformer: true
                   },
                 ].map((item: any, i) => (
                    <div key={i} className="p-2.5 rounded-xl bg-slate-50/50 border border-slate-100 flex items-center justify-between">
                       <div>
                          <p className="text-[10px] font-heading uppercase font-bold text-slate-400 tracking-wider whitespace-nowrap mb-0.5">{item.label}</p>
                          <div className="flex items-center gap-2.5">
                            {item.isPerformer && item.value !== 'N/A' && (
                              <Avatar className="w-8 h-8 ring-2 ring-emerald-500/20 shadow-sm">
                                <AvatarImage src={getEmbeddableUrl(avatars[item.value.toLowerCase().trim()])} referrerPolicy="no-referrer" />
                                <AvatarFallback className="bg-emerald-100 text-emerald-700 font-bold text-xs">{item.value.charAt(0)}</AvatarFallback>
                              </Avatar>
                            )}
                            <p className="text-base font-sans font-semibold text-slate-900">{item.value}</p>
                          </div>
                       </div>
                       <Badge className={`bg-white border text-${item.color}-600 border-${item.color}-500/20 text-[10px] font-heading font-medium`}>{item.change}</Badge>
                    </div>
                 ))}
              </CardContent>
           </Card>

           <Card className="bg-gradient-to-br from-emerald-600 to-teal-700 border-none shadow-md text-white">
              <CardHeader className="pb-1.5">
                <CardTitle className="text-white flex items-center gap-2 font-heading text-xs font-semibold uppercase tracking-wider">
                   <Share2 size={14} /> Insights
                </CardTitle>
              </CardHeader>
              <CardContent>
                 <p className="text-xs text-emerald-50 leading-relaxed font-sans font-medium">
                    {leadStats.length > 0 
                      ? `${leadStats[0]?.name} is currently leads with ${leadStats[0]?.leads} prospects. Focus on following up with technical discussions to move them to the next stage.`
                      : 'Add more lead data to generate automated performance insights and conversion recommendations.'}
                 </p>
              </CardContent>
           </Card>
        </div>
      </div>

      <Card className="bg-white border-border shadow-sm overflow-hidden">
        <CardHeader className="py-3">
           <CardTitle className="text-slate-900 font-heading text-xs font-semibold uppercase tracking-wider flex items-center gap-2">
              <TableIcon size={16} className="text-emerald-600" /> Tabular Performance Report
           </CardTitle>
        </CardHeader>
        <CardContent className="p-0">
           <div className="overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead className="bg-slate-50 text-slate-400 font-heading uppercase text-[10px] font-bold tracking-widest border-y border-slate-100">
                   <tr>
                      <th className="px-4 py-2.5">Sales Representative</th>
                      <th className="px-4 py-2.5">Leads</th>
                      <th className="px-4 py-2.5">Won</th>
                      <th className="px-4 py-2.5">Lead Value</th>
                      <th className="px-4 py-2.5">Rate</th>
                   </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                   {leadStats.map((row, i) => (
                     <tr key={i} className="hover:bg-slate-50/50 transition-colors">
                        <td className="px-4 py-2.5">
                           <div className="flex items-center gap-2.5">
                              <Avatar className="w-7 h-7">
                                <AvatarImage src={getEmbeddableUrl(avatars[row.name.toLowerCase().trim()])} referrerPolicy="no-referrer" />
                                <AvatarFallback className="bg-emerald-100 text-emerald-700 text-[10px] font-bold">{row.name.charAt(0)}</AvatarFallback>
                              </Avatar>
                              <span className="font-sans font-semibold text-slate-900">{row.name}</span>
                           </div>
                        </td>
                        <td className="px-4 py-2.5 text-slate-600 font-sans">{row.leads}</td>
                        <td className="px-4 py-2.5 text-slate-600 font-sans">{row.conversions}</td>
                        <td className="px-4 py-2.5 font-sans font-bold text-emerald-600">₹{row.value.toLocaleString()}</td>
                        <td className="px-4 py-2.5">
                           <div className="flex items-center gap-2.5">
                              <div className="flex-1 h-1.5 bg-slate-100 rounded-full overflow-hidden min-w-[60px]">
                                 <div className="h-full bg-emerald-500 rounded-full" style={{ width: `${(row.conversions/row.leads)*100 || 0}%` }} />
                              </div>
                              <span className="text-[10px] font-sans font-bold text-slate-500">{Math.round((row.conversions/row.leads)*100) || 0}%</span>
                           </div>
                        </td>
                     </tr>
                   ))}
                   {leadStats.length === 0 && (
                     <tr>
                        <td colSpan={5} className="px-4 py-6 text-center text-slate-400 font-medium italic">
                           No performance data available yet.
                        </td>
                     </tr>
                   )}
                </tbody>
              </table>
           </div>
        </CardContent>
      </Card>
    </div>

    {/* Date Range Export Dialog - rendered via Portal directly on body */}
    {isExportDialogOpen && createPortal(
      <div
        style={{ position: 'fixed', inset: 0, zIndex: 99999, display: 'flex', alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(0,0,0,0.5)', backdropFilter: 'blur(4px)', padding: '16px' }}
        onClick={() => setIsExportDialogOpen(false)}
      >
        <div
          style={{ backgroundColor: 'white', borderRadius: '16px', boxShadow: '0 25px 50px -12px rgba(0,0,0,0.25)', width: '100%', maxWidth: '380px', padding: '24px', position: 'relative' }}
          onClick={e => e.stopPropagation()}
        >
          <button
            onClick={() => setIsExportDialogOpen(false)}
            style={{ position: 'absolute', top: '16px', right: '16px', background: 'none', border: 'none', cursor: 'pointer', color: '#94a3b8', display: 'flex', alignItems: 'center' }}
          >
            <X size={18} />
          </button>

          <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '20px' }}>
            <div style={{ width: '40px', height: '40px', borderRadius: '10px', background: '#4f46e5', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
              <Download size={18} color="white" />
            </div>
            <div>
              <h3 style={{ fontSize: '16px', fontWeight: '700', color: '#0f172a', margin: 0 }}>Export Data</h3>
              <p style={{ fontSize: '11px', color: '#64748b', margin: 0 }}>Select date range to filter export</p>
            </div>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            <div>
              <label style={{ display: 'block', fontSize: '10px', fontWeight: '700', color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.1em', marginBottom: '6px' }}>From Date</label>
              <input
                type="date"
                value={exportDateFrom}
                onChange={e => setExportDateFrom(e.target.value)}
                style={{ width: '100%', height: '44px', padding: '0 16px', border: '1px solid #e2e8f0', borderRadius: '10px', fontSize: '14px', color: '#334155', background: '#f8fafc', boxSizing: 'border-box', outline: 'none' }}
              />
            </div>
            <div>
              <label style={{ display: 'block', fontSize: '10px', fontWeight: '700', color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.1em', marginBottom: '6px' }}>To Date</label>
              <input
                type="date"
                value={exportDateTo}
                min={exportDateFrom || undefined}
                onChange={e => setExportDateTo(e.target.value)}
                style={{ width: '100%', height: '44px', padding: '0 16px', border: '1px solid #e2e8f0', borderRadius: '10px', fontSize: '14px', color: '#334155', background: '#f8fafc', boxSizing: 'border-box', outline: 'none' }}
              />
            </div>

            <p style={{ fontSize: '11px', color: '#94a3b8', background: '#f8fafc', borderRadius: '8px', padding: '10px', margin: 0 }}>
              💡 Dates blank chhod do to <strong>saara data</strong> export hoga
            </p>

            <div style={{ display: 'flex', gap: '8px' }}>
              <button
                onClick={() => { setExportDateFrom(''); setExportDateTo(''); }}
                style={{ flex: 1, height: '40px', border: '1px solid #e2e8f0', borderRadius: '10px', background: 'white', cursor: 'pointer', fontSize: '13px', color: '#475569', fontWeight: '600' }}
              >
                Clear
              </button>
              <button
                onClick={handleExportWithDates}
                style={{ flex: 1, height: '40px', border: 'none', borderRadius: '10px', background: '#4f46e5', cursor: 'pointer', fontSize: '13px', color: 'white', fontWeight: '600', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px' }}
              >
                <Download size={13} /> Export CSV
              </button>
            </div>
          </div>
        </div>
      </div>,
      document.body
    )}
    </>
  );
}


