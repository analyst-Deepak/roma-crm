import React, { ReactNode, useState, useEffect, useMemo, useRef } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  LayoutDashboard, 
  Users, 
  Kanban, 
  Table as TableIcon, 
  BarChart3, 
  Settings, 
  LogOut,
  ChevronRight,
  PlusCircle,
  Search,
  Bell,
  Snowflake,
  UserPlus,
  Calendar,
  Cpu,
  Handshake,
  ShoppingCart,
  X,
  Menu,
  Home,
  Clock,
  Layers,
  CheckCircle2,
  PhoneCall,
  Package,
  XCircle,
  ClipboardCheck,
  PanelLeftClose,
  PanelLeftOpen
} from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import { Button } from './ui/button';
import { Separator } from './ui/separator';
import { Avatar, AvatarFallback, AvatarImage } from './ui/avatar';
import { Input } from './ui/input';
import { Badge } from './ui/badge';
import { Sheet, SheetContent, SheetTrigger, SheetTitle, SheetDescription } from './ui/sheet';
import { Dialog, DialogContent, DialogTrigger, DialogHeader, DialogTitle } from './ui/dialog';
import NewLeadDialog from './NewLeadDialog';
import LeadDetailsSheet from './LeadDetailsSheet';
import { useDebounce } from '../hooks/useDebounce';
import { useApi } from '../lib/api';
import { safeGetItem, safeSetItem } from '../lib/storage';
import { formatDateToDMY, getEmbeddableUrl } from '../lib/utils';
import { toast } from 'sonner';

interface LayoutProps {
  children: ReactNode;
}

