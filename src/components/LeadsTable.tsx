import { useState, useEffect, useMemo, useCallback } from 'react';
import { useParams } from 'react-router-dom';
import {
  flexRender,
  getCoreRowModel,
  useReactTable,
  getPaginationRowModel,
  getSortedRowModel,
  SortingState,
  getFilteredRowModel,
  ColumnDef,
} from '@tanstack/react-table';
import { 
  MoreHorizontal, 
  Search, 
  ArrowUpDown, 
  Filter, 
  Download,
  Eye,
  Edit,
  Trash2,
  Phone,
  Mail,
  Plus,
  Calendar,
  ArrowRight,
  XCircle,
  MapPin,
  RefreshCw,
  CalendarClock
} from 'lucide-react';
import { useApi } from '../lib/api';
import { safeGetItem, safeSetItem } from '../lib/storage';
import { Lead, LeadStatus, Priority } from '../types';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from './ui/table';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from './ui/dropdown-menu';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Badge } from './ui/badge';
import { Skeleton } from './ui/skeleton';
import { toast } from 'sonner';
import { formatDateToDMY, customDateSortFn, customIdSortFn, getLeadCurrentStage, normalizeSalesPersonName } from '../lib/utils';
import { useAuth } from '../hooks/useAuth';
import { 
  Select, 
  SelectContent, 
  SelectItem, 
  SelectTrigger, 
  SelectValue 
} from './ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from './ui/dialog';
import LeadDetailsSheet from './LeadDetailsSheet';
import { useGlobalFilter } from '../hooks/useGlobalFilter';
import { SearchableSelect } from './ui/searchable-select';
import NewLeadDialog from './NewLeadDialog';
import ColdLeadFormDialog from './ColdLeadFormDialog';
import { Tabs, TabsList, TabsTrigger } from './ui/tabs';

type StageHistoryConfig = {
  actualKey: keyof Lead;
  plannedKey: keyof Lead;
  statusKey: keyof Lead;
  doneHeader: string;
  emptyMessage: string;
};

const STAGE_HISTORY_CONFIG: Record<string, StageHistoryConfig> = {
  lead: {
    actualKey: 'lead_actual_date',
    plannedKey: 'lead_planned_date',
    statusKey: 'lead_status',
    doneHeader: 'Lead Done On',
    emptyMessage: 'No completed lead history found.',
  },
  meeting: {
    actualKey: 'meeting_actual_date',
    plannedKey: 'meeting_planned_date',
    statusKey: 'meeting_status',
    doneHeader: 'Meeting Done On',
    emptyMessage: 'No completed meeting history found.',
  },
  tech: {
    actualKey: 'tech_actual_date',
    plannedKey: 'tech_planned_date',
    statusKey: 'tech_status',
    doneHeader: 'Tech Talk Done On',
    emptyMessage: 'No completed tech talk history found.',
  },
  sample: {
    actualKey: 'sample_actual_date',
    plannedKey: 'sample_planned_date',
    statusKey: 'sample_status',
    doneHeader: 'Sample Done On',
    emptyMessage: 'No completed sample history found.',
  },
  negotiation: {
    actualKey: 'negotiation_actual_date',
    plannedKey: 'negotiation_planned_date',
    statusKey: 'negotiation_status',
    doneHeader: 'Negotiation Done On',
    emptyMessage: 'No completed negotiation history found.',
  },
  order: {
    actualKey: 'order_actual_date',
    plannedKey: 'order_planned_date',
    statusKey: 'order_status',
    doneHeader: 'Order Done On',
    emptyMessage: 'No completed order history found.',
  },
};

