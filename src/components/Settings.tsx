import React, { useState, useEffect } from 'react';
import { 
  User, 
  Database, 
  Shield, 
  Smartphone,
  Megaphone,
  MessageSquare,
  Plus,
  Trash2,
  Send,
  CheckCircle2,
  AlertCircle,
  Eye,
  EyeOff,
  Sparkles,
  Layers,
  PhoneCall,
  Search,
  RefreshCw,
  Clock,
  ExternalLink,
  Filter,
  Check,
  Radio,
  Sliders,
  BellRing
} from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from './ui/card';
import { Button } from './ui/button';
import { Badge } from './ui/badge';
import { Input } from './ui/input';
import { Label } from './ui/label';
import { Switch } from './ui/switch';
import { Separator } from './ui/separator';
import { useApi } from '../lib/api';
import { toast } from 'sonner';
import { WhatsappConfig, WhatsappRecipient, WhatsAppLogItem } from '../types';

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

const PAGE_VISIBILITY_GROUPS = [
  {
    title: 'Main Menu Pages',
    description: 'Control which general menu pages appear in the sidebar and mobile navigation. Home and Settings always remain visible.',
    items: [
      { key: 'reports', label: 'Reports', path: '/reports' },
      { key: 'meetingChecklist', label: 'Meeting Checklist', path: '/meeting-checklist' },
      { key: 'todoList', label: 'To Do List', path: '/todo' },
      { key: 'other', label: 'Other', path: '/other' },
    ],
  },
  {
    title: 'Lead Tracking Pipeline Stages',
    description: 'Show or hide individual pipeline stages under Lead Tracking in the sidebar.',
    items: [
      { key: 'allLeads', label: 'All Leads', path: '/pipeline/all' },
      { key: 'lead', label: 'Lead', path: '/pipeline/lead' },
      { key: 'meeting', label: 'Meeting', path: '/pipeline/meeting' },
      { key: 'sample', label: 'Sample', path: '/pipeline/sample' },
      { key: 'tech', label: 'Technical Discussion', path: '/pipeline/tech' },
      { key: 'negotiation', label: 'Negotiation', path: '/pipeline/negotiation' },
      { key: 'order', label: 'Order', path: '/pipeline/order' },
      { key: 'closed', label: 'Lost Lead', path: '/pipeline/closed' },
    ],
  },
];