function ProfilePictureDialog({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const { request } = useApi();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isUploadingDP, setIsUploadingDP] = useState(false);

  const handleAvatarClick = () => {
    if (isUploadingDP) return;
    fileInputRef.current?.click();
  };

  const handleDPUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsUploadingDP(true);
    const toastId = toast.loading('Uploading profile picture...');
    try {
      const formData = new FormData();
      formData.append('file', file);
      const uploadRes = await request('/api/upload', {
        method: 'POST',
        body: formData
      });
      if (uploadRes && uploadRes.webViewLink) {
        await request('/api/users/profile', {
          method: 'POST',
          body: JSON.stringify({ profile_url: uploadRes.webViewLink })
        });
        toast.success('Profile picture updated!', { id: toastId });
        
        if (user) {
          const updatedUser = { ...user, profile_url: uploadRes.webViewLink };
          localStorage.setItem('crm_user', JSON.stringify(updatedUser));
          window.location.reload(); 
        }
      }
    } catch (err: any) {
      toast.error(err.message || 'Failed to update profile picture', { id: toastId });
    } finally {
      setIsUploadingDP(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  return (
    <Dialog>
      <DialogTrigger asChild>
        {children}
      </DialogTrigger>
      <DialogContent className="bg-slate-900 border-slate-800 text-white max-w-sm rounded-3xl p-6 overflow-hidden">
        <DialogHeader className="mb-4">
           <DialogTitle className="text-center font-heading text-xl">Profile Picture</DialogTitle>
        </DialogHeader>
        <div className="flex flex-col items-center gap-6">
          <div className="w-48 h-48 rounded-full overflow-hidden border-4 border-emerald-500/30 relative shadow-2xl">
            {user?.profile_url ? (
              <img src={getEmbeddableUrl(user.profile_url)} referrerPolicy="no-referrer" alt={user?.name} className="w-full h-full object-cover" />
            ) : (
              <div className="w-full h-full bg-gradient-to-tr from-emerald-600 to-teal-600 flex items-center justify-center text-6xl font-heading font-bold text-white">
                {user?.name?.charAt(0)}
              </div>
            )}
          </div>
          
          <div className="w-full flex justify-center">
            <input 
              type="file" 
              ref={fileInputRef} 
              className="hidden" 
              accept="image/*" 
              onChange={handleDPUpload} 
            />
            <Button onClick={handleAvatarClick} disabled={isUploadingDP} className="bg-emerald-600 hover:bg-emerald-700 w-full font-heading uppercase tracking-widest h-12 rounded-xl">
              {isUploadingDP ? 'Uploading...' : 'Change Picture'}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

const DEFAULT_PAGE_VISIBILITY: Record<string, boolean> = {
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

export function Sidebar({ className, onNewLead, isMobile, onNavItemClick, collapsed = false, onToggleCollapse, stageCounts, pageVisibility = DEFAULT_PAGE_VISIBILITY }: { className?: string, onNewLead: () => void, isMobile?: boolean, onNavItemClick?: () => void, collapsed?: boolean, onToggleCollapse?: () => void, stageCounts?: Record<string, number>, pageVisibility?: Record<string, boolean> }) {
  const { user, logout } = useAuth();
  const location = useLocation();

  const menuItems = [
    { name: 'Dashboard', icon: Home, path: '/' },
    { name: 'Reports', icon: BarChart3, path: '/reports', visKey: 'reports' },
    { name: 'Meeting Checklist', icon: ClipboardCheck, path: '/meeting-checklist', visKey: 'meetingChecklist' },
    { name: 'To Do List', icon: CheckCircle2, path: '/todo', visKey: 'todoList' },
    { name: 'Other', icon: Layers, path: '/other', visKey: 'other' },
    { name: 'User Management', icon: Users, path: '/users', roles: ['ADMIN', 'CRM'] },
    { name: 'Settings', icon: Settings, path: '/settings' },
  ];

  const pipelineStages = [
    { key: 'all', name: 'All Leads', icon: Layers, path: '/pipeline/all', visKey: 'allLeads' },
    { key: 'lead', name: 'Lead', icon: UserPlus, path: '/pipeline/lead', visKey: 'lead' },
    { key: 'meeting', name: 'Meeting', icon: Calendar, path: '/pipeline/meeting', visKey: 'meeting' },
    { key: 'sample', name: 'Sample', icon: Package, path: '/pipeline/sample', visKey: 'sample' },
    { key: 'tech', name: 'Technical Discussion', icon: Cpu, path: '/pipeline/tech', visKey: 'tech' },
    { key: 'negotiation', name: 'Negotiation', icon: Handshake, path: '/pipeline/negotiation', visKey: 'negotiation' },
    { key: 'order', name: 'Order', icon: ShoppingCart, path: '/pipeline/order', visKey: 'order' },
    { key: 'closed', name: 'Lost Lead', icon: XCircle, path: '/pipeline/closed', visKey: 'closed' },
  ];

  const filteredMenu = menuItems.filter(item => {
    const roleAllowed = !item.roles || (user && item.roles.includes(user.role));
    const pageVisible = !item.visKey || pageVisibility[item.visKey] !== false;
    return roleAllowed && pageVisible;
  });

  const visiblePipelineStages = pipelineStages.filter(stage => pageVisibility[stage.visKey] !== false);

  return (
    <div className={`flex flex-col h-full bg-[#041210] text-slate-400 transition-all duration-300 ${!isMobile ? (collapsed ? 'w-[74px] border-r border-emerald-950/60' : 'w-64 border-r border-emerald-950/60') : 'w-full'} ${className}`}>
        <div className={`flex items-center ${collapsed && !isMobile ? 'flex-col gap-2 px-2 py-4' : 'justify-between px-4 py-4'} `}>
          <Link to="/" className="flex items-center gap-2.5 group min-w-0">
            {collapsed && !isMobile ? (
              <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-emerald-500 to-teal-600 flex items-center justify-center shadow-md shadow-emerald-500/20 border border-emerald-400/25 shrink-0">
                <span className="font-heading font-black text-white text-base tracking-tight">R</span>
              </div>
            ) : (
              <div className="flex items-center gap-2.5 py-0.5">
                <img src="/romas-logo.png" alt="ROMAS" className="h-7 w-auto object-contain" />
                <span className="h-4 w-px bg-white/15" />
                <span className="text-[10px] font-heading font-bold uppercase tracking-[0.2em] text-emerald-400">CRM</span>
              </div>
            )}
          </Link>
          {!isMobile && onToggleCollapse && (
            <button
              type="button"
              onClick={onToggleCollapse}
              title={collapsed ? 'Expand Sidebar' : 'Collapse Sidebar'}
              className="w-8 h-8 rounded-lg bg-white/[0.07] hover:bg-emerald-500/20 border border-white/10 hover:border-emerald-400/40 text-slate-300 hover:text-emerald-300 shadow-sm flex items-center justify-center transition-all duration-200 hover:scale-105 active:scale-95 shrink-0 cursor-pointer"
            >
              {collapsed ? <PanelLeftOpen size={15} /> : <PanelLeftClose size={15} />}
            </button>
          )}
        </div>
        
        <div className={`${collapsed && !isMobile ? 'px-2.5 mb-4' : 'px-4 mb-5'} relative`}>
          <div className="absolute inset-x-4 -top-2 h-px bg-gradient-to-r from-transparent via-emerald-800 to-transparent opacity-50" />
          <Button 
            title="New Lead"
            className={`w-full relative overflow-hidden group bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white border-0 shadow-[0_0_20px_rgba(5,150,105,0.25)] hover:shadow-[0_0_25px_rgba(5,150,105,0.4)] rounded-xl transition-all duration-300 transform hover:-translate-y-[1px] ${
              collapsed && !isMobile ? 'justify-center px-0 h-10' : 'justify-start gap-3 py-5'
            }`}
            onClick={onNewLead}
          >
            <div className="absolute inset-0 bg-[linear-gradient(to_right,rgba(255,255,255,0)_0%,rgba(255,255,255,0.1)_50%,rgba(255,255,255,0)_100%)] translate-x-[-100%] group-hover:translate-x-[100%] transition-transform duration-1000" />
            <div className="flex items-center gap-3 z-10 relative">
              <div className={`${collapsed && !isMobile ? 'p-0' : 'p-1.5 bg-white/10 rounded-lg'} group-hover:scale-110 transition-transform duration-300`}>
                <PlusCircle size={18} strokeWidth={2.5} />
              </div>
              {(!collapsed || isMobile) && <span className="text-sm font-heading font-bold tracking-[0.1em]">NEW LEAD</span>}
            </div>
          </Button>
        </div>

      <nav className={`flex-1 ${collapsed && !isMobile ? 'px-2' : 'px-4'} py-2 space-y-1 overflow-y-auto overflow-x-hidden [scrollbar-width:thin] [scrollbar-color:#334155_transparent] [&::-webkit-scrollbar]:w-1.5 [&::-webkit-scrollbar-thumb]:bg-slate-700 [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-track]:bg-transparent hover:[&::-webkit-scrollbar-thumb]:bg-slate-600`}>
        {(!collapsed || isMobile) ? (
          <div className="text-[11px] font-heading uppercase tracking-wider text-slate-200 font-extrabold px-3 mb-2 mt-1 border-l-2 border-emerald-500/50 ml-1 pl-2">Main Menu</div>
        ) : (
          <div className="my-1.5 border-t border-emerald-950/60" />
        )}
        {filteredMenu.filter(i => i.name === 'Dashboard' || i.name === 'Reports' || i.name === 'Meeting Checklist' || i.name === 'To Do List' || i.name === 'Other').map((item) => {
          const isActive = location.pathname === item.path;
          const label = item.name === 'Dashboard' ? 'Home' : item.name;
          return (
            <Link key={item.path} to={item.path} onClick={onNavItemClick} title={collapsed && !isMobile ? label : undefined} className="block relative">
              {isActive && (
                <motion.div
                  layoutId="sidebarHighlight"
                  className="absolute inset-0 bg-emerald-600/15 rounded-xl border border-emerald-500/15"
                  transition={{ type: "spring", stiffness: 350, damping: 28 }}
                />
              )}
              <div className={`
                relative flex items-center ${collapsed && !isMobile ? 'justify-center px-2 py-2.5' : 'gap-3 px-3 py-2.5'} rounded-xl transition-all duration-200 z-10
                ${isActive 
                  ? 'text-white font-heading font-semibold' 
                  : 'hover:bg-slate-800/20 text-slate-400 hover:text-slate-200 font-heading font-medium'}
              `}>
                <item.icon size={19} className={isActive ? 'text-emerald-400' : ''} />
                {(!collapsed || isMobile) && <span className="text-sm">{label}</span>}
                {isActive && (!collapsed || isMobile) && (
                  <motion.div 
                    layoutId="sidebarActiveDot"
                    className="ml-auto w-1.5 h-1.5 bg-emerald-400 rounded-full shadow-[0_0_8px_rgba(16,185,129,0.6)]" 
                  />
                )}
              </div>
            </Link>
          );
        })}

        {visiblePipelineStages.length > 0 && (
          (!collapsed || isMobile) ? (
            <div className="text-[11px] font-heading uppercase tracking-wider text-slate-200 font-extrabold px-3 mb-2 mt-6 border-l-2 border-emerald-500/50 ml-1 pl-2">Lead Tracking</div>
          ) : (
            <div className="my-2 border-t border-emerald-950/60" />
          )
        )}
        {visiblePipelineStages.map((item) => {
          const isActive = location.pathname === item.path;
          const count = stageCounts ? (stageCounts[item.key] ?? 0) : 0;
          return (
            <Link key={item.path} to={item.path} onClick={onNavItemClick} title={collapsed && !isMobile ? `${item.name} (${count})` : undefined} className="block relative">
              {isActive && (
                <motion.div
                  layoutId="sidebarHighlight"
                  className="absolute inset-0 bg-emerald-600/15 rounded-xl border border-emerald-500/15"
                  transition={{ type: "spring", stiffness: 350, damping: 28 }}
                />
              )}
              <div className={`
                relative flex items-center ${collapsed && !isMobile ? 'justify-center px-2 py-2.5' : 'gap-3 px-3 py-2.5'} rounded-xl transition-all duration-200 z-10
                ${isActive 
                  ? 'text-white font-heading font-semibold' 
                  : 'hover:bg-slate-800/20 text-slate-400 hover:text-slate-200 font-heading font-medium'}
              `}>
                <div className="relative shrink-0">
                  <item.icon size={19} className={isActive ? 'text-emerald-400' : ''} />
                  {collapsed && !isMobile && count > 0 && (
                    <span className="absolute -top-1.5 -right-2 min-w-[14px] h-[14px] px-1 rounded-full bg-emerald-500 text-[#041210] text-[9px] font-mono font-bold flex items-center justify-center leading-none">
                      {count > 99 ? '99+' : count}
                    </span>
                  )}
                </div>
                {(!collapsed || isMobile) && <span className="text-sm truncate">{item.name}</span>}
                {(!collapsed || isMobile) && (
                  <span className={`ml-auto px-1.5 py-0.5 rounded-full text-[10px] font-mono font-bold leading-none ${
                    isActive
                      ? 'bg-emerald-500/25 text-emerald-300 border border-emerald-400/30'
                      : count > 0
                        ? 'bg-white/10 text-slate-200'
                        : 'bg-white/[0.04] text-slate-500'
                  }`}>
                    {count}
                  </span>
                )}
              </div>
            </Link>
          );
        })}

        {filteredMenu.some(i => i.name !== 'Dashboard' && i.name !== 'Reports' && i.name !== 'Meeting Checklist' && i.name !== 'To Do List' && i.name !== 'Other') && (
          (!collapsed || isMobile) ? (
            <div className="text-[11px] font-heading uppercase tracking-wider text-slate-200 font-extrabold px-3 mb-2 mt-6 border-l-2 border-emerald-500/50 ml-1 pl-2">Admin</div>
          ) : (
            <div className="my-2 border-t border-emerald-950/60" />
          )
        )}
        {filteredMenu.filter(i => i.name !== 'Dashboard' && i.name !== 'Reports' && i.name !== 'Meeting Checklist' && i.name !== 'To Do List' && i.name !== 'Other').map((item) => {
          const isActive = location.pathname === item.path;
          return (
            <Link key={item.path} to={item.path} onClick={onNavItemClick} title={collapsed && !isMobile ? item.name : undefined} className="block relative">
              {isActive && (
                <motion.div
                  layoutId="sidebarHighlight"
                  className="absolute inset-0 bg-emerald-600/15 rounded-xl border border-emerald-500/15"
                  transition={{ type: "spring", stiffness: 350, damping: 28 }}
                />
              )}
              <div className={`
                relative flex items-center ${collapsed && !isMobile ? 'justify-center px-2 py-2.5' : 'gap-3 px-3 py-2.5'} rounded-xl transition-all duration-200 z-10
                ${isActive 
                  ? 'text-white font-heading font-semibold' 
                  : 'hover:bg-slate-800/20 text-slate-400 hover:text-slate-200 font-heading font-medium'}
              `}>
                <item.icon size={19} className={isActive ? 'text-emerald-400' : ''} />
                {(!collapsed || isMobile) && <span className="text-sm">{item.name}</span>}
                {isActive && (!collapsed || isMobile) && (
                  <motion.div 
                    layoutId="sidebarActiveDot"
                    className="ml-auto w-1.5 h-1.5 bg-emerald-400 rounded-full shadow-[0_0_8px_rgba(16,185,129,0.6)]" 
                  />
                )}
              </div>
            </Link>
          );
        })}
      </nav>

      <div className={`${collapsed && !isMobile ? 'p-2.5' : 'p-4'} mt-auto border-t border-emerald-950/60 bg-[#041210]/50`}>
        <div className={`flex items-center ${collapsed && !isMobile ? 'justify-center mb-2' : 'gap-3 px-2 mb-3'}`}>
          <ProfilePictureDialog>
            <div className="relative group cursor-pointer">
              <Avatar className="w-9 h-9 ring-2 ring-emerald-500/20 transition-opacity group-hover:opacity-80">
                {user?.profile_url && <AvatarImage src={getEmbeddableUrl(user.profile_url)} referrerPolicy="no-referrer" alt={user?.name} className="object-cover" />}
                <AvatarFallback className="bg-gradient-to-tr from-emerald-600 to-teal-600 text-white font-heading font-bold">{user?.name?.charAt(0)}</AvatarFallback>
              </Avatar>
              <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity bg-black/40 rounded-full">
                <span className="text-[8px] text-white font-bold uppercase tracking-widest text-center leading-tight">View</span>
              </div>
            </div>
          </ProfilePictureDialog>
          {(!collapsed || isMobile) && (
            <div className="flex flex-col min-w-0">
              <span className="text-sm font-heading font-semibold text-white truncate">{user?.name}</span>
              <span className="text-[10px] font-heading uppercase text-emerald-400 tracking-wider font-bold truncate">{user?.role}</span>
            </div>
          )}
        </div>
        <Button 
          variant="ghost" 
          title={collapsed && !isMobile ? 'Logout' : undefined}
          className={`w-full ${collapsed && !isMobile ? 'justify-center px-0' : 'justify-start gap-3'} text-slate-500 hover:text-white hover:bg-rose-500/10 hover:text-rose-400 h-10 rounded-xl transition-all duration-200 font-heading font-medium`}
          onClick={logout}
        >
          <LogOut size={19} />
          {(!collapsed || isMobile) && <span className="text-xs uppercase tracking-wider">Logout</span>}
        </Button>
      </div>
    </div>
  );
}

export function Shell({ children }: LayoutProps) {
  const navigate = useNavigate();
  const [isNewLeadOpen, setIsNewLeadOpen] = useState(false);
  const [searchValue, setSearchValue] = useState('');
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
  const debouncedSearch = useDebounce(searchValue, 300);
  const location = useLocation();
  const scrollContainerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (scrollContainerRef.current) {
      scrollContainerRef.current.scrollTop = 0;
    }
  }, [location.pathname]);

  const { request } = useApi();
  const { user } = useAuth();
  const [leads, setLeads] = useState<any[]>([]);
  const [hasNotified, setHasNotified] = useState(false);
  const [isNotificationsOpen, setIsNotificationsOpen] = useState(false);
  const [notifFilter, setNotifFilter] = useState<'all' | 'unread'>('all');
  const [noticeText, setNoticeText] = useState('Loading notice text...');
  const [selectedSearchLead, setSelectedSearchLead] = useState<any | null>(null);
  const [pageVisibility, setPageVisibility] = useState<Record<string, boolean>>(() => {
    try {
      const saved = localStorage.getItem('crm_page_visibility');
      if (saved) return { ...DEFAULT_PAGE_VISIBILITY, ...JSON.parse(saved) };
    } catch {}
    return DEFAULT_PAGE_VISIBILITY;
  });

  useEffect(() => {
    let active = true;
    async function fetchPageVisibility() {
      try {
        const res = await request('/api/page-visibility');
        if (active && res && typeof res === 'object') {
          const merged = { ...DEFAULT_PAGE_VISIBILITY, ...res };
          setPageVisibility(merged);
          localStorage.setItem('crm_page_visibility', JSON.stringify(merged));
        }
      } catch (err) {
        console.error('Failed to fetch page visibility:', err);
      }
    }
    fetchPageVisibility();

    const handleVisibilityUpdate = (e: Event) => {
      const customEvent = e as CustomEvent<Record<string, boolean>>;
      if (customEvent.detail) {
        const merged = { ...DEFAULT_PAGE_VISIBILITY, ...customEvent.detail };
        setPageVisibility(merged);
        localStorage.setItem('crm_page_visibility', JSON.stringify(merged));
      }
    };
    window.addEventListener('crm_page_visibility_updated', handleVisibilityUpdate);
    return () => {
      active = false;
      window.removeEventListener('crm_page_visibility_updated', handleVisibilityUpdate);
    };
  }, [request]);

  const searchResults = useMemo(() => {
    if (!debouncedSearch || debouncedSearch.trim().length < 2) return [];
    const lowerQ = debouncedSearch.toLowerCase().trim();
    return leads.filter(l => {
      const name = String(l.company_name || l['Party Name'] || '').toLowerCase();
      const person = String(l.contact_person || l['Person Name'] || '').toLowerCase();
      const mob = String(l.mobile || l['Mobile No. '] || '').toLowerCase();
      const id = String(l.id || '').toLowerCase();
      return name.includes(lowerQ) || person.includes(lowerQ) || mob.includes(lowerQ) || id.includes(lowerQ);
    }).slice(0, 8); // show max 8 results
  }, [debouncedSearch, leads]);

  useEffect(() => {
    async function fetchNotice() {
      try {
        const res = await request('/api/notice');
        if (res && Object.prototype.hasOwnProperty.call(res, 'notice')) {
          setNoticeText(String(res.notice ?? ''));
        }
      } catch (err) {
        console.error('Failed to fetch notice:', err);
      }
    }
    fetchNotice();
    // Poll every 30 seconds for new notice updates
    const interval = setInterval(fetchNotice, 30000);
    return () => clearInterval(interval);
  }, [request]);

  const fetchLeads = async (silent = false) => {
    try {
      const endpoint = silent ? '/api/leads' : '/api/leads?force=true';
      const data = await request(endpoint, { silent });
      if (data && Array.isArray(data)) {
        setLeads(data);
        safeSetItem('crm_leads_cache', JSON.stringify(data));
      }
    } catch (err: any) {
      if (!silent) {
        console.error('Error fetching leads for layout notifications:', err);
      }
    }
  };

  useEffect(() => {
    const cached = safeGetItem('crm_leads_cache');
    if (cached) {
      try { setLeads(JSON.parse(cached)); } catch(e) {}
    }
    fetchLeads(false);
    
    // Background refresh for notifications every 30 seconds
    const interval = setInterval(() => {
      fetchLeads(true);
    }, 30000);
    
    return () => clearInterval(interval);
  }, [request]);

  useEffect(() => {
    const handleRefresh = () => {
      fetchLeads(true);
    };
    const handleSync = (e: any) => {
      if (e.detail && Array.isArray(e.detail)) {
        setLeads(e.detail);
      }
    };
    window.addEventListener('crm_leads_refresh', handleRefresh);
    window.addEventListener('crm_leads_updated', handleSync);
    return () => {
      window.removeEventListener('crm_leads_refresh', handleRefresh);
      window.removeEventListener('crm_leads_updated', handleSync);
    };
  }, [request]);

  const todayFollowups = useMemo(() => {
    const todayDMY = formatDateToDMY(new Date());
    return leads.filter(l => {
      const fd = l['Follow Up date'] || l.followup_date;
      return fd && formatDateToDMY(fd) === todayDMY;
    });
  }, [leads]);

  const todayMeetings = useMemo(() => {
    const todayDMY = formatDateToDMY(new Date());
    return leads.filter(l => {
      const stage = String(l.stage || l.status || '').toUpperCase();
      if (stage === 'CLOSED' || stage === 'ORDER') return false;
      const rescheduleVal = l.reschedule_date || l['Reschedule Date'];
      const rescheduleMatch = rescheduleVal && formatDateToDMY(rescheduleVal) === todayDMY;
      if (rescheduleMatch) return true;
      if (l.meeting_actual_date) return false;
      const plannedMatch = l.meeting_planned_date && formatDateToDMY(l.meeting_planned_date) === todayDMY;
      const followupMatch = l.meeting_followup_date && formatDateToDMY(l.meeting_followup_date) === todayDMY;
      return Boolean(plannedMatch || followupMatch);
    });
  }, [leads]);

  const todayNotifications = useMemo(() => {
    const todayDMY = formatDateToDMY(new Date());
    const map = new Map<string, any>();
    todayMeetings.forEach((l) => {
      const rescheduleVal = l.reschedule_date || l['Reschedule Date'];
      const isRescheduled = Boolean(rescheduleVal && formatDateToDMY(rescheduleVal) === todayDMY);
      map.set(String(l.id), { ...l, _notifType: isRescheduled ? 'RESCHEDULE' : 'MEETING' });
    });
    todayFollowups.forEach((l) => {
      const key = String(l.id);
      if (!map.has(key)) {
        map.set(key, { ...l, _notifType: 'FOLLOWUP' });
      }
    });
    return Array.from(map.values());
  }, [todayMeetings, todayFollowups]);

  const [pushPermission, setPushPermission] = useState<NotificationPermission | 'unsupported'>(() => {
    if (typeof window === 'undefined' || !('Notification' in window)) return 'unsupported';
    return Notification.permission;
  });

  const sendMeetingPushNotification = (meetingsList: any[]) => {
    if (typeof window === 'undefined' || !('Notification' in window)) return;
    if (Notification.permission !== 'granted' || meetingsList.length === 0) return;

    const todayDMY = formatDateToDMY(new Date());
    const storageKey = `crm_meeting_push_${todayDMY}`;
    let pushedIds: string[] = [];
    try {
      pushedIds = JSON.parse(localStorage.getItem(storageKey) || '[]');
    } catch {
      pushedIds = [];
    }

    const newMeetings = meetingsList.filter(m => !pushedIds.includes(String(m.id)));
    if (newMeetings.length === 0) return;

    const partyNames = newMeetings
      .map(m => m['Party Name'] || m.company_name || 'Client')
      .slice(0, 3)
      .join(', ');
    const extraCount = newMeetings.length > 3 ? ` +${newMeetings.length - 3} more` : '';

    try {
      const notif = new Notification(`📅 Meeting Today (${newMeetings.length})`, {
        body: `Scheduled meeting with: ${partyNames}${extraCount}`,
        icon: '/romas-logo.jpg',
        tag: `crm-meeting-${todayDMY}`
      });
      notif.onclick = () => {
        window.focus();
        navigate('/pipeline/meeting');
        notif.close();
      };
      const updatedIds = Array.from(new Set([...pushedIds, ...newMeetings.map(m => String(m.id))]));
      localStorage.setItem(storageKey, JSON.stringify(updatedIds));
    } catch (err) {
      console.error('Push notification failed:', err);
    }
  };

  const requestPushPermission = async () => {
    if (typeof window === 'undefined' || !('Notification' in window)) {
      toast.error('Push notifications are not supported in this browser.');
      return;
    }
    try {
      const perm = await Notification.requestPermission();
      setPushPermission(perm);
      if (perm === 'granted') {
        toast.success('Push notifications enabled for today’s meetings!');
        sendMeetingPushNotification(todayMeetings);
      } else if (perm === 'denied') {
        toast.error('Notification permission blocked. Please allow it in browser site settings.');
      }
    } catch (err) {
      console.error('Permission request failed:', err);
    }
  };

  const [readNotifications, setReadNotifications] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem('crm_read_notifications');
      return saved ? JSON.parse(saved) : [];
    } catch (e) {
      return [];
    }
  });

  const markAsRead = (leadId: string) => {
    if (!readNotifications.includes(leadId)) {
      const updated = [...readNotifications, leadId];
      setReadNotifications(updated);
      localStorage.setItem('crm_read_notifications', JSON.stringify(updated));
    }
  };

  const markAllAsRead = () => {
    const allIds = Array.from(new Set([...readNotifications, ...todayNotifications.map(l => String(l.id))]));
    setReadNotifications(allIds);
    localStorage.setItem('crm_read_notifications', JSON.stringify(allIds));
  };

  const unreadCount = useMemo(() => {
    return todayNotifications.filter(l => !readNotifications.includes(String(l.id))).length;
  }, [todayNotifications, readNotifications]);

  useEffect(() => {
    if (typeof window !== 'undefined' && 'Notification' in window && Notification.permission === 'default') {
      Notification.requestPermission()
        .then((perm) => setPushPermission(perm))
        .catch(() => {});
    }
  }, []);

  useEffect(() => {
    if (todayMeetings.length > 0 && pushPermission === 'granted') {
      sendMeetingPushNotification(todayMeetings);
    }
  }, [todayMeetings, pushPermission]);

  useEffect(() => {
    if (leads.length > 0 && !hasNotified) {
      if (todayMeetings.length > 0) {
        toast.info(`📅 You have ${todayMeetings.length} meeting(s) scheduled for today!`, {
          duration: 8000
        });
      } else if (todayFollowups.length > 0) {
        toast.info(`🔔 You have ${todayFollowups.length} follow-up(s) scheduled for today!`, {
          duration: 8000
        });
      }
      setHasNotified(true);
    }
  }, [leads, todayMeetings, todayFollowups, hasNotified]);

  const stageCounts = useMemo(() => {
    const counts: Record<string, number> = {
      all: leads.length,
      lead: 0,
      meeting: 0,
      sample: 0,
      tech: 0,
      negotiation: 0,
      order: 0,
      closed: 0,
    };
    leads.forEach((l) => {
      const stageUpper = String(l.stage || l.status || '').toUpperCase();
      if (l.closed_at || stageUpper === 'CLOSED') {
        counts.closed++;
        return;
      }
      if (l.order_planned_date && !l.order_actual_date) { counts.order++; return; }
      if (l.negotiation_planned_date && !l.negotiation_actual_date) { counts.negotiation++; return; }
      if (l.tech_planned_date && !l.tech_actual_date) { counts.tech++; return; }
      if (l.sample_planned_date && !l.sample_actual_date) { counts.sample++; return; }
      if (l.meeting_planned_date && !l.meeting_actual_date) { counts.meeting++; return; }
      if (!l.lead_actual_date) {
        counts.lead++;
      }
    });
    return counts;
  }, [leads]);

  const mobileNavItems = [
    { icon: Home, path: '/', label: 'Home' },
    ...(pageVisibility.other !== false ? [{ icon: Layers, path: '/other', label: 'Other' }] : []),
    { icon: PlusCircle, action: () => setIsNewLeadOpen(true), label: 'Add', primary: true },
    ...(pageVisibility.reports !== false ? [{ icon: BarChart3, path: '/reports', label: 'Reports' }] : []),
    { icon: Settings, path: '/settings', label: 'Setup' },
  ];

  return (
    <div className="flex h-screen bg-background overflow-hidden font-sans text-slate-800">
      {/* Desktop Sidebar */}
      <div className="hidden lg:block h-full">
        <Sidebar 
          onNewLead={() => setIsNewLeadOpen(true)} 
          collapsed={isSidebarCollapsed}
          onToggleCollapse={() => setIsSidebarCollapsed(prev => !prev)}
          stageCounts={stageCounts}
          pageVisibility={pageVisibility}
        />
      </div>

      <main className="flex-1 flex flex-col min-w-0 bg-background relative overflow-hidden">
        <header className="h-12 lg:h-14 bg-white border-b border-border flex items-center justify-between px-2 sm:px-4 lg:px-6 sticky top-0 z-50 flex-shrink-0 shadow-sm">
          <div className="flex items-center gap-2 sm:gap-4 lg:gap-0 flex-1">
            <Sheet open={isMobileMenuOpen} onOpenChange={setIsMobileMenuOpen}>
              <SheetTrigger asChild>
                <Button variant="ghost" size="icon" className="lg:hidden text-slate-500">
                  <Menu size={24} />
                </Button>
              </SheetTrigger>
              <SheetContent side="left" className="p-0 border-none w-72">
                <SheetTitle className="sr-only">Navigation Menu</SheetTitle>
                <SheetDescription className="sr-only">Mobile navigation sidebar</SheetDescription>
                <Sidebar 
                  isMobile 
                  onNewLead={() => {
                    setIsNewLeadOpen(true);
                    setIsMobileMenuOpen(false);
                  }} 
                  onNavItemClick={() => setIsMobileMenuOpen(false)}
                  stageCounts={stageCounts}
                  pageVisibility={pageVisibility}
                />
              </SheetContent>
            </Sheet>

            <div className="max-w-[150px] sm:max-w-md w-full relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
              <Input 
                placeholder="Search leads..." 
                value={searchValue}
                onChange={(e) => setSearchValue(e.target.value)}
                className="pl-9 pr-9 bg-slate-50/50 border-none text-xs w-full focus-visible:ring-1 focus-visible:ring-emerald-500/20 shadow-none h-8 lg:h-9 rounded-xl"
              />
              {searchValue && (
                <button 
                  onClick={() => setSearchValue('')}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 transition-colors"
                >
                  <X size={16} />
                </button>
              )}
              
              {/* Search Dropdown */}
              <AnimatePresence>
                {searchValue && searchResults.length > 0 && (
                  <motion.div 
                    initial={{ opacity: 0, y: 5 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: 5 }}
                    className="absolute top-full left-0 right-0 mt-2 bg-white rounded-xl shadow-xl border border-slate-100 overflow-hidden z-[100]"
                  >
                    <div className="max-h-[60vh] overflow-y-auto p-2">
                      <p className="text-xs font-bold text-slate-400 uppercase tracking-wider px-3 py-2 mb-1">Search Results</p>
                      {searchResults.map(result => (
                        <div 
                          key={result.id}
                          onClick={() => {
                            setSearchValue('');
                            let finalStage = 'cold';
                            if (result.closed_at || String(result.status || '').toUpperCase() === 'CLOSED') {
                              finalStage = 'closed';
                            } else if (result.order_planned_date && !result.order_actual_date) {
                              finalStage = 'order';
                            } else if (result.negotiation_planned_date && !result.negotiation_actual_date) {
                              finalStage = 'negotiation';
                            } else if (result.tech_planned_date && !result.tech_actual_date) {
                              finalStage = 'tech';
                            } else if (result.sample_planned_date && !result.sample_actual_date) {
                              finalStage = 'sample';
                            } else if (result.meeting_planned_date && !result.meeting_actual_date) {
                              finalStage = 'meeting';
                            } else if (result.lead_planned_date && !result.lead_actual_date) {
                              finalStage = 'lead';
                            }
                            navigate(`/pipeline/${finalStage}`);
                          }}
                          className="flex items-center justify-between p-3 hover:bg-emerald-50/60 rounded-lg cursor-pointer transition-colors group"
                        >
                          <div className="flex flex-col min-w-0">
                            <span className="font-semibold text-slate-800 text-sm truncate group-hover:text-emerald-700 transition-colors">{result.company_name || result['Party Name']}</span>
                            <div className="flex items-center gap-2 mt-0.5 text-xs text-slate-500">
                              <span className="truncate">{result.contact_person || result['Person Name']}</span>
                              {result.mobile && (
                                <>
                                  <span className="w-1 h-1 rounded-full bg-slate-300"></span>
                                  <span className="font-mono">{result.mobile}</span>
                                </>
                              )}
                            </div>
                          </div>
                          <Badge className="ml-3 shrink-0 uppercase text-[9px] font-heading bg-emerald-50 text-emerald-700 border-none">
                            {result.status?.replace('_', ' ')}
                          </Badge>
                        </div>
                      ))}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2 lg:gap-4 pl-1 sm:pl-4 relative">
            <div className="relative">
              <Button 
                variant="ghost" 
                size="icon" 
                onClick={() => setIsNotificationsOpen(!isNotificationsOpen)}
                className={`text-slate-400 hover:bg-slate-50 hover:text-slate-900 rounded-full relative transition-colors ${isNotificationsOpen ? 'text-emerald-600 bg-slate-50' : ''}`}
              >
                <Bell size={20} />
                {unreadCount > 0 && (
                  <span className="absolute top-1 right-1 bg-rose-500 text-white font-mono text-[9px] rounded-full h-4 min-w-4 px-1 flex items-center justify-center font-bold border-2 border-white leading-none">
                    {unreadCount}
                  </span>
                )}
              </Button>

              {isNotificationsOpen && (
                <>
                  <div className="fixed inset-0 z-30" onClick={() => setIsNotificationsOpen(false)} />
                  <div className="fixed top-14 left-3 right-3 lg:left-auto lg:right-4 w-auto lg:w-[380px] z-[9999] animate-in fade-in slide-in-from-top-2 duration-200">
                    {/* Facebook-style Notification Panel */}
                    <div className="bg-white rounded-2xl shadow-[0_12px_40px_-8px_rgba(0,0,0,0.2)] border border-slate-200/90 overflow-hidden">
                      {/* Clean White Header */}
                      <div className="px-4 pt-3.5 pb-2.5 bg-white border-b border-slate-100">
                        <div className="flex items-center justify-between mb-2.5">
                          <h3 className="text-lg font-heading font-bold text-slate-900 tracking-tight">Notifications</h3>
                          <div className="flex items-center gap-1.5">
                            {pushPermission !== 'granted' && pushPermission !== 'unsupported' && (
                              <button
                                type="button"
                                onClick={requestPushPermission}
                                className="text-[10px] font-bold uppercase tracking-wider bg-emerald-50 hover:bg-emerald-100 text-emerald-700 px-2.5 py-1 rounded-full transition-colors"
                              >
                                Enable Push
                              </button>
                            )}
                            {unreadCount > 0 && (
                              <button
                                type="button"
                                onClick={markAllAsRead}
                                className="text-[11px] font-semibold text-emerald-600 hover:bg-emerald-50 px-2 py-1 rounded-lg transition-colors"
                              >
                                Mark all read
                              </button>
                            )}
                            <button
                              onClick={() => setIsNotificationsOpen(false)}
                              className="w-7 h-7 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-500 hover:text-slate-800 flex items-center justify-center transition-colors"
                            >
                              <X size={15} />
                            </button>
                          </div>
                        </div>

                        {/* Facebook-style All / Unread Tabs */}
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => setNotifFilter('all')}
                            className={`px-3 py-1 rounded-full text-xs font-semibold transition-colors ${
                              notifFilter === 'all'
                                ? 'bg-emerald-50 text-emerald-700'
                                : 'text-slate-600 hover:bg-slate-100'
                            }`}
                          >
                            All
                          </button>
                          <button
                            type="button"
                            onClick={() => setNotifFilter('unread')}
                            className={`px-3 py-1 rounded-full text-xs font-semibold transition-colors flex items-center gap-1.5 ${
                              notifFilter === 'unread'
                                ? 'bg-emerald-50 text-emerald-700'
                                : 'text-slate-600 hover:bg-slate-100'
                            }`}
                          >
                            <span>Unread</span>
                            {unreadCount > 0 && (
                              <span className="bg-emerald-600 text-white text-[10px] font-bold px-1.5 py-0.2 rounded-full leading-tight">
                                {unreadCount}
                              </span>
                            )}
                          </button>
                        </div>
                      </div>

                      {/* Body */}
                      <div className="max-h-[360px] overflow-y-auto p-1.5">
                        {(() => {
                          const visibleNotifications = notifFilter === 'unread'
                            ? todayNotifications.filter(l => !readNotifications.includes(String(l.id)))
                            : todayNotifications;

                          if (visibleNotifications.length === 0) {
                            return (
                              <div className="flex flex-col items-center justify-center py-10 px-4 gap-2.5">
                                <div className="w-12 h-12 bg-slate-100 rounded-full flex items-center justify-center">
                                  <Bell size={22} className="text-slate-400" />
                                </div>
                                <p className="text-slate-800 font-semibold text-sm">
                                  {notifFilter === 'unread' ? 'No unread notifications' : 'All caught up!'}
                                </p>
                                <p className="text-slate-400 text-xs text-center font-sans">
                                  {notifFilter === 'unread' ? 'You have read all reminders for today.' : 'No meetings or follow-ups scheduled for today.'}
                                </p>
                              </div>
                            );
                          }

                          return (
                            <div className="space-y-0.5">
                              {visibleNotifications.map((l, index) => {
                                const partyName = l['Party Name'] || l.company_name || 'Prospect';
                                const spName = l.sales_person_name || l['Sales Person Name'] || l.owner_id || 'Unassigned';
                                const mobile = l['Mobile No. '] || l.mobile || '';
                                const isMeeting = l._notifType === 'MEETING';
                                const isReschedule = l._notifType === 'RESCHEDULE';
                                const isRead = readNotifications.includes(String(l.id));
                                const initials = String(partyName).trim().slice(0, 2).toUpperCase();

                                return (
                                  <div 
                                    key={l.id || index} 
                                    onClick={() => {
                                      markAsRead(String(l.id));
                                      setSelectedSearchLead(l);
                                      setIsNotificationsOpen(false);
                                    }}
                                    className={`px-2.5 py-2.5 rounded-xl transition-colors group cursor-pointer flex items-center gap-3 ${
                                      isRead 
                                        ? 'hover:bg-slate-100/80' 
                                        : 'bg-emerald-50/50 hover:bg-emerald-50/80'
                                    }`}
                                  >
                                    {/* Avatar + Overlay Badge Icon (Facebook style) */}
                                    <div className="relative shrink-0">
                                      <div className={`w-11 h-11 rounded-full flex items-center justify-center font-heading font-bold text-sm shadow-xs ${
                                        isRead
                                          ? 'bg-slate-200 text-slate-600'
                                          : 'bg-gradient-to-br from-emerald-500 to-teal-600 text-white'
                                      }`}>
                                        {initials}
                                      </div>
                                      <span className={`absolute -bottom-0.5 -right-0.5 w-5 h-5 rounded-full border-2 border-white flex items-center justify-center text-white shadow-xs ${
                                        isReschedule
                                          ? 'bg-amber-500'
                                          : isMeeting
                                            ? 'bg-emerald-600'
                                            : 'bg-sky-500'
                                      }`}>
                                        {isReschedule ? <Clock size={10} /> : isMeeting ? <Calendar size={10} /> : <PhoneCall size={10} />}
                                      </span>
                                    </div>

                                    {/* Content */}
                                    <div className="flex-1 min-w-0">
                                      <p className={`text-[13px] leading-snug line-clamp-2 ${
                                        isRead ? 'text-slate-600' : 'text-slate-900'
                                      }`}>
                                        <span className="font-bold">{partyName}</span>{' '}
                                        {isReschedule
                                          ? 'is rescheduled for today'
                                          : isMeeting
                                            ? 'has a meeting scheduled today'
                                            : 'has a follow-up due today'}{' '}
                                        <span className="text-slate-500">({spName})</span>
                                      </p>
                                      <div className="flex items-center gap-1.5 mt-1">
                                        <span className={`text-[11px] font-semibold ${
                                          isRead ? 'text-slate-400' : 'text-emerald-600'
                                        }`}>
                                          {isReschedule ? 'Rescheduled Today' : isMeeting ? 'Meeting Today' : 'Follow-up Today'}
                                        </span>
                                        {mobile && (
                                          <>
                                            <span className="text-slate-300 text-[10px]">•</span>
                                            <span className="text-[11px] text-slate-400 font-mono">{mobile}</span>
                                          </>
                                        )}
                                      </div>
                                    </div>

                                    {/* Unread Dot */}
                                    {!isRead && (
                                      <span className="w-2.5 h-2.5 rounded-full bg-emerald-600 shrink-0 mr-1" />
                                    )}
                                  </div>
                                );
                              })}
                            </div>
                          );
                        })()}
                      </div>

                      {/* Footer */}
                      <div className="border-t border-slate-100 p-2 bg-white">
                        <Link 
                          to="/pipeline/all" 
                          onClick={() => setIsNotificationsOpen(false)}
                          className="block w-full text-center py-1.5 rounded-lg text-xs text-emerald-600 font-semibold hover:bg-emerald-50 transition-colors"
                        >
                          See all leads
                        </Link>
                      </div>
                    </div>
                  </div>
                </>
              )}
            </div>

            <ProfilePictureDialog>
              <Avatar className="w-8 h-8 lg:w-9 lg:h-9 cursor-pointer hover:ring-2 hover:ring-emerald-500/20 transition-all">
                {user?.profile_url && <AvatarImage src={getEmbeddableUrl(user.profile_url)} referrerPolicy="no-referrer" alt={user?.name} className="object-cover" />}
                <AvatarFallback className="bg-emerald-600 text-white text-[10px] font-bold">
                  {user?.name ? user.name.split(' ').map((n: string) => n[0]).join('').substring(0, 2).toUpperCase() : 'ME'}
                </AvatarFallback>
              </Avatar>
            </ProfilePictureDialog>
          </div>
        </header>

        {/* Urgent Attention Notice Banner */}
        <div className="bg-rose-50/90 border-b border-rose-100 py-1 px-4 lg:px-6 flex items-center justify-between gap-3 text-rose-700 select-none overflow-hidden shrink-0 shadow-sm relative z-10">
          <div className="flex items-center gap-2.5 overflow-hidden w-full">
            <span className="flex items-center gap-1.5 bg-red-600 text-white font-heading font-extrabold text-[9px] uppercase tracking-wider px-2 py-0.5 rounded-md animate-pulse shrink-0">
              <span className="w-1.5 h-1.5 bg-white rounded-full animate-ping inline-block"></span>
              NOTICE
            </span>
            <div className="relative flex-1 overflow-hidden h-6 flex items-center bg-red-50/50 rounded-lg px-2 border border-red-100/50">
              <div className="whitespace-nowrap font-heading text-[11px] font-bold uppercase tracking-widest text-red-600 animate-marquee inline-block">
                ⚠️ {noticeText} &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp; ⚠️ {noticeText} &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp; ⚠️ {noticeText}
              </div>
            </div>
          </div>
        </div>

        <div ref={scrollContainerRef} className="flex-1 overflow-y-auto p-3 lg:p-5 pb-28 lg:pb-5 bg-slate-50/50">
          <AnimatePresence mode="wait">
            <motion.div
              key={location.pathname}
              initial={{ opacity: 0, y: 15, filter: 'blur(3px)' }}
              animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
              exit={{ opacity: 0, y: -15, filter: 'blur(3px)' }}
              transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
              className="min-h-full"
            >
              {children}
            </motion.div>
          </AnimatePresence>
        </div>

        {/* Mobile Bottom Navigation */}
        <div className="lg:hidden absolute bottom-0 left-0 right-0 h-16 bg-white/80 backdrop-blur-lg border-t border-border flex items-center justify-around px-2 z-50">
          {mobileNavItems.map((item, idx) => {
            if (item.action) {
              return (
                <button 
                  key={idx}
                  onClick={item.action}
                  className="relative flex flex-col items-center justify-center gap-1 -mt-8"
                >
                  <div className="w-14 h-14 bg-emerald-600 rounded-full flex items-center justify-center text-white shadow-lg shadow-emerald-500/40 border-4 border-white">
                    <item.icon size={24} />
                  </div>
                  <span className="text-[10px] font-bold text-emerald-600 absolute bottom-[-16px] uppercase tracking-tight">{item.label}</span>
                </button>
              );
            }

            const isActive = location.pathname === item.path;
            return (
              <Link key={idx} to={item.path!} className={`flex flex-col items-center justify-center gap-1 flex-1 ${isActive ? 'text-emerald-600' : 'text-slate-400'}`}>
                <item.icon size={isActive ? 22 : 20} className={isActive ? 'animate-in fade-in zoom-in duration-200' : ''} />
                <span className={`text-[10px] font-bold uppercase tracking-tight ${isActive ? 'opacity-100' : 'opacity-70'}`}>{item.label}</span>
              </Link>
            );
          })}
        </div>

        <footer className="hidden lg:block py-2.5 px-6 border-t border-border bg-white text-center text-[10px] text-slate-500 font-heading font-medium uppercase tracking-widest">
          Developed By <span className="text-emerald-600 font-heading font-bold">Deepak Sahu</span>
        </footer>
      </main>

      <NewLeadDialog 
        isOpen={isNewLeadOpen} 
        onClose={() => setIsNewLeadOpen(false)} 
        onSuccess={() => {
          setIsNewLeadOpen(false);
          // fetchLeads will be triggered by socket or manual refresh
        }}
      />

      <LeadDetailsSheet 
        lead={selectedSearchLead}
        isOpen={!!selectedSearchLead}
        onClose={() => setSelectedSearchLead(null)}
        onUpdate={() => {}}
      />
    </div>
  );
}