export default function LeadsTable() {
  const { request, loading } = useApi();
  const { user } = useAuth();
  const { stage } = useParams<{ stage: string }>();
  const [data, setData] = useState<Lead[]>([]);
  const [isSyncing, setIsSyncing] = useState(false);
  const [rescheduleLogLead, setRescheduleLogLead] = useState<Lead | null>(null);
  const [rescheduleLogs, setRescheduleLogs] = useState<any[]>([]);
  const [isLoadingLogs, setIsLoadingLogs] = useState(false);

  useEffect(() => {
    if (rescheduleLogLead) {
      setIsLoadingLogs(true);
      request(`/api/leads/${rescheduleLogLead.id}/reschedules`)
        .then((rData: any) => {
          const resList = Array.isArray(rData) ? rData : [];
          if (resList.length > 0) {
            setRescheduleLogs(resList);
          } else if (rescheduleLogLead.reschedule_date) {
            // Fallback to lead's current reschedule data
            setRescheduleLogs([{
              timestamp: formatDateToDMY(rescheduleLogLead.updated_at || new Date()),
              reschedule_date: rescheduleLogLead.reschedule_date,
              stage: rescheduleLogLead.status || 'MEETING',
              remark: rescheduleLogLead.notes || rescheduleLogLead.bullet_point_remarks || 'Rescheduled',
              sales_person: rescheduleLogLead.sales_person_name || rescheduleLogLead.sales_person || rescheduleLogLead.owner_id
            }]);
          } else {
            setRescheduleLogs([]);
          }
        })
        .catch(() => setRescheduleLogs([]))
        .finally(() => setIsLoadingLogs(false));
    } else {
      setRescheduleLogs([]);
    }
  }, [rescheduleLogLead, request]);

  const handleDeleteLead = async (id: string) => {
    if (confirm("Are you sure you want to delete this lead?")) {
      const prevData = [...data];
      try {
        // Optimistic UI update to remove it instantly across all components
        const newData = data.filter(lead => lead.id !== id);
        setData(newData);
        safeSetItem('crm_leads_cache', JSON.stringify(newData));
        window.dispatchEvent(new CustomEvent('crm_leads_updated', { detail: newData }));

        await request(`/api/leads/${id}`, {
          method: 'DELETE'
        });
        toast.success("Lead successfully deleted");
      } catch (err: any) {
        toast.error(err.message || "Failed to delete lead");
        setData(prevData);
        safeSetItem('crm_leads_cache', JSON.stringify(prevData));
        window.dispatchEvent(new CustomEvent('crm_leads_updated', { detail: prevData }));
      }
    }
  };

  const handlePromoteLead = async (id: string) => {
    const prevData = [...data];
    try {
      const nextData = data.map(lead => (
        lead.id === id ? { ...lead, status: LeadStatus.LEAD, stage: LeadStatus.LEAD } : lead
      ));
      setData(nextData);
      safeSetItem('crm_leads_cache', JSON.stringify(nextData));
      window.dispatchEvent(new CustomEvent('crm_leads_updated', { detail: nextData }));

      await request(`/api/leads/${id}`, {
        method: 'PATCH',
        body: JSON.stringify({ status: LeadStatus.LEAD, remarks: 'Promoted from Cold stage to pipeline Lead' })
      });
      toast.success("Lead promoted successfully to Lead pipeline!");
    } catch (err: any) {
      toast.error(err.message || "Failed to promote lead");
      setData(prevData);
      safeSetItem('crm_leads_cache', JSON.stringify(prevData));
      window.dispatchEvent(new CustomEvent('crm_leads_updated', { detail: prevData }));
    }
  };
  
  const [sorting, setSorting] = useState<SortingState>([
    { 
      id: 'id', 
      desc: true 
    }
  ]);
  const [globalFilter, setGlobalFilter] = useState('');
  const [selectedLead, setSelectedLead] = useState<Lead | null>(null);
  const [selectedColdLeadForForm, setSelectedColdLeadForForm] = useState<Lead | null>(null);
  const [promoteTargetStage, setPromoteTargetStage] = useState<LeadStatus | undefined>(undefined);
  const [isNewLeadDialogOpen, setIsNewLeadDialogOpen] = useState(false);
  const isAllStagesView = !stage || stage.toLowerCase() === 'all';
  const [selectedStageFilter, setSelectedStageFilter] = useState<string>('ALL');
  const { salesPerson: selectedSalesPerson, setSalesPerson: setSelectedSalesPerson } = useGlobalFilter();
  const [selectedSource, setSelectedSource] = useState<string>('ALL');
  const [selectedProduct, setSelectedProduct] = useState<string>('ALL');
  const [fromDate, setFromDate] = useState<string>('');
  const [toDate, setToDate] = useState<string>('');
  const [showFilters, setShowFilters] = useState(false);
  const [stageTab, setStageTab] = useState<'active' | 'history'>('active');
  const currentStageKey = stage?.toLowerCase() || '';
  const historyConfig = STAGE_HISTORY_CONFIG[currentStageKey];
  const hasHistoryTab = !!historyConfig;

  const stageCounts = useMemo(() => {
    const counts: Record<string, number> = {
      ALL: data.length,
      cold: 0,
      lead: 0,
      meeting: 0,
      sample: 0,
      tech: 0,
      negotiation: 0,
      order: 0,
      closed: 0,
    };
    data.forEach(lead => {
      const st = getLeadCurrentStage(lead);
      const countKey = st.key === 'cold' ? 'lead' : st.key;
      if (counts[countKey] !== undefined) {
        counts[countKey]++;
      }
    });
    return counts;
  }, [data]);

  const salesPersonsList = useMemo(() => {
    const map = new Map<string, string>();
    data.forEach(lead => {
      const rawName = lead.sales_person_name || lead['Sales Person Name'] || lead.sales_person || lead.owner_id || 'Unassigned';
      if (rawName) {
        const name = normalizeSalesPersonName(rawName);
        map.set(name.toLowerCase(), name);
      }
    });
    return Array.from(map.values()).sort();
  }, [data]);

  const sourcesList = useMemo(() => {
    const list = new Set<string>();
    data.forEach(lead => {
      const src = lead.Source || lead.source || 'Unspecified';
      if (src) {
        list.add(src.trim());
      }
    });
    return Array.from(list).sort();
  }, [data]);

  const productsList = useMemo(() => {
    const list = new Set<string>();
    data.forEach(lead => {
      const prod = lead.product || 'General';
      if (prod) {
        list.add(prod.trim());
      }
    });
    return Array.from(list).sort();
  }, [data]);

  const activeFiltersCount = useMemo(() => {
    let count = 0;
    if (isAllStagesView && selectedStageFilter !== 'ALL') count++;
    if (selectedSalesPerson !== 'ALL') count++;
    if (selectedSource !== 'ALL') count++;
    if (selectedProduct !== 'ALL') count++;
    if (fromDate) count++;
    if (toDate) count++;
    return count;
  }, [isAllStagesView, selectedStageFilter, selectedSalesPerson, selectedSource, selectedProduct, fromDate, toDate]);

  const filteredData = useMemo(() => {
    return data.filter(lead => {
      if (selectedSalesPerson && selectedSalesPerson !== 'ALL') {
        const spName = (lead.sales_person_name || lead['Sales Person Name'] || lead.sales_person || lead.owner_id || 'Unassigned').toLowerCase().trim();
        if (spName !== selectedSalesPerson.toLowerCase().trim()) {
          return false;
        }
      }

      if (selectedSource && selectedSource !== 'ALL') {
        const leadSrc = (lead.Source || lead.source || 'Unspecified').toLowerCase().trim();
        if (leadSrc !== selectedSource.toLowerCase().trim()) {
          return false;
        }
      }

      if (selectedProduct && selectedProduct !== 'ALL') {
        const leadProd = (lead.product || 'General').toLowerCase().trim();
        if (leadProd !== selectedProduct.toLowerCase().trim()) {
          return false;
        }
      }

      if (fromDate) {
        const leadDate = new Date(lead.created_at || lead.Timestamp || '');
        const filterFrom = new Date(fromDate);
        filterFrom.setHours(0, 0, 0, 0);
        if (isNaN(leadDate.getTime()) || leadDate < filterFrom) {
          return false;
        }
      }

      if (toDate) {
        const leadDate = new Date(lead.created_at || lead.Timestamp || '');
        const filterTo = new Date(toDate);
        filterTo.setHours(23, 59, 59, 999);
        if (isNaN(leadDate.getTime()) || leadDate > filterTo) {
          return false;
        }
      }

      if (isAllStagesView) {
        if (selectedStageFilter && selectedStageFilter !== 'ALL') {
          const st = getLeadCurrentStage(lead);
          const stageFilterKey = st.key === 'cold' ? 'lead' : st.key;
          if (stageFilterKey.toLowerCase() !== selectedStageFilter.toLowerCase()) {
            return false;
          }
        }
      } else if (stage) {
        const stageKey = stage.toLowerCase();
        
        // Ensure CLOSED leads ONLY show in the 'closed' stage tab
        if (stageKey !== 'closed' && (lead.closed_at || lead.status?.toUpperCase() === 'CLOSED')) {
          return false;
        }

        if (stageKey === 'lead' || stageKey === 'cold') {
          const st = getLeadCurrentStage(lead);
          if (st.key !== 'lead' && st.key !== 'cold') return false;
        } else if (stageKey === 'meeting') {
          const hasPlanned = !!(lead.meeting_planned_date);
          const hasActual = !!(lead.meeting_actual_date);
          if (!hasPlanned || hasActual) return false;
        } else if (stageKey === 'tech') {
          const hasPlanned = !!(lead.tech_planned_date);
          const hasActual = !!(lead.tech_actual_date);
          if (!hasPlanned || hasActual) return false;
        } else if (stageKey === 'negotiation') {
          const hasPlanned = !!(lead.negotiation_planned_date);
          const hasActual = !!(lead.negotiation_actual_date);
          if (!hasPlanned || hasActual) return false;
        } else if (stageKey === 'order') {
          const hasPlanned = !!(lead.order_planned_date);
          const hasActual = !!(lead.order_actual_date);
          if (!hasPlanned || hasActual) return false;
        } else if (stageKey === 'sample') {
          const hasPlanned = !!(lead.sample_planned_date);
          const hasActual = !!(lead.sample_actual_date);
          if (!hasPlanned || hasActual) return false;
        } else if (stageKey === 'closed') {
          if (!lead.closed_at) return false;
        }
      }

      return true;
    });
  }, [data, selectedSalesPerson, selectedSource, selectedProduct, fromDate, toDate, stage, isAllStagesView, selectedStageFilter]);


  const stageHistoryData = useMemo(() => {
    if (!historyConfig) return [];

    return data.filter(lead => {
      if (!(lead as any)[historyConfig.actualKey]) return false;

      if (currentStageKey !== 'closed' && (lead.closed_at || lead.status?.toUpperCase() === 'CLOSED')) {
        return false;
      }

      if (selectedSalesPerson && selectedSalesPerson !== 'ALL') {
        const spName = (lead.sales_person_name || lead['Sales Person Name'] || lead.sales_person || lead.owner_id || 'Unassigned').toLowerCase().trim();
        if (spName !== selectedSalesPerson.toLowerCase().trim()) {
          return false;
        }
      }

      if (selectedSource && selectedSource !== 'ALL') {
        const leadSrc = (lead.Source || lead.source || 'Unspecified').toLowerCase().trim();
        if (leadSrc !== selectedSource.toLowerCase().trim()) {
          return false;
        }
      }

      if (selectedProduct && selectedProduct !== 'ALL') {
        const leadProd = (lead.product || 'General').toLowerCase().trim();
        if (leadProd !== selectedProduct.toLowerCase().trim()) {
          return false;
        }
      }

      if (fromDate) {
        const leadDate = new Date(lead.created_at);
        const filterFrom = new Date(fromDate);
        filterFrom.setHours(0, 0, 0, 0);
        if (leadDate < filterFrom) {
          return false;
        }
      }

      if (toDate) {
        const leadDate = new Date(lead.created_at);
        const filterTo = new Date(toDate);
        filterTo.setHours(23, 59, 59, 999);
        if (leadDate > filterTo) {
          return false;
        }
      }

      return true;
    });
  }, [data, selectedSalesPerson, selectedSource, selectedProduct, fromDate, toDate, historyConfig, currentStageKey]);

  const fetchData = async (force = false) => {
    try {
      setIsSyncing(true);
      const endpoint = force ? '/api/leads?force=true' : '/api/leads';
      const res = await request(endpoint, { silent: !force });
      if (res && Array.isArray(res)) {
        setData(res);
        safeSetItem('crm_leads_cache', JSON.stringify(res));
      }
    } catch (err) {
      console.error('Failed to load leads', err);
    } finally {
      setIsSyncing(false);
    }
  };

  const handleLeadFormSuccess = useCallback((updatedLead?: Lead) => {
    if (!updatedLead?.id) {
      fetchData(true);
      return;
    }

    setData(prev => {
      const nextData = prev.map(lead => (
        lead.id === updatedLead.id ? { ...lead, ...updatedLead } : lead
      ));
      safeSetItem('crm_leads_cache', JSON.stringify(nextData));
      window.dispatchEvent(new CustomEvent('crm_leads_updated', { detail: nextData }));
      return nextData;
    });
  }, []);

  useEffect(() => {
    setStageTab('active');
    const cached = safeGetItem('crm_leads_cache');
    if (cached && data.length === 0) {
      try { 
        const parsed = JSON.parse(cached);
        if (Array.isArray(parsed) && parsed.length > 0) {
          setData(parsed);
        }
      } catch(e) {}
    }
    if (data.length === 0) {
      fetchData(false);
    }
  }, [stage]);

  useEffect(() => {
    const handleSync = (e: any) => {
      if (e.detail && Array.isArray(e.detail)) {
        setData(e.detail);
      }
    };
    const handleRefresh = () => {
      fetchData(true);
    };
    window.addEventListener('crm_leads_updated', handleSync);
    window.addEventListener('crm_leads_refresh', handleRefresh);
    return () => {
      window.removeEventListener('crm_leads_updated', handleSync);
      window.removeEventListener('crm_leads_refresh', handleRefresh);
    };
  }, []);

  const columns = useMemo<ColumnDef<Lead>[]>(() => {
    const STAGES_ORDER = [
      LeadStatus.LEAD,
      LeadStatus.MEETING,
      LeadStatus.SAMPLE,
      LeadStatus.TECHNICAL_DISCUSSION,
      LeadStatus.NEGOTIATION,
      LeadStatus.ORDER,
      LeadStatus.CLOSED
    ];

    const renderActions = (row: any) => {
      const canDelete = user?.role === 'ADMIN' || user?.role === 'CRM';
      
      const stObj = getLeadCurrentStage(row.original);
      let currentStageStr = stObj.key.toUpperCase().replace('-', '_');
      if (currentStageStr === 'TECH') currentStageStr = 'TECHNICAL_DISCUSSION';
      if (currentStageStr === 'COLD') currentStageStr = 'LEAD';

      const currentStage = (currentStageStr as LeadStatus) || LeadStatus.LEAD;
      const currentIndex = STAGES_ORDER.indexOf(currentStage);
      const availableStages = currentIndex >= 0 ? STAGES_ORDER.slice(currentIndex + 1) : [];

      return (
        <div className="flex items-center gap-1.5" onClick={(e) => e.stopPropagation()}>
          <Button 
            variant="ghost" 
            size="icon" 
            className="h-8 w-8 text-indigo-600 hover:bg-slate-50 hover:text-indigo-700 rounded-lg"
            onClick={() => setSelectedLead(row.original)}
            title="Edit Lead"
          >
            <Edit size={16} />
          </Button>
          {availableStages.length > 0 && (
            <Button 
              variant="ghost" 
              size="icon" 
              className="h-8 w-8 text-emerald-600 hover:bg-emerald-50 hover:text-emerald-700 rounded-lg"
              title="Update or Promote Stage"
              onClick={(e) => {
                e.stopPropagation();
                setPromoteTargetStage(currentStage);
                setSelectedColdLeadForForm(row.original);
              }}
            >
              <ArrowRight size={16} />
            </Button>
          )}
          {currentStage !== LeadStatus.CLOSED && (
            <Button 
              variant="ghost" 
              size="icon" 
              className="h-8 w-8 text-amber-500 hover:bg-amber-50 hover:text-amber-600 rounded-lg"
              title="Close Lead"
              onClick={(e) => {
                e.stopPropagation();
                setPromoteTargetStage(LeadStatus.CLOSED);
                setSelectedColdLeadForForm(row.original);
              }}
            >
              <XCircle size={16} />
            </Button>
          )}
          {canDelete && (
            <Button 
              variant="ghost" 
              size="icon" 
              className="h-8 w-8 text-rose-500 hover:bg-rose-50 hover:text-rose-600 rounded-lg"
              onClick={() => handleDeleteLead(row.original.id)}
              title="Delete Lead"
            >
              <Trash2 size={16} />
            </Button>
          )}
        </div>
      );
    };

    const renderMilestoneDate = (planned?: string, actual?: string) => {
      if (actual) {
        return (
          <div className="flex flex-col">
            <span className="text-[11px] font-bold text-emerald-600 whitespace-nowrap">{formatDateToDMY(actual)}</span>
            <span className="text-[9px] font-bold text-emerald-600/80 uppercase tracking-tight">Done</span>
          </div>
        );
      }
      if (planned) {
        return (
          <div className="flex flex-col">
            <span className="text-[11px] font-semibold text-indigo-600 whitespace-nowrap">{formatDateToDMY(planned)}</span>
            <span className="text-[9px] font-medium text-indigo-400 uppercase tracking-tight">Plan</span>
          </div>
        );
      }
      return <span className="text-slate-300 font-bold text-xs">-</span>;
    };

    if (isAllStagesView) {
      return [
        {
          accessorKey: 'id',
          meta: { className: 'hidden sm:table-cell' },
          sortingFn: customIdSortFn,
          header: ({ column }) => (
            <Button variant="ghost" onClick={() => column.toggleSorting(column.getIsSorted() === 'asc')} className="-ml-4 hover:bg-slate-50 group font-heading font-semibold">
              Lead ID <ArrowUpDown className="ml-2 h-3 w-3 opacity-0 group-hover:opacity-100 transition-opacity" />
            </Button>
          ),
          cell: ({ row }) => <div className="text-[10px] font-bold text-slate-600 font-mono tracking-tight">{row.getValue('id')}</div>,
        },
        {
          accessorKey: 'company_name',
          header: ({ column }) => (
            <Button variant="ghost" onClick={() => column.toggleSorting(column.getIsSorted() === 'asc')} className="-ml-4 hover:bg-slate-50 group font-heading font-semibold">
              Party / Organization <ArrowUpDown className="ml-2 h-3 w-3 opacity-0 group-hover:opacity-100 transition-opacity" />
            </Button>
          ),
          cell: ({ row }) => (
            <div className="flex flex-col">
              <span className="font-heading font-semibold text-slate-900 leading-snug">{row.original['Party Name'] || row.getValue('company_name')}</span>
              <span className="text-[11px] text-slate-500 font-sans">{row.original['Person Name'] || row.original.contact_person || ''}</span>
            </div>
          ),
        },
        {
          id: 'current_stage',
          header: 'Current Stage',
          cell: ({ row }) => {
            const st = getLeadCurrentStage(row.original);
            return (
              <span className={`inline-flex items-center px-2.5 py-1 rounded-full text-[10px] font-heading font-bold uppercase tracking-wider border shadow-xs ${st.bg} ${st.color} ${st.border}`}>
                {st.label}
              </span>
            );
          }
        },
        {
          accessorKey: 'mobile',
          meta: { className: 'hidden md:table-cell' },
          header: 'Mobile',
          cell: ({ row }) => {
            const mobileNumber = row.original['Mobile No. '] || row.original.mobile;
            return (
              <div className="flex items-center gap-1.5">
                {mobileNumber && (
                  <a 
                    href={`tel:${String(mobileNumber).replace(/\D/g, '')}`} 
                    className="p-1 bg-emerald-50 text-emerald-600 rounded hover:bg-emerald-100 transition-colors"
                    onClick={(e) => e.stopPropagation()}
                    title="Click to call"
                  >
                    <Phone size={12} />
                  </a>
                )}
                <span className="text-slate-700 font-sans text-xs font-medium">{mobileNumber || '-'}</span>
              </div>
            );
          }
        },
        {
          accessorKey: 'sales_person',
          meta: { className: 'hidden lg:table-cell' },
          header: 'Sales Person',
          cell: ({ row }) => <div className="text-xs font-medium text-slate-700">{row.original.sales_person_name || row.original['Sales Person Name'] || row.original.sales_person || row.original.owner_id || '-'}</div>
        },
        {
          accessorKey: 'created_at',
          meta: { className: 'hidden md:table-cell' },
          header: 'Entry Date',
          sortingFn: customDateSortFn,
          cell: ({ row }) => <div className="text-[11px] font-bold text-slate-600 whitespace-nowrap">{formatDateToDMY(row.original.timestamp || row.original.Timestamp || row.original['Timestamp'] || row.original.created_at) || '-'}</div>
        },
        {
          accessorKey: 'followup_date',
          meta: { className: 'hidden md:table-cell' },
          header: 'Follow Up',
          sortingFn: customDateSortFn,
          cell: ({ row }) => <div className="text-[11px] font-bold text-indigo-700 whitespace-nowrap">{formatDateToDMY(row.original['Follow Up date'] || row.original.followup_date) || '-'}</div>
        },
        {
          id: 'lead_date',
          meta: { className: 'hidden xl:table-cell' },
          header: 'Lead Date',
          cell: ({ row }) => renderMilestoneDate(row.original.lead_planned_date, row.original.lead_actual_date)
        },
        {
          id: 'meeting_date',
          meta: { className: 'hidden xl:table-cell' },
          header: 'Meeting Date',
          cell: ({ row }) => renderMilestoneDate(row.original.meeting_planned_date, row.original.meeting_actual_date)
        },
        {
          id: 'sample_date',
          meta: { className: 'hidden 2xl:table-cell' },
          header: 'Sample Date',
          cell: ({ row }) => renderMilestoneDate(row.original.sample_planned_date, row.original.sample_actual_date)
        },
        {
          id: 'tech_date',
          meta: { className: 'hidden 2xl:table-cell' },
          header: 'Tech Date',
          cell: ({ row }) => renderMilestoneDate(row.original.tech_planned_date, row.original.tech_actual_date)
        },
        {
          id: 'negotiation_date',
          meta: { className: 'hidden 2xl:table-cell' },
          header: 'Negotiation Date',
          cell: ({ row }) => renderMilestoneDate(row.original.negotiation_planned_date, row.original.negotiation_actual_date)
        },
        {
          id: 'order_date',
          meta: { className: 'hidden 2xl:table-cell' },
          header: 'Order Date',
          cell: ({ row }) => renderMilestoneDate(row.original.order_planned_date, row.original.order_actual_date)
        },
        {
          id: 'reschedules',
          meta: { className: 'hidden lg:table-cell' },
          header: 'Reschedules',
          cell: ({ row }) => {
            const count = row.original['Reschedule Count'] || row.original.reschedule_count || row.original['Reschedule'] || row.original['No of Reschedules'] || 0;
            const rescheduleDate = row.original.reschedule_date || row.original['Reschedule Date'];
            
            if ((!count || count === '0' || count === 0) && !rescheduleDate) return <div className="text-slate-300 font-bold text-xs">-</div>;
            
            return (
              <div 
                className="flex flex-col items-start gap-1 cursor-pointer p-2 -m-2 hover:bg-rose-50 rounded-xl transition-colors group"
                onClick={(e) => { e.stopPropagation(); setRescheduleLogLead(row.original); }}
                title="View reschedule logs"
              >
                {count && count !== '0' && count !== 0 ? (
                  <Badge className="bg-rose-100 text-rose-700 group-hover:bg-rose-600 group-hover:text-white border-none font-extrabold text-[10px] uppercase tracking-wider px-2.5 py-0.5 rounded-full shadow-sm transition-colors">
                    {count} Times
                  </Badge>
                ) : null}
                {rescheduleDate ? (
                  <span className="text-xs font-bold text-rose-600 tracking-tight whitespace-nowrap">{formatDateToDMY(rescheduleDate)}</span>
                ) : null}
              </div>
            );
          }
        },
        {
          id: 'actions',
          header: 'Actions',
          cell: ({ row }: any) => renderActions(row)
        }
      ];
    }

    const defaultCols: ColumnDef<Lead>[] = [
      {
        accessorKey: 'id',
        meta: { className: 'hidden md:table-cell' },
        sortingFn: customIdSortFn,
        header: ({ column }) => (
          <Button variant="ghost" onClick={() => column.toggleSorting(column.getIsSorted() === 'asc')} className="-ml-4 hover:bg-slate-50 group font-heading font-semibold">
            Lead ID <ArrowUpDown className="ml-2 h-3 w-3 opacity-0 group-hover:opacity-100 transition-opacity" />
          </Button>
        ),
        cell: ({ row }) => <div className="text-[10px] font-bold text-slate-600 font-mono tracking-tight">{row.getValue('id')}</div>,
      },
      {
        accessorKey: 'company_name',
        header: ({ column }) => (
          <Button variant="ghost" onClick={() => column.toggleSorting(column.getIsSorted() === 'asc')} className="-ml-4 hover:bg-slate-50 group font-heading font-semibold">
            Party / Org <ArrowUpDown className="ml-2 h-3 w-3 opacity-0 group-hover:opacity-100 transition-opacity" />
          </Button>
        ),
        cell: ({ row }) => <div className="font-heading font-semibold text-slate-900">{row.original['Party Name'] || row.getValue('company_name')}</div>,
      },
      {
        accessorKey: 'contact_person',
        header: 'Contact Person',
        cell: ({ row }) => (
          <div className="flex flex-col">
            <span className="text-slate-900 font-sans font-medium">{row.original['Person Name'] || row.getValue('contact_person')}</span>
            <span className="text-xs text-slate-600 font-sans font-normal tracking-tight">{row.original['Gmail ID'] || row.original.email}</span>
          </div>
        ),
      },
      {
        accessorKey: 'mobile',
        meta: { className: 'hidden sm:table-cell' },
        header: 'Mobile No.',
        cell: ({ row }) => {
          const mobileNumber = row.original['Mobile No. '] || row.original.mobile;
          return (
            <div className="flex items-center gap-2">
              {mobileNumber && (
                <a 
                  href={`tel:${String(mobileNumber).replace(/\D/g, '')}`} 
                  className="p-1.5 bg-emerald-50 text-emerald-600 rounded-md hover:bg-emerald-100 transition-colors"
                  onClick={(e) => e.stopPropagation()}
                  title="Click to call"
                >
                  <Phone size={14} />
                </a>
              )}
              <span className="text-slate-600 font-sans font-medium">{mobileNumber}</span>
            </div>
          );
        },
      },
      {
        id: 'reschedules',
        header: 'Reschedules',
        cell: ({ row }) => {
          const count = row.original['Reschedule Count'] || row.original.reschedule_count || row.original['Reschedule'] || row.original['No of Reschedules'] || 0;
          const rescheduleDate = row.original.reschedule_date || row.original['Reschedule Date'];
          
          if ((!count || count === '0' || count === 0) && !rescheduleDate) return <div className="text-slate-300 font-bold text-xs">-</div>;
          
          return (
            <div 
              className="flex flex-col items-start gap-1 cursor-pointer p-2 -m-2 hover:bg-rose-50 rounded-xl transition-colors group"
              onClick={(e) => { e.stopPropagation(); setRescheduleLogLead(row.original); }}
              title="View reschedule logs"
            >
              {count && count !== '0' && count !== 0 ? (
                <Badge className="bg-rose-100 text-rose-700 group-hover:bg-rose-600 group-hover:text-white border-none font-extrabold text-[10px] uppercase tracking-wider px-2.5 py-0.5 rounded-full shadow-sm transition-colors">
                  {count} Times
                </Badge>
              ) : null}
              {rescheduleDate ? (
                <span className="text-xs font-bold text-rose-600 tracking-tight whitespace-nowrap">{formatDateToDMY(rescheduleDate)}</span>
              ) : null}
            </div>
          );
        }
      },
      {
        id: 'view',
        meta: { className: 'hidden md:table-cell' },
        header: '',
        cell: ({ row }) => (
          <Button 
            variant="ghost" 
            size="icon" 
            className="h-8 w-8 text-slate-600 hover:text-indigo-600 hover:bg-indigo-50"
            onClick={(e) => { e.stopPropagation(); setSelectedLead(row.original); }}
          >
            <Eye size={16} />
          </Button>
        ),
      }
    ];

    if (stage?.toLowerCase() === 'cold') {
      return [
        {
          accessorKey: 'created_at',
          meta: { className: 'hidden md:table-cell' },
          header: 'Timestamp',
          sortingFn: customDateSortFn,
          cell: ({ row }) => {
            const raw = row.original.timestamp || row.original.Timestamp || row.original['Timestamp'] || row.original.created_at;
            return <div className="text-xs font-bold text-slate-600 tracking-tight whitespace-nowrap">{formatDateToDMY(raw) || '-'}</div>;
          }
        },
        ...defaultCols,
        {
          accessorKey: 'District',
          meta: { className: 'hidden md:table-cell' },
          header: 'District',
          cell: ({ row }) => <div className="text-xs font-bold text-slate-600 uppercase tracking-tight">{row.original.District || row.original.city || '-'}</div>
        },
        {
          accessorKey: 'Follow Up date',
          meta: { className: 'hidden md:table-cell' },
          header: 'Follow Up date',
          sortingFn: customDateSortFn,
          cell: ({ row }) => <div className="text-xs font-bold text-indigo-700 uppercase tracking-tight">{formatDateToDMY(row.original['Follow Up date'] || row.original.followup_date) || '-'}</div>
        },

        {
          id: 'actions',
          header: 'Actions',
          cell: ({ row }) => {
            const canDelete = user?.role === 'ADMIN' || user?.role === 'CRM';
            return (
              <div className="flex items-center gap-1.5" onClick={(e) => e.stopPropagation()}>
                <Button 
                  variant="ghost" 
                  size="icon" 
                  className="h-8 w-8 text-indigo-600 hover:bg-slate-50 hover:text-indigo-700 rounded-lg"
                  onClick={() => setSelectedLead(row.original)}
                  title="View/Edit Details"
                >
                  <Edit size={16} />
                </Button>
                <Button 
                  variant="ghost" 
                  size="icon" 
                  className="h-8 w-8 text-emerald-600 hover:bg-slate-50 hover:text-emerald-700 rounded-lg"
                  onClick={() => setSelectedColdLeadForForm(row.original)}
                  title="Update Stage"
                >
                  <ArrowUpDown size={16} />
                </Button>
                {canDelete && (
                  <Button 
                    variant="ghost" 
                    size="icon" 
                    className="h-8 w-8 text-rose-500 hover:bg-rose-50 hover:text-rose-600 rounded-lg"
                    onClick={() => handleDeleteLead(row.original.id)}
                    title="Delete Lead"
                  >
                    <Trash2 size={16} />
                  </Button>
                )}
              </div>
            );
          }
        },
    ];
  }

  if (stage?.toLowerCase() === 'closed') {
    const closedCols = [...defaultCols];

    closedCols.push({
      accessorKey: 'close_reason',
      header: 'Lost Reason',
      cell: ({ row }) => (
        <div className="text-[10px] uppercase font-bold text-rose-600 tracking-wider">
          {row.original.close_reason || '-'}
        </div>
      )
    });

    closedCols.push({
      accessorKey: 'close_remark',
      header: 'Remark',
      cell: ({ row }) => (
        <div className="text-[10px] uppercase font-bold text-slate-500 tracking-wider line-clamp-2 max-w-[150px]">
          {row.original.close_remark || '-'}
        </div>
      )
    });

    closedCols.push({
      accessorKey: 'closed_at',
      header: 'Closed Date',
      sortingFn: customDateSortFn,
      cell: ({ row }) => (
        <div className="text-[10px] uppercase font-bold text-slate-600 tracking-wider whitespace-nowrap">
          {formatDateToDMY(row.original.closed_at) || '-'}
        </div>
      )
    });

    closedCols.push({
      id: 'actions',
      header: 'Actions',
      cell: ({ row }: any) => renderActions(row)
    });

    return closedCols as ColumnDef<Lead>[];
  }

  if (stage?.toLowerCase() === 'lead' && !(historyConfig && stageTab === 'history')) {
    const leadCols = [...defaultCols];

    leadCols.push({
      id: 'actions',
      header: 'Actions',
      cell: ({ row }: any) => renderActions(row)
    });

    return leadCols as ColumnDef<Lead>[];
  }

  if (historyConfig && stageTab === 'history') {
    const historyCols = [...defaultCols];

    if (currentStageKey === 'meeting') {
      historyCols.push({
        id: 'meeting_with',
        accessorFn: (row) => `${row.meeting_person_name || ''} ${row.meeting_number || ''}`,
        header: 'Meeting With',
        cell: ({ row }) => (
          <div className="flex flex-col">
            <span className="text-slate-900 font-sans font-medium">{row.original.meeting_person_name || '-'}</span>
            <span className="text-xs text-slate-600 font-sans font-normal tracking-tight">{row.original.meeting_number || ''}</span>
          </div>
        ),
      });
    }

    historyCols.push({
      accessorKey: historyConfig.actualKey,
      header: historyConfig.doneHeader,
      sortingFn: customDateSortFn,
      cell: ({ row }) => (
        <div className="text-[10px] uppercase font-bold text-emerald-600 tracking-wider whitespace-nowrap">
          {formatDateToDMY((row.original as any)[historyConfig.actualKey])}
        </div>
      ),
    });

    historyCols.push({
      id: 'history_status',
      accessorFn: (row) => String((row as any)[historyConfig.statusKey] || 'Completed'),
      header: 'Status',
      cell: ({ row }) => (
        <Badge className="bg-emerald-50 text-emerald-600 capitalize font-heading font-medium text-[10px] border-none px-2 py-0.5 rounded-full">
          {String((row.original as any)[historyConfig.statusKey] || 'Completed')}
        </Badge>
      ),
    });

    return historyCols as ColumnDef<Lead>[];
  }

  if (currentStageKey === 'meeting') {

    const meetingCols = [...defaultCols];

    meetingCols.push({
      id: 'actions',
      header: 'Actions',
      cell: ({ row }: any) => renderActions(row)
    });

    return meetingCols as ColumnDef<Lead>[];
  }

  if (stage?.toLowerCase() === 'sample') {
    const sampleCols = [...defaultCols];

    sampleCols.push({
      accessorKey: 'sample_remark',
      meta: { className: 'hidden sm:table-cell' },
      header: 'Remark',
      cell: ({ row }) => {
        const remark = row.original.sample_remark || row.original.status || '-';
        return (
          <Badge className="bg-indigo-50 text-indigo-600 capitalize font-heading font-medium text-[10px] border-none px-2 py-0.5 rounded-full">
            {String(remark).toLowerCase().replace('_', ' ')}
          </Badge>
        );
      }
    });

    sampleCols.push({
      accessorKey: 'created_at',
      meta: { className: 'hidden md:table-cell' },
      header: 'Timestamp',
      sortingFn: customDateSortFn,
      cell: ({ row }) => {
        return <div className="text-[10px] text-slate-600 font-sans font-medium uppercase tracking-tight">{formatDateToDMY(row.original.timestamp || row.original.Timestamp || row.original['Timestamp'] || row.original.created_at)}</div>;
      },
    });

    sampleCols.push({
      id: 'actions',
      header: 'Actions',
      cell: ({ row }: any) => renderActions(row)
    });

    return sampleCols as ColumnDef<Lead>[];
  }

  // Standard columns for other stages
  return [
    ...defaultCols,
    {
      accessorKey: 'status',
      meta: { className: 'hidden sm:table-cell' },
      header: 'Stage',
      cell: ({ row }) => {
        const status = row.getValue('status') as LeadStatus;
        return (
          <Badge className={`
            capitalize font-heading font-medium text-[10px] border-none px-2 py-0.5 rounded-full
            ${status === 'ORDER' ? 'bg-emerald-50 text-emerald-600' : 
              status === 'CLOSED' ? 'bg-rose-50 text-rose-600' :
              'bg-indigo-50 text-indigo-600'}
          `}>
             {status.toLowerCase().replace('_', ' ')}
          </Badge>
        );
      },
    },
    {
      accessorKey: 'created_at',
      meta: { className: 'hidden md:table-cell' },
      header: 'Timestamp',
      sortingFn: customDateSortFn,
      cell: ({ row }) => {
        return <div className="text-[10px] text-slate-600 font-sans font-medium uppercase tracking-tight">{formatDateToDMY(row.original.timestamp || row.original.Timestamp || row.original['Timestamp'] || row.original.created_at)}</div>;
      },
    },
    {
      id: 'actions',
      header: 'Actions',
      cell: ({ row }) => renderActions(row)
    },
  ];
}, [stage, user, historyConfig, stageTab, currentStageKey]);

const tableData = hasHistoryTab && stageTab === 'history' ? stageHistoryData : filteredData;

const table = useReactTable({
  data: tableData,
  columns,
  getCoreRowModel: getCoreRowModel(),
  getPaginationRowModel: getPaginationRowModel(),
  onSortingChange: setSorting,
  getSortedRowModel: getSortedRowModel(),
  onGlobalFilterChange: setGlobalFilter,
  getFilteredRowModel: getFilteredRowModel(),
  autoResetPageIndex: false,
  state: {
    sorting,
    globalFilter,
  },
});

const currentRecordCount = table.getFilteredRowModel().rows.length;
const recordCountLabel = hasHistoryTab && stageTab === 'history' ? 'History Records' : 'Pending Records';
const emptyMessage = hasHistoryTab && stageTab === 'history' ? historyConfig.emptyMessage : 'No prospects found in pipeline.';

  const handleDownloadCSV = () => {
    const exportData = table.getFilteredRowModel().rows.map(row => row.original);

    if (!exportData || exportData.length === 0) {
      alert("No data to download.");
      return;
    }
    
    const headers = [
      'id', 'company_name', 'contact_person', 'mobile', 'email', 'address', 'district', 'state', 'source', 'status', 'sales_person_name',
      'lead_status', 'product_details', 'pain_points', 'lead_planned_date', 'lead_actual_date',
      'meeting_status', 'meeting_planned_date', 'meeting_actual_date', 'meeting_person_name', 'meeting_number',
      'tech_status', 'tech_planned_date', 'tech_actual_date',
      'negotiation_status', 'negotiation_planned_date', 'negotiation_actual_date',
      'order_status', 'order_planned_date', 'order_actual_date',
      'created_at'
    ];

    const csvRows = [];
    csvRows.push(headers.join(','));

    for (const row of exportData) {
      const values = headers.map(header => {
        let val = (row as any)[header] || '';
        val = String(val).replace(/"/g, '""');
        if (val.search(/("|,|\n)/g) >= 0) {
          val = `"${val}"`;
        }
        return val;
      });
      csvRows.push(values.join(','));
    }

    const csvContent = csvRows.join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `leads_export_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="space-y-3 animate-in fade-in duration-500 pb-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div>
          <div className="text-[10px] uppercase font-bold text-slate-500 tracking-widest leading-none mb-1">
            Showing {currentRecordCount} {recordCountLabel}
          </div>
          <div className="flex items-center gap-2.5">
            <h2 className="text-lg font-heading font-semibold text-slate-900 tracking-tight leading-tight">
              {isAllStagesView
                ? 'All Leads & Stage Tracking'
                : stage 
                  ? (stage.toLowerCase() === 'closed' ? 'Lost Lead List' : `${stage.charAt(0).toUpperCase() + stage.slice(1).replace('-', ' ')} List`) 
                  : 'Lead Management'}
            </h2>
            {isSyncing && (
              <div className="flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-emerald-50 border border-emerald-100 text-emerald-600 text-[10px] font-sans font-bold uppercase tracking-wider animate-pulse">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-600 animate-ping" />
                Syncing
              </div>
            )}
          </div>
          <p className="text-[11px] text-slate-500 font-sans font-medium tracking-tight mt-0.5">
            {isAllStagesView
              ? `Master view tracking all leads across all pipeline stages with real-time stage status and milestone dates.`
              : `Manage and track leads in the ${stage?.toLowerCase() === 'closed' ? 'lost' : (stage || 'total')} pipeline.`}
          </p>
        </div>

        {hasHistoryTab && (
          <Tabs
            value={stageTab}
            onValueChange={(value) => {
              setStageTab(value as 'active' | 'history');
              table.setPageIndex(0);
            }}
            className="w-fit shrink-0"
          >
            <TabsList className="h-8 rounded-xl bg-white border border-border p-0.5 shadow-sm">
              <TabsTrigger
                value="active"
                className="rounded-lg px-3 py-1 text-[10px] font-bold uppercase tracking-widest data-[state=active]:bg-emerald-600 data-[state=active]:text-white data-[state=active]:shadow-sm"
              >
                Pending
              </TabsTrigger>
              <TabsTrigger
                value="history"
                className="rounded-lg px-3 py-1 text-[10px] font-bold uppercase tracking-widest data-[state=active]:bg-emerald-600 data-[state=active]:text-white data-[state=active]:shadow-sm"
              >
                History
              </TabsTrigger>
            </TabsList>
          </Tabs>
        )}
      </div>

      {isAllStagesView && (
        <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 [scrollbar-width:none]">
          {[
            { id: 'ALL', label: 'All Leads', count: stageCounts.ALL },
            { id: 'lead', label: 'Lead', count: stageCounts.lead },
            { id: 'meeting', label: 'Meeting', count: stageCounts.meeting },
            { id: 'sample', label: 'Sample', count: stageCounts.sample },
            { id: 'tech', label: 'Tech Talk', count: stageCounts.tech },
            { id: 'negotiation', label: 'Negotiation', count: stageCounts.negotiation },
            { id: 'order', label: 'Order', count: stageCounts.order },
            { id: 'closed', label: 'Lost Lead', count: stageCounts.closed },
          ].map((st) => {
            const isSelected = selectedStageFilter.toLowerCase() === st.id.toLowerCase();
            return (
              <button
                key={st.id}
                onClick={() => {
                  setSelectedStageFilter(st.id);
                  table.setPageIndex(0);
                }}
                className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-[11px] font-heading font-bold uppercase tracking-wider transition-all whitespace-nowrap cursor-pointer shadow-xs ${
                  isSelected
                    ? 'bg-emerald-600 text-white shadow-sm shadow-emerald-500/20 ring-1 ring-emerald-600/30'
                    : 'bg-white hover:bg-slate-50 text-slate-600 border border-slate-200'
                }`}
              >
                <span>{st.label}</span>
                <span className={`px-1.5 py-0.5 rounded-full text-[9px] font-mono font-bold ${
                  isSelected ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-600'
                }`}>
                  {st.count || 0}
                </span>
              </button>
            );
          })}
        </div>
      )}

      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2.5">
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 w-full sm:max-w-2xl">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" size={16} />
          <Input
            placeholder="Search leads..."
            value={globalFilter}
            onChange={(e) => setGlobalFilter(e.target.value)}
            className="pl-9 bg-white border-border text-slate-900 font-sans text-xs h-9 shadow-sm focus-visible:ring-emerald-500/20 rounded-xl"
          />
        </div>
        <div className="w-full sm:w-60 z-[60] relative">
          <SearchableSelect 
            value={selectedSalesPerson} 
            onValueChange={setSelectedSalesPerson}
            options={salesPersonsList}
            allLabel="All Sales Persons"
          />
        </div>
      </div>
      <div className="flex gap-1.5 w-full sm:w-auto">
        <Button 
          variant={showFilters || activeFiltersCount > 0 ? "default" : "outline"}
          onClick={() => setShowFilters(prev => !prev)}
          className={`h-9 shadow-sm grow sm:grow-0 flex items-center justify-center gap-1.5 px-3 rounded-xl transition-all ${
            showFilters || activeFiltersCount > 0
              ? 'bg-emerald-50 border-emerald-300 text-emerald-600 hover:bg-emerald-100'
              : 'bg-white border-border text-slate-500 hover:text-slate-900'
          }`}
        >
          <Filter size={15} />
          <span className="hidden leading-none sm:inline text-xs font-semibold">Filters</span>
          {activeFiltersCount > 0 && (
            <span className="bg-emerald-600 text-white text-[10px] rounded-full h-4 min-w-4 px-1 flex items-center justify-center font-bold">
              {activeFiltersCount}
            </span>
          )}
        </Button>
        <Button 
          variant="outline" 
          size="icon" 
          className="bg-white border-border text-slate-600 hover:text-slate-900 shadow-sm grow sm:grow-0 h-9 w-9 rounded-xl"
          onClick={handleDownloadCSV}
          title="Download CSV"
        >
          <Download size={16} />
        </Button>
        <Button 
          variant="outline" 
          size="icon" 
          className="bg-white border-border text-slate-600 hover:text-slate-900 shadow-sm grow sm:grow-0 h-9 w-9 rounded-xl"
          onClick={() => {
            setIsSyncing(true);
            window.dispatchEvent(new CustomEvent('crm_leads_refresh'));
            setTimeout(() => setIsSyncing(false), 800);
          }}
          disabled={isSyncing}
          title="Manual Refresh"
        >
          <RefreshCw size={16} className={isSyncing ? "animate-spin text-emerald-500" : ""} />
        </Button>
        <Button 
          onClick={() => setIsNewLeadDialogOpen(true)}
          className="bg-emerald-600 hover:bg-emerald-700 text-white border-0 shadow-md shadow-emerald-500/20 font-heading font-medium text-[10px] uppercase tracking-widest gap-1.5 grow sm:grow-0 h-9 px-4 rounded-xl"
        >
          <Plus size={15} />
          <span className="hidden sm:inline">Add Lead</span>
          <span className="sm:hidden">Add</span>
        </Button>
      </div>
    </div>

    {showFilters && (
      <div className="bg-slate-50/50 border border-slate-300/85 rounded-xl p-3 sm:p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 animate-in slide-in-from-top-4 duration-300">
        <div className="space-y-1">
          <label className="text-[10px] font-bold text-slate-500 uppercase tracking-widest font-heading">Lead Source</label>
          <Select value={selectedSource} onValueChange={setSelectedSource}>
            <SelectTrigger className="bg-white border-border text-slate-900 h-9 rounded-xl shadow-sm focus:ring-emerald-500/20 font-sans text-xs">
              <SelectValue placeholder="All Sources" />
            </SelectTrigger>
            <SelectContent className="bg-white">
              <SelectItem value="ALL">All Sources</SelectItem>
              {sourcesList.map(src => (
                <SelectItem key={src} value={src}>{src}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-1">
          <label className="text-[10px] font-bold text-slate-500 uppercase tracking-widest font-heading">Product / Item</label>
          <Select value={selectedProduct} onValueChange={setSelectedProduct}>
            <SelectTrigger className="bg-white border-border text-slate-900 h-9 rounded-xl shadow-sm focus:ring-emerald-500/20 font-sans text-xs">
              <SelectValue placeholder="All Products" />
            </SelectTrigger>
            <SelectContent className="bg-white">
              <SelectItem value="ALL">All Products</SelectItem>
              {productsList.map(prod => (
                <SelectItem key={prod} value={prod}>{prod}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-1">
          <label className="text-[10px] font-bold text-slate-500 uppercase tracking-widest font-heading">From Date (Timestamp)</label>
          <Input 
            type="date"
            value={fromDate}
            onChange={(e) => setFromDate(e.target.value)}
            className="bg-white border-border text-slate-900 h-9 rounded-xl shadow-sm focus-visible:ring-emerald-500/20 font-sans text-xs"
          />
        </div>

        <div className="space-y-1 flex flex-col justify-between">
          <div className="space-y-1">
            <label className="text-[10px] font-bold text-slate-500 uppercase tracking-widest font-heading">To Date (Timestamp)</label>
            <Input 
              type="date"
              value={toDate}
              onChange={(e) => setToDate(e.target.value)}
              className="bg-white border-border text-slate-900 h-9 rounded-xl shadow-sm focus-visible:ring-emerald-500/20 font-sans text-xs"
            />
          </div>
        </div>

        {activeFiltersCount > 0 && (
          <div className="sm:col-span-2 lg:col-span-4 flex items-center justify-end pt-1">
            <Button 
              variant="ghost" 
              onClick={() => {
                setSelectedSalesPerson('ALL');
                setSelectedSource('ALL');
                setSelectedProduct('ALL');
                setFromDate('');
                setToDate('');
              }}
              className="text-xs font-semibold text-rose-600 hover:text-rose-700 hover:bg-rose-50 h-8 px-3 rounded-lg flex items-center gap-1.5"
            >
              Reset All Filters
            </Button>
          </div>
        )}
      </div>
    )}
    
    <NewLeadDialog 
      isOpen={isNewLeadDialogOpen} 
      onClose={() => setIsNewLeadDialogOpen(false)} 
      onSuccess={fetchData} 
    />

    <div className="md:rounded-xl md:border md:border-border md:bg-white overflow-hidden md:shadow-sm">
      <div className="hidden md:block overflow-x-auto text-slate-900">
        <Table>
        <TableHeader className="bg-slate-50 border-b border-slate-200">
          {table.getHeaderGroups().map((headerGroup) => (
            <TableRow key={headerGroup.id} className="hover:bg-transparent border-none">
              {headerGroup.headers.map((header) => (
                <TableHead key={header.id} className={`text-slate-700 font-heading font-semibold uppercase text-[10px] tracking-widest py-2.5 h-10 ${(header.column.columnDef.meta as any)?.className || ''}`}>
                  {header.isPlaceholder
                    ? null
                    : flexRender(header.column.columnDef.header, header.getContext())}
                </TableHead>
              ))}
            </TableRow>
          ))}
        </TableHeader>
        <TableBody>
          {loading && data.length === 0 ? (
            [1, 2, 3, 4, 5].map((i) => (
              <TableRow key={i}>
                {columns.map((col: any, index) => (
                  <TableCell key={index} className={`py-2.5 ${col.meta?.className || ''}`}>
                    <Skeleton className="h-5 w-full rounded" />
                  </TableCell>
                ))}
              </TableRow>
            ))
          ) : table.getRowModel().rows?.length ? (
            table.getRowModel().rows.map((row) => (
              <TableRow
                key={row.id}
                className="border-slate-100 hover:bg-slate-50/50 transition-colors cursor-pointer group"
                onClick={() => setSelectedLead(row.original)}
              >
                {row.getVisibleCells().map((cell) => (
                  <TableCell key={cell.id} className={`py-2 ${(cell.column.columnDef.meta as any)?.className || ''}`}>
                    {flexRender(cell.column.columnDef.cell, cell.getContext())}
                  </TableCell>
                ))}
              </TableRow>
            ))
          ) : (
            <TableRow>
              <TableCell colSpan={columns.length} className="h-24 text-center py-4">
                <div className="flex flex-col items-center justify-center space-y-2">
                  <span className="text-slate-600 italic text-sm font-medium">{emptyMessage}</span>
                  {activeFiltersCount > 0 && (
                    <Button 
                      variant="outline" 
                      onClick={() => {
                        setSelectedSalesPerson('ALL');
                        setSelectedSource('ALL');
                        setSelectedProduct('ALL');
                        setFromDate('');
                        setToDate('');
                      }}
                      className="bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs h-8 border border-slate-300 rounded-lg px-3 shadow-sm font-semibold transition"
                    >
                      Clear Active Filters
                    </Button>
                  )}
                </div>
              </TableCell>
            </TableRow>
          )}
        </TableBody>
      </Table>
      </div>

      {/* Mobile Card Layout */}
      <div className="md:hidden flex flex-col gap-2 text-slate-900">
        {loading && data.length === 0 ? (
          [1, 2, 3, 4, 5].map((i) => (
            <div key={i} className="p-3 rounded-xl border border-slate-200 bg-white space-y-2">
              <Skeleton className="h-3.5 w-1/2 rounded" />
              <Skeleton className="h-3.5 w-3/4 rounded" />
            </div>
          ))
        ) : table.getRowModel().rows?.length ? (
          table.getRowModel().rows.map((row) => {
            const leadId = row.original.id || row.original.Id || '';
            const company = row.original['Party Name'] || row.original.company_name || 'Unknown';
            const contact = row.original['Person Name'] || row.original.contact_person || '';
            const mobileNo = row.original['Mobile No. '] || row.original.mobile || '';
            const district = row.original.District || '';
            const status = row.original.status as string;
            const priority = row.original.priority || '';
            const createdAt = formatDateToDMY(row.original.timestamp || row.original.Timestamp || row.original['Timestamp'] || row.original.created_at);
            const followUpDate = row.original['Follow Up date'] || row.original.followup_date;
            const rescheduleDate = row.original.reschedule_date || row.original['Reschedule Date'];
            const plannedDate = historyConfig
              ? ((row.original as any)[stageTab === 'history' ? historyConfig.actualKey : historyConfig.plannedKey])
              : null;
            const stageDateLabel = hasHistoryTab && stageTab === 'history' ? 'Done' : 'Planned';
            const priorityColors: Record<string, string> = {
              CRITICAL: 'bg-rose-100 text-rose-700',
              HIGH: 'bg-orange-100 text-orange-700',
              MEDIUM: 'bg-amber-100 text-amber-700',
              LOW: 'bg-slate-100 text-slate-500',
            };
            const stageColors: Record<string, string> = {
              COLD: 'bg-slate-100 text-slate-600',
              LEAD: 'bg-blue-100 text-blue-700',
              MEETING: 'bg-violet-100 text-violet-700',
              SAMPLE: 'bg-teal-100 text-teal-700',
              TECHNICAL_DISCUSSION: 'bg-cyan-100 text-cyan-700',
              NEGOTIATION: 'bg-amber-100 text-amber-700',
              ORDER: 'bg-emerald-100 text-emerald-700',
              CLOSED: 'bg-rose-100 text-rose-700',
            };
            return (
              <div
                key={row.id}
                className="rounded-xl border border-slate-200 bg-white shadow-xs overflow-hidden cursor-pointer active:scale-[0.99] transition-transform"
                onClick={() => setSelectedLead(row.original)}
              >
                {/* Card Header */}
                <div className="px-3 pt-2.5 pb-1.5 flex items-start justify-between gap-2">
                  <div className="flex-1 min-w-0">
                    <div className="font-heading font-bold text-slate-900 text-[13.5px] leading-tight truncate">{company}</div>
                    {contact && <div className="text-[11px] text-slate-500 font-medium mt-0.5 truncate">{contact}</div>}
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    {isAllStagesView ? (
                      <span className={`text-[9px] font-heading font-bold uppercase px-2 py-0.5 rounded-full border ${getLeadCurrentStage(row.original).bg} ${getLeadCurrentStage(row.original).color} ${getLeadCurrentStage(row.original).border}`}>
                        {getLeadCurrentStage(row.original).label}
                      </span>
                    ) : status ? (
                      <span className={`text-[9px] font-bold uppercase px-2 py-0.5 rounded-full ${stageColors[status] || 'bg-emerald-100 text-emerald-700'}`}>
                        {status.replace('_', ' ')}
                      </span>
                    ) : null}
                    {priority && (
                      <span className={`text-[9px] font-bold uppercase px-1.5 py-0.5 rounded-full ${priorityColors[priority] || 'bg-slate-100 text-slate-500'}`}>
                        {priority}
                      </span>
                    )}
                  </div>
                </div>

                {/* Info Row */}
                <div className="px-3 pb-2 flex flex-wrap items-center gap-x-3 gap-y-1">
                  {mobileNo && (
                    <div className="flex items-center gap-1.5">
                      <a
                        href={`tel:${String(mobileNo).replace(/\D/g, '')}`}
                        className="flex items-center justify-center w-6 h-6 bg-emerald-500 text-white rounded-full shadow-xs active:scale-95 transition-transform"
                        onClick={(e) => e.stopPropagation()}
                        title="Call"
                      >
                        <Phone size={11} />
                      </a>
                      <span className="text-xs font-semibold text-slate-700 tracking-tight">{mobileNo}</span>
                    </div>
                  )}
                  {createdAt && (
                    <div className="flex items-center gap-1 text-[11px] text-slate-400">
                      <Calendar size={10} className="shrink-0" />
                      <span>{createdAt}</span>
                    </div>
                  )}
                  {district && (
                    <div className="flex items-center gap-1 text-[10px] font-semibold text-slate-600 bg-slate-100 px-1.5 py-0.5 rounded-full">
                      <MapPin size={9} className="shrink-0 text-slate-400" />
                      {district}
                    </div>
                  )}
                </div>

                {/* Follow-up / Stage date row */}
                {(followUpDate || plannedDate || rescheduleDate) && (
                  <div className="px-3 pb-2 flex flex-wrap gap-1.5">
                    {stage?.toLowerCase() === 'cold' && followUpDate && (
                      <div className="flex items-center gap-1 text-[10px] font-bold text-emerald-700 bg-emerald-50 border border-emerald-100 px-2 py-0.5 rounded-full">
                        <Calendar size={10} />
                        Follow Up: {formatDateToDMY(followUpDate)}
                      </div>
                    )}
                    {plannedDate && (
                      <div className="flex items-center gap-1 text-[10px] font-semibold text-slate-600 bg-slate-50 border border-slate-200 px-2 py-0.5 rounded-full">
                        <Calendar size={10} />
                        {stageDateLabel}: {formatDateToDMY(plannedDate)}
                      </div>
                    )}
                    {rescheduleDate && (
                      <div className="flex items-center gap-1 text-[10px] font-bold text-rose-700 bg-rose-50 border border-rose-100 px-2 py-0.5 rounded-full">
                        <Calendar size={10} />
                        Reschedule: {formatDateToDMY(rescheduleDate)}
                      </div>
                    )}
                  </div>
                )}

                {/* Action Row */}
                <div
                  className="px-3 py-1.5 border-t border-slate-100 bg-slate-50/70 flex items-center justify-between gap-2"
                  onClick={(e) => e.stopPropagation()}
                >
                  <span className="text-[10px] font-mono font-semibold text-slate-400 truncate">{leadId}</span>
                  <div className="flex items-center gap-0.5">
                    {(() => {
                      const actionCell = row.getVisibleCells().find(c => c.column.id === 'actions');
                      return actionCell ? flexRender(actionCell.column.columnDef.cell, actionCell.getContext()) : null;
                    })()}
                  </div>
                </div>
              </div>
            );
          })
        ) : (
          <div className="p-8 flex flex-col items-center justify-center space-y-3">
             <span className="text-slate-600 italic text-sm font-medium">{emptyMessage}</span>
             {activeFiltersCount > 0 && (
                <Button 
                  variant="outline" 
                  onClick={() => {
                    setSelectedSalesPerson('ALL');
                    setSelectedSource('ALL');
                    setSelectedProduct('ALL');
                    setFromDate('');
                    setToDate('');
                  }}
                  className="bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs h-8 border border-slate-300 rounded-lg px-3 shadow-sm font-semibold transition mt-2"
                >
                  Clear Active Filters
                </Button>
             )}
          </div>
        )}
      </div>
    </div>
    
    <div className="flex items-center justify-end px-2">
      <div className="flex items-center space-x-2">
        <Button
          variant="outline"
          size="sm"
          onClick={() => table.previousPage()}
          disabled={!table.getCanPreviousPage()}
          className="bg-white border-border text-slate-600 disabled:opacity-30 h-8 font-bold text-[10px] uppercase tracking-wider"
        >
          Prev
        </Button>
        <Button
          variant="outline"
          size="sm"
          onClick={() => table.nextPage()}
          disabled={!table.getCanNextPage()}
          className="bg-white border-border text-slate-600 disabled:opacity-30 h-8 font-bold text-[10px] uppercase tracking-wider"
        >
          Next
        </Button>
      </div>
    </div>

      <LeadDetailsSheet 
         lead={selectedLead} 
         isOpen={!!selectedLead} 
         onClose={() => setSelectedLead(null)} 
         onUpdate={(updatedLead) => {
           if (updatedLead?.id) {
             handleLeadFormSuccess(updatedLead);
             setSelectedLead(updatedLead);
           } else {
             fetchData(true);
           }
         }}
         currentStageView={stage}
      />

      <ColdLeadFormDialog
        lead={selectedColdLeadForForm}
        isOpen={!!selectedColdLeadForForm}
        onClose={() => {
          setSelectedColdLeadForForm(null);
          setPromoteTargetStage(undefined);
        }}
        onSuccess={handleLeadFormSuccess}
        promoteToStage={promoteTargetStage}
        currentStageView={stage}
      />

      <Dialog open={!!rescheduleLogLead} onOpenChange={(open) => !open && setRescheduleLogLead(null)}>
        <DialogContent className="max-w-lg bg-white border-none shadow-2xl rounded-2xl p-6">
          <DialogHeader className="mb-3 border-b border-slate-100 pb-3">
            <div className="flex items-center justify-between">
              <DialogTitle className="text-lg font-heading font-semibold text-slate-900 flex items-center gap-2">
                <CalendarClock size={22} className="text-rose-600" /> Reschedule History
              </DialogTitle>
              {rescheduleLogs.length > 0 && (
                <Badge className="bg-rose-100 text-rose-800 border-none font-bold text-xs px-2.5 py-0.5">
                  {rescheduleLogs.length} {rescheduleLogs.length === 1 ? 'Record' : 'Records'}
                </Badge>
              )}
            </div>
            {rescheduleLogLead && (
              <p className="text-xs text-slate-500 font-medium mt-1">
                Company: <span className="font-semibold text-slate-800">{rescheduleLogLead.company_name || rescheduleLogLead['Party Name']}</span>
              </p>
            )}
          </DialogHeader>
          <div className="max-h-[60vh] overflow-y-auto pr-1 space-y-3">
            {isLoadingLogs ? (
              <div className="space-y-3">
                <Skeleton className="h-24 w-full rounded-xl bg-slate-100" />
                <Skeleton className="h-24 w-full rounded-xl bg-slate-100" />
              </div>
            ) : rescheduleLogs.length > 0 ? (
              <div className="space-y-3">
                {rescheduleLogs.map((log: any, idx: number) => {
                  const rDate = log.reschedule_date || log['Reschedule Date'] || log['reschedule_date'];
                  const rStage = log.stage || log.Stage || 'MEETING';
                  const rRemark = log.remark || log.Remark || log.remarks;
                  const rUser = log.sales_person || log.user_id || log['Sales Person'];
                  const rTime = log.timestamp || log.Timestamp || log.created_at;

                  return (
                    <div key={idx} className="bg-slate-50 border border-slate-200/80 rounded-xl p-4 hover:border-rose-200 transition-colors space-y-2">
                      <div className="flex items-center justify-between flex-wrap gap-2">
                        <div className="flex items-center gap-2">
                          <span className="font-extrabold text-rose-700 bg-rose-100 px-2 py-0.5 rounded text-[10px]">
                            #{rescheduleLogs.length - idx}
                          </span>
                          <Badge variant="outline" className="bg-white text-indigo-700 font-bold uppercase text-[10px] border-indigo-200">
                            {rStage.replace(/_/g, ' ')}
                          </Badge>
                        </div>
                        <span className="text-[11px] font-medium text-slate-400">
                          Logged: {formatDateToDMY(rTime) || rTime || '-'}
                        </span>
                      </div>

                      <div className="flex items-center gap-2 text-xs font-semibold text-slate-800">
                        <span className="text-slate-500">New Scheduled Date:</span>
                        <span className="text-rose-600 font-bold bg-rose-50 px-2 py-0.5 rounded border border-rose-100">
                          {formatDateToDMY(rDate) || rDate || '-'}
                        </span>
                      </div>

                      {rRemark ? (
                        <div className="bg-white p-2.5 rounded-lg border border-slate-100 text-xs">
                          <span className="text-[10px] uppercase font-bold text-slate-400 block mb-0.5">Remark:</span>
                          <p className="text-slate-700 italic font-medium">"{rRemark}"</p>
                        </div>
                      ) : null}

                      {rUser && (
                        <div className="text-[10px] text-slate-500 text-right pt-0.5 border-t border-slate-100/60">
                          By: <span className="font-semibold text-slate-700">{rUser}</span>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="text-center py-10 flex flex-col items-center gap-2">
                <Calendar size={32} className="text-slate-200 mb-1" />
                <p className="text-slate-600 font-semibold text-sm">No reschedule history found</p>
                <p className="text-xs text-slate-400">Previous reschedules will appear here once logged.</p>
              </div>
            )}
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