export default function Settings() {
  const { user } = useAuth();
  const { request } = useApi();
  const [activeTab, setActiveTab] = useState<'profile' | 'whatsapp' | 'notice' | 'nodes' | 'pages'>('whatsapp');

  // Profile States
  const [isSaving, setIsSaving] = useState(false);
  const [profileUrl, setProfileUrl] = useState(user?.profile_url || '');
  const [isUploading, setIsUploading] = useState(false);

  // Notice States
  const [notice, setNotice] = useState('');
  const [isSavingNotice, setIsSavingNotice] = useState(false);

  // Page Visibility States
  const [pageVisibility, setPageVisibility] = useState<Record<string, boolean>>(() => {
    try {
      const saved = localStorage.getItem('crm_page_visibility');
      if (saved) return { ...DEFAULT_PAGE_VISIBILITY, ...JSON.parse(saved) };
    } catch {}
    return DEFAULT_PAGE_VISIBILITY;
  });
  const [isSavingPages, setIsSavingPages] = useState(false);

  // WhatsApp Maytapi States
  const [selectedTemplateKey, setSelectedTemplateKey] = useState<'reschedule' | 'meeting' | 'custom'>('reschedule');
  const [waConfig, setWaConfig] = useState<WhatsappConfig>({
    is_enabled: false,
    product_id: '',
    phone_id: '',
    api_token: '',
    send_to_lead: true,
    send_to_sales_person: false,
    extra_recipients: [],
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
    meeting_template: `🔔 **MEETING SCHEDULED REMINDER**

Dear **$(Sales Person Name)** 👋,

This is a friendly reminder that your **scheduled customer meeting** is planned for **Today**.

📅 **Meeting Date:** Today
🆔 **Lead ID:** $(Id)
🏢 **Party Name:** $(Party Name)
👤 **Contact Person:** $(Person Name)
📞 **Mobile No.:** $(Mobile No. )
📍 **Address:** $(Address)

⚡ Please attend the meeting as scheduled and update the meeting outcome in the CRM after completion.

🙏 **Best Regards,**
🏢 **Piramal Petroleum Pvt. Ltd.**`,
    custom_template: `🔔 **ACTION REQUIRED / CRM UPDATE**

Dear $(Sales Person) 👋,

Lead **$(Id)** - **$(Party Name)** requires your attention in the CRM.

📍 Current Stage: $(Stage)
📝 Status / Remarks: $(Remark)

⚡ Please take necessary action and update the CRM records.

🙏 Best Regards,
🏢 Piramal Petroleum Pvt. Ltd.`
  });
  const [isLoadingWa, setIsLoadingWa] = useState(false);
  const [isSavingWa, setIsSavingWa] = useState(false);
  const [showToken, setShowToken] = useState(false);
  const [testPhone, setTestPhone] = useState('');
  const [isSendingTest, setIsSendingTest] = useState(false);

  // WhatsApp Logs States
  const [waLogs, setWaLogs] = useState<WhatsAppLogItem[]>([]);
  const [isLoadingLogs, setIsLoadingLogs] = useState(false);
  const [logSearch, setLogSearch] = useState('');
  const [logStatusFilter, setLogStatusFilter] = useState<'ALL' | 'SENT' | 'FAILED'>('ALL');

  // Load Initial Settings
  useEffect(() => {
    // Load Notice for Admin/CRM
    if (user?.role === 'ADMIN' || user?.role === 'CRM') {
      request('/api/notice')
        .then(res => {
          if (res && Object.prototype.hasOwnProperty.call(res, 'notice')) {
            setNotice(String(res.notice ?? ''));
          }
        })
        .catch(err => console.error('Failed to load notice:', err));
    }

    // Load Page Visibility for Admin
    if (user?.role === 'ADMIN') {
      request('/api/page-visibility')
        .then(res => {
          if (res && typeof res === 'object') {
            const merged = { ...DEFAULT_PAGE_VISIBILITY, ...res };
            setPageVisibility(merged);
            localStorage.setItem('crm_page_visibility', JSON.stringify(merged));
          }
        })
        .catch(err => console.error('Failed to load page visibility:', err));
    }

    // Load WhatsApp Config & Logs
    setIsLoadingWa(true);
    fetchWhatsAppLogs();
    request('/api/settings/whatsapp')
      .then((data: any) => {
        if (data) {
          setWaConfig({
            is_enabled: !!data.is_enabled,
            product_id: data.product_id || '',
            phone_id: data.phone_id || '',
            api_token: data.api_token || '',
            send_to_lead: data.send_to_lead ?? true,
            send_to_sales_person: !!data.send_to_sales_person,
            extra_recipients: Array.isArray(data.extra_recipients) ? data.extra_recipients : [],
            reschedule_template: data.reschedule_template || waConfig.reschedule_template,
            meeting_template: data.meeting_template || waConfig.meeting_template,
            custom_template: data.custom_template || waConfig.custom_template
          });
        }
      })
      .catch(err => console.error('Failed to load whatsapp config:', err))
      .finally(() => setIsLoadingWa(false));
  }, [user, request]);

  const fetchWhatsAppLogs = async () => {
    setIsLoadingLogs(true);
    try {
      const data = await request('/api/whatsapp-logs');
      setWaLogs(Array.isArray(data) ? data : []);
    } catch (err) {
      console.error('Failed to fetch whatsapp logs:', err);
    } finally {
      setIsLoadingLogs(false);
    }
  };

  const handleSavePageVisibility = async () => {
    setIsSavingPages(true);
    try {
      const res = await request('/api/page-visibility', {
        method: 'POST',
        body: JSON.stringify(pageVisibility),
      });
      const updated = res?.visibility ? { ...DEFAULT_PAGE_VISIBILITY, ...res.visibility } : pageVisibility;
      setPageVisibility(updated);
      localStorage.setItem('crm_page_visibility', JSON.stringify(updated));
      window.dispatchEvent(new CustomEvent('crm_page_visibility_updated', { detail: updated }));
      toast.success('Page visibility settings saved!');
    } catch (err: any) {
      toast.error(err.message || 'Failed to save page visibility settings');
    } finally {
      setIsSavingPages(false);
    }
  };

  // Profile Save
  const handleSaveProfile = async () => {
    setIsSaving(true);
    try {
      await request('/api/users/profile', {
        method: 'POST',
        body: JSON.stringify({ profile_url: profileUrl })
      });
      toast.success('Identity Profile updated successfully!');
      if (user) {
        const updatedUser = { ...user, profile_url: profileUrl };
        localStorage.setItem('crm_user', JSON.stringify(updatedUser));
        setTimeout(() => window.location.reload(), 1500);
      }
    } catch (err: any) {
      toast.error(err.message || 'Failed to update profile');
    } finally {
      setIsSaving(false);
    }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsUploading(true);
    try {
      const formData = new FormData();
      formData.append('file', file);
      const res = await request('/api/upload', {
        method: 'POST',
        body: formData
      });
      if (res && res.webViewLink) {
        setProfileUrl(res.webViewLink);
        toast.success('Image uploaded! Click Update Registry to save.');
      }
    } catch (err: any) {
      toast.error(err.message || 'Failed to upload image');
    } finally {
      setIsUploading(false);
    }
  };

  // Notice Save
  const handleSaveNotice = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSavingNotice(true);
    try {
      await request('/api/notice', {
        method: 'POST',
        body: JSON.stringify({ notice })
      });
      toast.success('Notice updated successfully in Master sheet!');
    } catch (err: any) {
      toast.error(err.message || 'Failed to update notice');
    } finally {
      setIsSavingNotice(false);
    }
  };

  // WhatsApp Handlers
  const handleSaveWhatsAppConfig = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSavingWa(true);
    try {
      await request('/api/settings/whatsapp', {
        method: 'POST',
        body: JSON.stringify(waConfig)
      });
      toast.success('WhatsApp Maytapi configuration saved successfully!');
    } catch (err: any) {
      toast.error(err.message || 'Failed to save WhatsApp configuration');
    } finally {
      setIsSavingWa(false);
    }
  };

  const handleAddExtraRecipient = () => {
    const newRecipient: WhatsappRecipient = {
      id: `rec-${Date.now()}`,
      name: '',
      phone: '',
      is_enabled: true
    };
    setWaConfig(prev => ({
      ...prev,
      extra_recipients: [...prev.extra_recipients, newRecipient]
    }));
  };

  const handleUpdateRecipient = (index: number, field: keyof WhatsappRecipient, val: any) => {
    const updated = [...waConfig.extra_recipients];
    updated[index] = { ...updated[index], [field]: val };
    setWaConfig(prev => ({ ...prev, extra_recipients: updated }));
  };

  const handleRemoveRecipient = (index: number) => {
    setWaConfig(prev => ({
      ...prev,
      extra_recipients: prev.extra_recipients.filter((_, i) => i !== index)
    }));
  };

  const handleInsertTag = (tag: string) => {
    const field: keyof WhatsappConfig = selectedTemplateKey === 'meeting'
      ? 'meeting_template'
      : selectedTemplateKey === 'custom'
        ? 'custom_template'
        : 'reschedule_template';

    setWaConfig(prev => ({
      ...prev,
      [field]: ((prev[field] as string) || '') + ` ${tag}`
    }));
  };

  const [isDispatchingToday, setIsDispatchingToday] = useState(false);

  const handleDispatchTodayReminders = async () => {
    if (!waConfig.product_id || !waConfig.phone_id || !waConfig.api_token) {
      toast.error('Please configure and save Maytapi credentials first');
      return;
    }

    setIsDispatchingToday(true);
    try {
      const res = await request('/api/whatsapp/dispatch-today-reminders', {
        method: 'POST',
      });
      if (res && res.success) {
        toast.success(`Today's reminders sent! (Reschedules: ${res.rescheduleCount}, Meetings: ${res.meetingCount})`);
        fetchWhatsAppLogs();
      } else {
        toast.error(res?.message || res?.error || 'Failed to dispatch reminders');
      }
    } catch (err: any) {
      toast.error(err.message || 'Dispatch failed');
    } finally {
      setIsDispatchingToday(false);
    }
  };

  const handleSendTestMessage = async () => {
    if (!testPhone.trim()) {
      toast.error('Please enter a valid phone number for testing');
      return;
    }
    if (!waConfig.product_id || !waConfig.phone_id || !waConfig.api_token) {
      toast.error('Please fill Maytapi Product ID, Phone ID and API Token first');
      return;
    }

    setIsSendingTest(true);
    try {
      const res = await request('/api/settings/whatsapp/test', {
        method: 'POST',
        body: JSON.stringify({
          phone: testPhone,
          config: waConfig
        })
      });
      if (res && res.success) {
        toast.success(`Test WhatsApp message sent successfully to ${testPhone}!`);
        fetchWhatsAppLogs();
      } else {
        toast.error(res?.error || 'Failed to send test message');
      }
    } catch (err: any) {
      toast.error(err.message || 'Test message failed');
    } finally {
      setIsSendingTest(false);
    }
  };

  // Preview generated sample text
  const getPreviewMessage = () => {
    let raw = '';
    if (selectedTemplateKey === 'meeting') {
      raw = waConfig.meeting_template || '';
    } else if (selectedTemplateKey === 'custom') {
      raw = waConfig.custom_template || '';
    } else {
      raw = waConfig.reschedule_template || '';
    }

    return raw
      .replace(/\$\(\s*Sales Person Name\s*\)|\$\(\s*Sales Person\s*\)|\$\(\s*sales_person\s*\)|{sales_person}|{salesPerson}/gi, user?.name || 'Vipul Patidar')
      .replace(/\$\(\s*Id\s*\)|\$\(\s*Lead ID\s*\)|\$\(\s*lead_id\s*\)|{lead_id}|{id}/gi, 'RF-26-0001')
      .replace(/\$\(\s*Party Name\s*\)|\$\(\s*party_name\s*\)|\$\(\s*Company Name\s*\)|{party_name}|{company_name}/gi, 'Sharma Enterprises Pvt Ltd')
      .replace(/\$\(\s*Person Name\s*\)|\$\(\s*Contact Person\s*\)|{contact_person}|{person_name}/gi, 'Rajesh Sharma')
      .replace(/\$\(\s*Mobile No\.\s*\)|\$\(\s*Mobile No\s*\)|\$\(\s*Mobile\s*\)|\$\(\s*mobile\s*\)|{mobile}|{phone}/gi, '+91 98765 43210')
      .replace(/\$\(\s*Address\s*\)|\$\(\s*address\s*\)|{address}/gi, 'Plot 42, GIDC Industrial Estate, Vadodara, Gujarat')
      .replace(/\$\(\s*Stage\s*\)|\$\(\s*stage\s*\)|{stage}|{status}/gi, 'MEETING')
      .replace(/\$\(\s*Remark\s*\)|\$\(\s*Remarks\s*\)|\$\(\s*remark\s*\)|\$\(\s*Reason\s*\)|{remarks}|{remark}|{reason}/gi, 'Client requested 3 days delay due to audit')
      .replace(/\$\(\s*Reschedule Date\s*\)|\$\(\s*reschedule_date\s*\)|\$\(\s*Follow Up Date\s*\)|{reschedule_date}|{followup_date}/gi, 'Today')
      .replace(/\$\(\s*Meeting Date\s*\)|\$\(\s*meeting_date\s*\)|{meeting_date}/gi, 'Today');
  };

  return (
    <div className="w-full space-y-6 animate-in fade-in duration-300 pb-16 px-1 sm:px-2">
      {/* Top Banner & Title Bar */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 bg-white p-6 rounded-2xl border border-slate-200/80 shadow-xs">
        <div>
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-xl bg-indigo-600/10 text-indigo-600 flex items-center justify-center font-bold">
              <Sliders size={20} />
            </div>
            <div>
              <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight font-heading">System Configuration</h1>
              <p className="text-slate-500 font-medium text-xs">Manage workspace parameters, external API connections, notifications, and WhatsApp hubs.</p>
            </div>
          </div>
        </div>

        {/* Global Navigation Tabs on Top */}
        <div className="flex flex-wrap items-center gap-2 bg-slate-100/80 p-1.5 rounded-xl border border-slate-200/70">
          <button 
            type="button"
            onClick={() => setActiveTab('whatsapp')}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-heading font-bold uppercase tracking-wider transition-all ${
              activeTab === 'whatsapp' 
                ? 'bg-emerald-600 text-white shadow-sm' 
                : 'text-slate-600 hover:text-slate-900 hover:bg-white/60'
            }`}
          >
            <MessageSquare size={15} />
            <span>WhatsApp (Maytapi)</span>
            {waConfig.is_enabled ? (
              <span className="h-2 w-2 rounded-full bg-emerald-300 ring-2 ring-emerald-400/40 animate-pulse"></span>
            ) : (
              <span className="h-2 w-2 rounded-full bg-slate-300"></span>
            )}
          </button>

          <button 
            type="button"
            onClick={() => setActiveTab('profile')}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-heading font-bold uppercase tracking-wider transition-all ${
              activeTab === 'profile' 
                ? 'bg-indigo-600 text-white shadow-sm' 
                : 'text-slate-600 hover:text-slate-900 hover:bg-white/60'
            }`}
          >
            <User size={15} />
            <span>Personal Profile</span>
          </button>

          {(user?.role === 'ADMIN' || user?.role === 'CRM') && (
            <button 
              type="button"
              onClick={() => setActiveTab('notice')}
              className={`flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-heading font-bold uppercase tracking-wider transition-all ${
                activeTab === 'notice' 
                  ? 'bg-indigo-600 text-white shadow-sm' 
                  : 'text-slate-600 hover:text-slate-900 hover:bg-white/60'
              }`}
            >
              <Megaphone size={15} />
              <span>Notice Board</span>
            </button>
          )}

          {user?.role === 'ADMIN' && (
            <button 
              type="button"
              onClick={() => setActiveTab('pages')}
              className={`flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-heading font-bold uppercase tracking-wider transition-all ${
                activeTab === 'pages' 
                  ? 'bg-indigo-600 text-white shadow-sm' 
                  : 'text-slate-600 hover:text-slate-900 hover:bg-white/60'
              }`}
            >
              <Layers size={15} />
              <span>Pages / Menu</span>
            </button>
          )}

          <button 
            type="button"
            onClick={() => setActiveTab('nodes')}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-heading font-bold uppercase tracking-wider transition-all ${
              activeTab === 'nodes' 
                ? 'bg-indigo-600 text-white shadow-sm' 
                : 'text-slate-600 hover:text-slate-900 hover:bg-white/60'
            }`}
          >
            <Database size={15} />
            <span>Nodes & Hubs</span>
          </button>
        </div>
      </div>

      {/* Main Full-Width Content Canvas */}
      <div className="w-full">
        {/* TAB 1: WhatsApp (Maytapi) Integration - FULL WIDTH CANVAS */}
        {activeTab === 'whatsapp' && (
          <div className="space-y-6">
            <form onSubmit={handleSaveWhatsAppConfig} className="space-y-6">
              
              {/* Top Row: 2-Column Grid for Credentials & Template Preview */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                
                {/* Left Column (5 Cols): Credentials & Routing */}
                <div className="lg:col-span-5 space-y-6">
                  {/* Credentials Card */}
                  <Card className="bg-white border-slate-200 shadow-xs overflow-hidden rounded-2xl border-emerald-100">
                    <CardHeader className="bg-emerald-50/40 border-b border-emerald-100/70 pb-4">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2.5">
                          <div className="h-8 w-8 rounded-lg bg-emerald-600 text-white flex items-center justify-center font-bold shadow-xs">
                            <MessageSquare size={16} />
                          </div>
                          <div>
                            <CardTitle className="text-slate-900 text-base font-bold font-heading">Maytapi Credentials</CardTitle>
                            <CardDescription className="text-slate-500 font-medium text-[11px]">API connection parameters for WhatsApp</CardDescription>
                          </div>
                        </div>
                        <div className="flex items-center gap-2.5 bg-white px-3 py-1.5 rounded-xl border border-emerald-200/80 shadow-2xs">
                          <span className={`text-[11px] font-bold ${waConfig.is_enabled ? 'text-emerald-700' : 'text-slate-500'}`}>
                            {waConfig.is_enabled ? 'Active' : 'Disabled'}
                          </span>
                          <Switch 
                            checked={waConfig.is_enabled}
                            onCheckedChange={(checked) => setWaConfig(prev => ({ ...prev, is_enabled: checked }))}
                          />
                        </div>
                      </div>
                    </CardHeader>
                    <CardContent className="space-y-4 pt-5">
                      <div className="space-y-1.5">
                        <Label className="text-[10px] font-bold uppercase text-slate-400 tracking-widest font-heading">
                          Product ID <span className="text-rose-500">*</span>
                        </Label>
                        <Input 
                          value={waConfig.product_id}
                          onChange={(e) => setWaConfig(prev => ({ ...prev, product_id: e.target.value.trim() }))}
                          placeholder="e.g. 55606d5c-xxxx-xxxx-xxxx-xxxxxxxxxxxx"
                          className="bg-slate-50 border-slate-300 text-slate-900 h-10 rounded-xl text-xs font-mono"
                          required
                        />
                      </div>

                      <div className="space-y-1.5">
                        <Label className="text-[10px] font-bold uppercase text-slate-400 tracking-widest font-heading">
                          Phone ID <span className="text-rose-500">*</span>
                        </Label>
                        <Input 
                          value={waConfig.phone_id}
                          onChange={(e) => setWaConfig(prev => ({ ...prev, phone_id: e.target.value.trim() }))}
                          placeholder="e.g. 109164"
                          className="bg-slate-50 border-slate-300 text-slate-900 h-10 rounded-xl text-xs font-mono"
                          required
                        />
                      </div>

                      <div className="space-y-1.5">
                        <Label className="text-[10px] font-bold uppercase text-slate-400 tracking-widest font-heading">
                          API Token / Key (x-maytapi-key) <span className="text-rose-500">*</span>
                        </Label>
                        <div className="relative">
                          <Input 
                            type={showToken ? 'text' : 'password'}
                            value={waConfig.api_token}
                            onChange={(e) => setWaConfig(prev => ({ ...prev, api_token: e.target.value.trim() }))}
                            placeholder="Enter your Maytapi API token"
                            className="bg-slate-50 border-slate-300 text-slate-900 h-10 rounded-xl text-xs font-mono pr-10"
                            required
                          />
                          <button
                            type="button"
                            onClick={() => setShowToken(!showToken)}
                            className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                          >
                            {showToken ? <EyeOff size={15} /> : <Eye size={15} />}
                          </button>
                        </div>
                      </div>

                      <Separator className="bg-slate-100 my-2" />

                      {/* Recipient Routing */}
                      <div>
                        <Label className="text-[10px] font-bold uppercase text-slate-400 tracking-widest font-heading block mb-2">
                          Default Recipient Routing
                        </Label>
                        <div className="space-y-2">
                          <div className="flex items-center justify-between p-3 bg-slate-50 rounded-xl border border-slate-200">
                            <div>
                              <p className="text-xs font-bold text-slate-800">Client / Lead Contact</p>
                              <p className="text-[10px] text-slate-400 font-medium">Send alert to lead contact number</p>
                            </div>
                            <Switch 
                              checked={waConfig.send_to_lead}
                              onCheckedChange={(checked) => setWaConfig(prev => ({ ...prev, send_to_lead: checked }))}
                            />
                          </div>

                          <div className="flex items-center justify-between p-3 bg-slate-50 rounded-xl border border-slate-200">
                            <div>
                              <p className="text-xs font-bold text-slate-800">Assigned Sales Executive</p>
                              <p className="text-[10px] text-slate-400 font-medium">Send alert to assigned sales user</p>
                            </div>
                            <Switch 
                              checked={waConfig.send_to_sales_person}
                              onCheckedChange={(checked) => setWaConfig(prev => ({ ...prev, send_to_sales_person: checked }))}
                            />
                          </div>
                        </div>
                      </div>
                    </CardContent>
                  </Card>

                  {/* Automated Today's Reminders Dispatch Card */}
                  <Card className="bg-gradient-to-br from-emerald-900 to-slate-900 text-white border-0 shadow-md overflow-hidden rounded-2xl">
                    <CardHeader className="border-b border-white/10 pb-3">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <Clock size={16} className="text-emerald-400" />
                          <CardTitle className="text-white text-sm font-bold font-heading">Today's Reminders (Auto / Manual)</CardTitle>
                        </div>
                        <span className="text-[10px] bg-emerald-500/20 text-emerald-300 font-bold px-2 py-0.5 rounded-full border border-emerald-500/30">
                          Daily 9:00 AM & 10:00 AM
                        </span>
                      </div>
                    </CardHeader>
                    <CardContent className="pt-3 pb-4 space-y-3 text-xs text-slate-300">
                      <p className="text-[11px] text-slate-300 leading-relaxed">
                        Leads with <strong className="text-white">reschedule_date = Today</strong> and <strong className="text-white">meeting_planned_date = Today</strong> receive automated WhatsApp notifications.
                      </p>
                      <Button
                        type="button"
                        onClick={handleDispatchTodayReminders}
                        disabled={isDispatchingToday}
                        className="w-full bg-emerald-500 hover:bg-emerald-600 text-slate-950 font-extrabold text-xs uppercase tracking-wider h-10 shadow-sm rounded-xl transition-all"
                      >
                        {isDispatchingToday ? 'Dispatching Today\'s Reminders...' : '🚀 Dispatch Today\'s Reminders Now'}
                      </Button>
                    </CardContent>
                  </Card>

                  {/* Test Dispatch Card */}
                  <Card className="bg-white border-slate-200 shadow-xs overflow-hidden rounded-2xl">
                    <CardHeader className="bg-slate-50/50 border-b border-slate-100 pb-3">
                      <div className="flex items-center gap-2">
                        <Send size={15} className="text-indigo-600" />
                        <CardTitle className="text-slate-900 text-sm font-bold font-heading">Test Connection Live</CardTitle>
                      </div>
                    </CardHeader>
                    <CardContent className="pt-4 space-y-3">
                      <div className="flex gap-2">
                        <Input 
                          placeholder="Recipient Mobile (e.g. 9876543210)"
                          value={testPhone}
                          onChange={(e) => setTestPhone(e.target.value)}
                          className="bg-slate-50 border-slate-300 text-slate-900 h-10 rounded-xl text-xs font-mono"
                        />
                        <Button 
                          type="button"
                          onClick={handleSendTestMessage}
                          disabled={isSendingTest}
                          className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs uppercase tracking-wider h-10 px-4 shadow-xs shrink-0 rounded-xl"
                        >
                          {isSendingTest ? 'Sending...' : 'Send Test'}
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                </div>

                {/* Right Column (7 Cols): Multi-Template Editor & Real-Time WhatsApp Phone Simulator */}
                <div className="lg:col-span-7 space-y-6">
                  <Card className="bg-white border-slate-200 shadow-xs overflow-hidden rounded-2xl flex flex-col h-full">
                    <CardHeader className="bg-slate-50/50 border-b border-slate-100 pb-3">
                      <div className="flex items-center justify-between mb-3">
                        <div className="flex items-center gap-2">
                          <Sparkles size={16} className="text-emerald-600" />
                          <CardTitle className="text-slate-900 text-base font-bold font-heading">
                            WhatsApp Message Templates (3 Events)
                          </CardTitle>
                        </div>
                        <Button 
                          type="submit"
                          disabled={isSavingWa}
                          className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs uppercase tracking-wider h-9 px-5 shadow-xs transition-all rounded-xl"
                        >
                          {isSavingWa ? 'Saving...' : 'Save Configuration'}
                        </Button>
                      </div>

                      {/* 3-Template Switcher Tabs */}
                      <div className="flex flex-wrap items-center gap-2 p-1.5 bg-slate-200/70 rounded-xl border border-slate-300/60">
                        <button
                          type="button"
                          onClick={() => setSelectedTemplateKey('reschedule')}
                          className={`flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-heading font-bold transition-all ${
                            selectedTemplateKey === 'reschedule'
                              ? 'bg-white text-emerald-700 shadow-xs border border-emerald-300'
                              : 'text-slate-600 hover:text-slate-900 hover:bg-white/50'
                          }`}
                        >
                          <span>🔄</span>
                          <span>1. Reschedule Follow-up</span>
                          <span className="text-[10px] bg-emerald-100 text-emerald-800 font-extrabold px-1.5 py-0.2 rounded-full">Active</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => setSelectedTemplateKey('meeting')}
                          className={`flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-heading font-bold transition-all ${
                            selectedTemplateKey === 'meeting'
                              ? 'bg-white text-emerald-700 shadow-xs border border-emerald-300'
                              : 'text-slate-600 hover:text-slate-900 hover:bg-white/50'
                          }`}
                        >
                          <span>🤝</span>
                          <span>2. Meeting Scheduled</span>
                          <span className="text-[10px] bg-blue-100 text-blue-800 font-extrabold px-1.5 py-0.2 rounded-full">Active</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => setSelectedTemplateKey('custom')}
                          className={`flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-heading font-bold transition-all ${
                            selectedTemplateKey === 'custom'
                              ? 'bg-white text-emerald-700 shadow-xs border border-emerald-300'
                              : 'text-slate-600 hover:text-slate-900 hover:bg-white/50'
                          }`}
                        >
                          <span>⚡</span>
                          <span>3. Action / CRM Update</span>
                          <span className="text-[10px] bg-purple-100 text-purple-800 font-extrabold px-1.5 py-0.2 rounded-full">Custom</span>
                        </button>
                      </div>

                      <CardDescription className="text-slate-500 font-medium text-xs mt-2">
                        {selectedTemplateKey === 'reschedule' && 'Sent automatically when a lead follow-up date is rescheduled.'}
                        {selectedTemplateKey === 'meeting' && 'Sent to the Sales Person & CC team members when a customer meeting is scheduled.'}
                        {selectedTemplateKey === 'custom' && 'Default template for manual CRM actions, team dispatches, or pipeline notifications.'}
                      </CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-4 pt-4 flex-1 flex flex-col">
                      
                      {/* 1-Click Variable Insert Pills */}
                      <div className="flex flex-wrap gap-1.5 p-2.5 bg-slate-50 rounded-xl border border-slate-200">
                        {(selectedTemplateKey === 'meeting' ? [
                          { tag: '$(Sales Person Name)', label: 'Sales Person Name' },
                          { tag: '$(Id)', label: 'Lead ID' },
                          { tag: '$(Party Name)', label: 'Party Name' },
                          { tag: '$(Person Name)', label: 'Contact Person' },
                          { tag: '$(Mobile No. )', label: 'Mobile No.' },
                          { tag: '$(Address)', label: 'Address' },
                          { tag: '$(Meeting Date)', label: 'Meeting Date' },
                        ] : selectedTemplateKey === 'reschedule' ? [
                          { tag: '$(Sales Person)', label: 'Sales Person' },
                          { tag: '$(Id)', label: 'Lead ID' },
                          { tag: '$(Party Name)', label: 'Party Name' },
                          { tag: '$(Stage)', label: 'Stage Name' },
                          { tag: '$(Remark)', label: 'Remark' },
                          { tag: '$(Reschedule Date)', label: 'Reschedule Date' },
                          { tag: '$(Contact Person)', label: 'Contact Person' },
                          { tag: '$(Mobile)', label: 'Mobile' },
                        ] : [
                          { tag: '$(Sales Person)', label: 'Sales Person' },
                          { tag: '$(Id)', label: 'Lead ID' },
                          { tag: '$(Party Name)', label: 'Party Name' },
                          { tag: '$(Stage)', label: 'Stage Name' },
                          { tag: '$(Remark)', label: 'Remark' },
                          { tag: '$(Reschedule Date)', label: 'Target Date' },
                          { tag: '$(Contact Person)', label: 'Contact Person' },
                          { tag: '$(Mobile)', label: 'Mobile' },
                          { tag: '$(Address)', label: 'Address' },
                        ]).map((item, idx) => (
                          <button
                            key={idx}
                            type="button"
                            onClick={() => handleInsertTag(item.tag)}
                            className="text-[11px] font-bold px-2.5 py-1 bg-white hover:bg-emerald-50 text-emerald-700 border border-slate-200 hover:border-emerald-300 rounded-lg transition-colors flex items-center gap-1 font-mono shadow-2xs"
                            title={`Insert ${item.tag}`}
                          >
                            <span className="text-emerald-500 font-extrabold">+</span>
                            <span>{item.tag}</span>
                          </button>
                        ))}
                      </div>

                      {/* Template Editor & Live Preview Grid */}
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 flex-1">
                        {/* Editor */}
                        <div className="flex flex-col space-y-1.5">
                          <Label className="text-[10px] font-bold uppercase text-slate-400 tracking-widest font-heading flex items-center justify-between">
                            <span>Template Textarea</span>
                            <span className="text-emerald-600 font-bold uppercase">
                              {selectedTemplateKey.toUpperCase()}
                            </span>
                          </Label>
                          <textarea 
                            value={
                              selectedTemplateKey === 'meeting'
                                ? (waConfig.meeting_template || '')
                                : selectedTemplateKey === 'custom'
                                  ? (waConfig.custom_template || '')
                                  : (waConfig.reschedule_template || '')
                            }
                            onChange={(e) => {
                              const val = e.target.value;
                              const field = selectedTemplateKey === 'meeting'
                                ? 'meeting_template'
                                : selectedTemplateKey === 'custom'
                                  ? 'custom_template'
                                  : 'reschedule_template';
                              setWaConfig(prev => ({ ...prev, [field]: val }));
                            }}
                            className="w-full flex-1 min-h-[320px] text-xs font-mono p-3.5 rounded-xl border border-slate-300 bg-slate-50/50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/20 leading-relaxed text-slate-800 resize-none shadow-inner"
                            placeholder="Type template message..."
                            required
                          />
                        </div>

                        {/* WhatsApp Phone Preview Box */}
                        <div className="flex flex-col space-y-1.5">
                          <Label className="text-[10px] font-bold uppercase text-slate-400 tracking-widest font-heading flex items-center justify-between">
                            <span>Live WhatsApp Chat Preview</span>
                            <span className="text-emerald-600 font-bold">100% Real-Time</span>
                          </Label>
                          <div className="flex-1 min-h-[320px] bg-[#EFEAE2] p-4 rounded-xl border border-slate-300 flex flex-col justify-between shadow-inner relative overflow-hidden">
                            {/* Phone top bar */}
                            <div className="flex items-center justify-between pb-2 border-b border-black/5 text-[#54656F] text-[10px]">
                              <span className="font-semibold">Piramal CRM Bot</span>
                              <span className="bg-emerald-500 text-white text-[8px] font-bold px-1.5 py-0.5 rounded-full">OFFICIAL</span>
                            </div>

                            {/* Chat Bubble */}
                            <div className="my-auto py-2">
                              <div className="max-w-[95%] bg-[#D9FDD3] self-start p-3.5 rounded-2xl rounded-tl-xs shadow-xs text-slate-900 text-xs font-sans whitespace-pre-wrap leading-relaxed border border-emerald-100">
                                {getPreviewMessage()}
                                <div className="text-[9px] text-slate-400 text-right mt-1.5 font-sans font-medium flex items-center justify-end gap-1">
                                  <span>12:45 PM</span>
                                  <span className="text-blue-500 font-bold">✓✓</span>
                                </div>
                              </div>
                            </div>

                            {/* Timestamp tag */}
                            <div className="text-center">
                              <span className="bg-[#E1DCD5] text-[#54656F] text-[9px] font-semibold px-2 py-0.5 rounded-md shadow-2xs">
                                TODAY
                              </span>
                            </div>
                          </div>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                </div>
              </div>

              {/* Full-Width Row 2: Additional Team Recipients (CC Numbers) */}
              <Card className="bg-white border-slate-200 shadow-xs overflow-hidden rounded-2xl">
                <CardHeader className="bg-slate-50/50 border-b border-slate-100 flex flex-row items-center justify-between pb-4">
                  <div>
                    <div className="flex items-center gap-2">
                      <Layers size={16} className="text-emerald-600" />
                      <CardTitle className="text-slate-900 text-base font-bold font-heading">
                        Additional Recipients (Team / Management CC)
                      </CardTitle>
                    </div>
                    <CardDescription className="text-slate-500 font-medium text-xs mt-0.5">
                      Configure extra mobile numbers (e.g. Managing Director, Sales Head, Operations) who will simultaneously receive the exact same reschedule SMS.
                    </CardDescription>
                  </div>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={handleAddExtraRecipient}
                    className="h-9 gap-1.5 text-xs font-bold text-emerald-700 border-emerald-300 hover:bg-emerald-50 rounded-xl"
                  >
                    <Plus size={14} /> Add Recipient Number
                  </Button>
                </CardHeader>
                <CardContent className="p-6">
                  {waConfig.extra_recipients.length === 0 ? (
                    <div className="p-8 bg-slate-50 border border-dashed border-slate-300 rounded-2xl text-center space-y-2">
                      <div className="h-10 w-10 bg-slate-100 text-slate-400 rounded-full flex items-center justify-center mx-auto">
                        <Layers size={20} />
                      </div>
                      <p className="text-xs font-semibold text-slate-600">No additional team recipient numbers configured yet.</p>
                      <p className="text-[11px] text-slate-400">Click "+ Add Recipient Number" above to add directors, managers, or coordinators.</p>
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                      {waConfig.extra_recipients.map((rec, index) => (
                        <div key={rec.id || index} className="p-4 bg-slate-50 rounded-2xl border border-slate-200 shadow-2xs space-y-3">
                          <div className="flex items-center justify-between">
                            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 font-heading">
                              Recipient #{index + 1}
                            </span>
                            <div className="flex items-center gap-2">
                              <Switch 
                                checked={rec.is_enabled}
                                onCheckedChange={(checked) => handleUpdateRecipient(index, 'is_enabled', checked)}
                                title="Active / Inactive"
                              />
                              <button
                                type="button"
                                onClick={() => handleRemoveRecipient(index)}
                                className="p-1 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors"
                                title="Delete Recipient"
                              >
                                <Trash2 size={15} />
                              </button>
                            </div>
                          </div>
                          <div className="space-y-2">
                            <Input 
                              placeholder="Name / Role (e.g. Managing Director)"
                              value={rec.name}
                              onChange={(e) => handleUpdateRecipient(index, 'name', e.target.value)}
                              className="h-9 text-xs bg-white border-slate-300 rounded-xl"
                            />
                            <Input 
                              placeholder="Mobile (e.g. 9876543210)"
                              value={rec.phone}
                              onChange={(e) => handleUpdateRecipient(index, 'phone', e.target.value)}
                              className="h-9 text-xs bg-white border-slate-300 rounded-xl font-mono font-semibold"
                            />
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </CardContent>
              </Card>
            </form>

            {/* Full-Width Row 3: WhatsApp Reschedule Dispatch Audit Logs */}
            <Card className="bg-white border-slate-200 shadow-xs overflow-hidden rounded-2xl">
              <CardHeader className="bg-slate-50/50 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4">
                <div>
                  <div className="flex items-center gap-2">
                    <MessageSquare size={16} className="text-emerald-600" />
                    <CardTitle className="text-slate-900 text-base font-bold font-heading">
                      WhatsApp Reschedule Dispatch Logs
                    </CardTitle>
                  </div>
                  <CardDescription className="text-slate-500 font-medium text-xs mt-0.5">
                    Real-time audit log of all automated stage reschedule WhatsApp messages and test dispatches.
                  </CardDescription>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {/* Status filter tabs */}
                  <div className="flex items-center bg-slate-100 p-1 rounded-xl border border-slate-200 text-xs">
                    {(['ALL', 'SENT', 'FAILED'] as const).map((st) => (
                      <button
                        key={st}
                        type="button"
                        onClick={() => setLogStatusFilter(st)}
                        className={`px-3 py-1 rounded-lg font-bold text-[10px] uppercase tracking-wider transition-all ${
                          logStatusFilter === st 
                            ? 'bg-white text-slate-900 shadow-2xs' 
                            : 'text-slate-500 hover:text-slate-800'
                        }`}
                      >
                        {st}
                      </button>
                    ))}
                  </div>

                  <div className="relative">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 h-3.5 w-3.5" />
                    <Input 
                      placeholder="Search Lead ID, Party, Mobile..." 
                      value={logSearch}
                      onChange={(e) => setLogSearch(e.target.value)}
                      className="h-9 text-xs pl-8 w-60 bg-white border-slate-300 rounded-xl"
                    />
                  </div>

                  <Button 
                    type="button" 
                    variant="outline" 
                    size="sm" 
                    onClick={fetchWhatsAppLogs}
                    disabled={isLoadingLogs}
                    className="h-9 text-xs font-semibold px-3 rounded-xl border-slate-300 gap-1.5"
                  >
                    <RefreshCw size={13} className={isLoadingLogs ? 'animate-spin' : ''} />
                    <span>{isLoadingLogs ? 'Refreshing...' : 'Refresh'}</span>
                  </Button>
                </div>
              </CardHeader>
              <CardContent className="p-0">
                <div className="overflow-x-auto max-h-[500px]">
                  <table className="w-full text-left text-xs border-collapse font-sans">
                    <thead className="bg-slate-50/90 text-[10px] uppercase font-bold text-slate-500 tracking-wider sticky top-0 border-b border-slate-200 z-10 backdrop-blur-xs">
                      <tr>
                        <th className="py-3 px-4 whitespace-nowrap">Status</th>
                        <th className="py-3 px-4 whitespace-nowrap">Mobile</th>
                        <th className="py-3 px-4 whitespace-nowrap">Timestamp</th>
                        <th className="py-3 px-4 whitespace-nowrap">Lead ID</th>
                        <th className="py-3 px-4 whitespace-nowrap">Party Name</th>
                        <th className="py-3 px-4 whitespace-nowrap">Reschedule Date</th>
                        <th className="py-3 px-4 whitespace-nowrap">Remark</th>
                        <th className="py-3 px-4 whitespace-nowrap">Stage</th>
                        <th className="py-3 px-4 whitespace-nowrap">Sales Person</th>
                        <th className="py-3 px-4 whitespace-nowrap">Approved Link</th>
                        <th className="py-3 px-4 whitespace-nowrap">Send File</th>
                        <th className="py-3 px-4 whitespace-nowrap">Schedule</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {(() => {
                        const filtered = waLogs.filter(item => {
                          if (logStatusFilter !== 'ALL' && item.status !== logStatusFilter) return false;
                          if (!logSearch.trim()) return true;
                          const s = logSearch.toLowerCase();
                          return (
                            (item.mobile && item.mobile.toLowerCase().includes(s)) ||
                            (item.lead_id && item.lead_id.toLowerCase().includes(s)) ||
                            (item.party_name && item.party_name.toLowerCase().includes(s)) ||
                            (item.sales_person && item.sales_person.toLowerCase().includes(s)) ||
                            (item.stage && item.stage.toLowerCase().includes(s)) ||
                            (item.status && item.status.toLowerCase().includes(s)) ||
                            (item.remark && item.remark.toLowerCase().includes(s))
                          );
                        });

                        if (filtered.length === 0) {
                          return (
                            <tr>
                              <td colSpan={12} className="py-12 text-center text-slate-400">
                                {isLoadingLogs ? 'Loading logs...' : 'No WhatsApp dispatch logs found matching criteria.'}
                              </td>
                            </tr>
                          );
                        }

                        return filtered.map((log) => (
                          <tr key={log.id} className="hover:bg-slate-50/80 transition-colors">
                            <td className="py-3 px-4 whitespace-nowrap">
                              <Badge className={log.status === 'SENT' ? 'bg-emerald-100 text-emerald-800 border-0 font-bold text-[9px] px-2.5 py-0.5 rounded-full' : 'bg-rose-100 text-rose-800 border-0 font-bold text-[9px] px-2.5 py-0.5 rounded-full'}>
                                {log.status || 'SENT'}
                              </Badge>
                            </td>
                            <td className="py-3 px-4 whitespace-nowrap font-mono font-bold text-slate-800">{log.mobile || '-'}</td>
                            <td className="py-3 px-4 whitespace-nowrap text-slate-500 font-mono text-[11px]">{log.timestamp || log.created_at || '-'}</td>
                            <td className="py-3 px-4 whitespace-nowrap font-mono font-bold text-indigo-600">{log.lead_id || '-'}</td>
                            <td className="py-3 px-4 whitespace-nowrap font-semibold text-slate-900">{log.party_name || '-'}</td>
                            <td className="py-3 px-4 whitespace-nowrap font-semibold text-slate-700">{log.reschedule_date || '-'}</td>
                            <td className="py-3 px-4 text-slate-600 max-w-[200px] truncate" title={log.remark}>{log.remark || '-'}</td>
                            <td className="py-3 px-4 whitespace-nowrap">
                              <span className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 font-bold text-[10px]">
                                {log.stage || '-'}
                              </span>
                            </td>
                            <td className="py-3 px-4 whitespace-nowrap text-slate-700 font-medium">{log.sales_person || '-'}</td>
                            <td className="py-3 px-4 whitespace-nowrap">
                              {log.approved_link ? (
                                <a href={log.approved_link} target="_blank" rel="noreferrer" className="text-indigo-600 hover:underline font-semibold flex items-center gap-1">
                                  <span>View</span>
                                  <ExternalLink size={11} />
                                </a>
                              ) : '-'}
                            </td>
                            <td className="py-3 px-4 whitespace-nowrap">
                              {log.send_file ? (
                                <a href={log.send_file} target="_blank" rel="noreferrer" className="text-indigo-600 hover:underline font-semibold flex items-center gap-1">
                                  <span>File</span>
                                  <ExternalLink size={11} />
                                </a>
                              ) : '-'}
                            </td>
                            <td className="py-3 px-4 whitespace-nowrap text-slate-500 text-[11px]">{log.schedule || 'Immediate'}</td>
                          </tr>
                        ));
                      })()}
                    </tbody>
                  </table>
                </div>
              </CardContent>
            </Card>
          </div>
        )}

        {/* TAB 2: Profile */}
        {activeTab === 'profile' && (
          <Card className="bg-white border-slate-200 shadow-xs overflow-hidden rounded-2xl">
             <CardHeader className="bg-slate-50/50 border-b border-slate-100">
                <CardTitle className="text-slate-900 text-lg font-bold font-heading">Identity Profile</CardTitle>
                <CardDescription className="text-slate-500 font-medium text-xs">Public credentials used for pipeline management.</CardDescription>
             </CardHeader>
             <CardContent className="space-y-6 pt-6">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                   <div className="space-y-2">
                      <Label className="text-[10px] font-bold uppercase text-slate-400 tracking-widest font-heading">Full Registered Name</Label>
                      <Input defaultValue={user?.name} className="bg-slate-50 border-slate-300 text-slate-900 h-11 focus-visible:ring-indigo-500/20 rounded-xl" />
                   </div>
                   <div className="space-y-2">
                      <Label className="text-[10px] font-bold uppercase text-slate-400 tracking-widest font-heading">Route Email Address</Label>
                      <Input defaultValue={user?.email} className="bg-slate-50 border-slate-300 text-slate-900 h-11 focus-visible:ring-indigo-500/20 rounded-xl" />
                   </div>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                  <div className="space-y-2">
                     <Label className="text-[10px] font-bold uppercase text-slate-400 tracking-widest font-heading">System Permission Tier</Label>
                     <Input value={user?.role} readOnly className="bg-slate-50 border-slate-100 text-slate-400 font-bold uppercase text-[10px] tracking-widest cursor-not-allowed h-11 rounded-xl" />
                  </div>
                  <div className="space-y-2">
                     <Label className="text-[10px] font-bold uppercase text-slate-400 tracking-widest font-heading">Unique Operator ID</Label>
                     <Input value={user?.employee_id || 'CRM-882-SYS'} readOnly className="bg-slate-50 border-slate-100 text-slate-400 font-mono text-[10px] cursor-not-allowed h-11 rounded-xl" />
                  </div>
                </div>
                <div className="space-y-2">
                   <Label className="text-[10px] font-bold uppercase text-slate-400 tracking-widest font-heading">Profile Picture URL</Label>
                   <div className="flex gap-2">
                     <Input value={profileUrl} onChange={e => setProfileUrl(e.target.value)} placeholder="https://example.com/my-photo.jpg" className="bg-white border-slate-300 text-slate-900 h-11 focus-visible:ring-indigo-500/20 rounded-xl" />
                     <div className="relative">
                       <Input type="file" accept="image/*" onChange={handleFileUpload} className="absolute inset-0 w-full h-full opacity-0 cursor-pointer" disabled={isUploading} />
                       <Button type="button" variant="outline" className="h-11 px-4 border-slate-300 text-slate-600 bg-slate-50 pointer-events-none rounded-xl" disabled={isUploading}>
                         {isUploading ? 'Uploading...' : 'Upload File'}
                       </Button>
                     </div>
                   </div>
                </div>
                <Button className="bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs uppercase tracking-widest h-11 px-8 shadow-sm transition-all rounded-xl" onClick={handleSaveProfile} disabled={isSaving}>
                   {isSaving ? 'Synchronizing...' : 'Update Registry'}
                </Button>
             </CardContent>
          </Card>
        )}

        {/* TAB 3: Notice Board */}
        {activeTab === 'notice' && (user?.role === 'ADMIN' || user?.role === 'CRM') && (
          <Card className="bg-white border-slate-200 shadow-xs overflow-hidden border-indigo-100 rounded-2xl">
             <CardHeader className="bg-indigo-50/20 border-b border-indigo-100/30">
                <div className="flex items-center gap-2">
                   <Megaphone size={18} className="text-indigo-600 animate-pulse" />
                   <CardTitle className="text-slate-900 text-lg font-bold font-heading">Workspace Notice</CardTitle>
                </div>
                <CardDescription className="text-slate-500 font-medium text-xs">
                   Set the high-priority running notice shown dynamically to all users. 
                   This message is saved to the <strong className="font-semibold text-indigo-600">Master</strong> sheet at cell <strong className="font-semibold text-indigo-600">B2</strong>.
                </CardDescription>
             </CardHeader>
             <CardContent className="pt-6">
                <form onSubmit={handleSaveNotice} className="space-y-4">
                   <div className="space-y-2">
                      <Label htmlFor="notice-input" className="text-[10px] font-bold uppercase text-slate-400 tracking-widest block font-heading">Notice Content</Label>
                      <textarea
                         id="notice-input"
                         className="flex min-h-[120px] w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm text-slate-900 focus-visible:outline-none focus:ring-2 focus:ring-indigo-500/10 focus:border-indigo-400 font-sans leading-relaxed"
                         placeholder="Type notice message to display continuously to everyone..."
                         value={notice}
                         onChange={(e) => setNotice(e.target.value)}
                         required
                      />
                   </div>
                   <Button 
                      type="submit"
                      disabled={isSavingNotice}
                      className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs uppercase tracking-widest h-11 px-8 shadow-sm transition-all rounded-xl"
                   >
                      {isSavingNotice ? 'Saving Notice...' : 'Save Notice'}
                   </Button>
                </form>
             </CardContent>
          </Card>
        )}

        {/* TAB 4: Nodes & External Databases */}
        {activeTab === 'nodes' && (
          <Card className="bg-white border-slate-200 shadow-xs overflow-hidden rounded-2xl">
             <CardHeader className="bg-slate-50/50 border-b border-slate-100">
                <CardTitle className="text-slate-900 text-lg font-bold font-heading">Workspace Nodes</CardTitle>
                <CardDescription className="text-slate-500 font-medium text-xs">Manage workspace system nodes and connections.</CardDescription>
             </CardHeader>
             <CardContent className="space-y-6 pt-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="flex items-center justify-between p-5 rounded-2xl bg-slate-50 border border-slate-200 group hover:border-emerald-300 transition-colors">
                      <div className="flex items-center gap-4">
                         <div className="p-3 bg-emerald-50 rounded-xl text-emerald-600 shadow-sm">
                            <Database size={20} />
                         </div>
                         <div>
                            <p className="text-sm font-bold text-slate-900 font-heading">Workspace Database</p>
                            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-tight">Primary Storage Engine</p>
                         </div>
                      </div>
                      <Badge className="bg-emerald-100 text-emerald-700 border-0 font-bold text-[10px] px-2.5 py-0.5 rounded-full">CONNECTED</Badge>
                  </div>

                  <div className="flex items-center justify-between p-5 rounded-2xl bg-slate-50 border border-slate-200 group hover:border-emerald-300 transition-colors">
                      <div className="flex items-center gap-4">
                         <div className="p-3 bg-emerald-50 rounded-xl text-emerald-600 shadow-sm">
                            <Smartphone size={20} />
                         </div>
                         <div>
                            <p className="text-sm font-bold text-slate-900 font-heading">Maytapi WhatsApp Hub</p>
                            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-tight">Automated Stage Reschedule Dispatch</p>
                         </div>
                      </div>
                      <Badge className={waConfig.is_enabled ? "bg-emerald-100 text-emerald-700 border-0 font-bold text-[10px] px-2.5 py-0.5 rounded-full" : "bg-slate-100 text-slate-600 border-0 font-bold text-[10px] px-2.5 py-0.5 rounded-full"}>
                        {waConfig.is_enabled ? "ENABLED" : "STANDBY"}
                      </Badge>
                  </div>
                </div>

                <Separator className="bg-slate-100" />
                
                <div className="flex flex-col gap-2 pt-2">
                   <p className="text-[10px] font-extrabold uppercase text-rose-500 tracking-widest flex items-center gap-2 font-heading">
                      <Shield size={12} /> Security Zone
                   </p>
                   <p className="text-xs text-slate-400 font-medium">All API tokens and credentials are securely stored with role-based administrative access.</p>
                </div>
             </CardContent>
          </Card>
        )}

        {/* TAB 5: PAGE VISIBILITY (ADMIN ONLY) */}
        {activeTab === 'pages' && user?.role === 'ADMIN' && (
          <Card className="border-none shadow-sm rounded-2xl overflow-hidden bg-white">
            <CardHeader className="pb-4 border-b border-slate-50 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <CardTitle className="text-sm font-heading font-bold uppercase tracking-widest text-slate-800 flex items-center gap-2">
                  <Layers size={16} className="text-indigo-600" />
                  Sidebar &amp; Page Visibility
                </CardTitle>
                <CardDescription className="text-xs font-medium text-slate-400 mt-1">
                  Toggle which pages are shown or hidden in the sidebar navigation across the CRM.
                </CardDescription>
              </div>
              <Button
                type="button"
                onClick={handleSavePageVisibility}
                disabled={isSavingPages}
                className="bg-indigo-600 hover:bg-indigo-700 text-white font-heading font-bold text-xs uppercase tracking-wider rounded-xl px-5 shrink-0"
              >
                {isSavingPages ? 'Saving...' : 'Save Visibility'}
              </Button>
            </CardHeader>
            <CardContent className="pt-6 space-y-6">
              {PAGE_VISIBILITY_GROUPS.map((group) => (
                <div key={group.title} className="space-y-3">
                  <div>
                    <h3 className="text-xs font-heading font-bold uppercase tracking-wider text-slate-700">{group.title}</h3>
                    <p className="text-xs text-slate-400 mt-0.5">{group.description}</p>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                    {group.items.map((item) => {
                      const isVisible = pageVisibility[item.key] !== false;
                      return (
                        <div
                          key={item.key}
                          className={`flex items-center justify-between p-3.5 rounded-xl border transition-all ${
                            isVisible
                              ? 'bg-emerald-50/40 border-emerald-200/70'
                              : 'bg-slate-50/70 border-slate-200/70'
                          }`}
                        >
                          <div className="min-w-0 pr-3">
                            <Label htmlFor={`vis-${item.key}`} className="text-sm font-heading font-semibold text-slate-800 cursor-pointer block truncate">
                              {item.label}
                            </Label>
                            <span className="text-[11px] font-mono text-slate-400 block truncate">{item.path}</span>
                          </div>
                          <Switch
                            id={`vis-${item.key}`}
                            checked={isVisible}
                            onCheckedChange={(checked) =>
                              setPageVisibility((prev) => ({ ...prev, [item.key]: checked }))
                            }
                          />
                        </div>
                      );
                    })}
                  </div>
                  <Separator className="bg-slate-100 mt-4" />
                </div>
              ))}
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}
