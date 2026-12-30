import React, { useEffect, useState } from 'react';
import { 
  Activity, 
  UserCheck, 
  CalendarCheck2, 
  SlidersHorizontal, 
  Headphones, 
  PlayCircle, 
  FileText, 
  IndianRupee, 
  ShieldCheck, 
  Presentation, 
  ExternalLink,
  PackageCheck,
  Sparkles
} from 'lucide-react';
import { useApi } from '../lib/api';

interface AppStyle {
  icon: React.ReactNode;
  gradient: string;
  shadow: string;
}

interface AppIconProps {
  id?: number | string;
  name: string;
  url: string;
  style: AppStyle;
  category?: string;
}

const getAppStyle = (name: string): AppStyle => {
  const lowerName = (name || '').toLowerCase();
  if (lowerName.includes('video') || lowerName.includes('training')) {
    return { icon: <PlayCircle size={26} strokeWidth={2} />, gradient: 'from-rose-500 to-pink-600', shadow: 'shadow-rose-500/25' };
  }
  if (lowerName.includes('help') || lowerName.includes('technical')) {
    return { icon: <Headphones size={26} strokeWidth={2} />, gradient: 'from-sky-500 to-blue-600', shadow: 'shadow-sky-500/25' };
  }
  if (lowerName.includes('alteration') || lowerName.includes('setting')) {
    return { icon: <SlidersHorizontal size={26} strokeWidth={2} />, gradient: 'from-amber-500 to-orange-600', shadow: 'shadow-amber-500/25' };
  }
  if (lowerName.includes('leave')) {
    return { icon: <CalendarCheck2 size={26} strokeWidth={2} />, gradient: 'from-emerald-500 to-teal-600', shadow: 'shadow-emerald-500/25' };
  }
  if (lowerName.includes('attendance')) {
    return { icon: <UserCheck size={26} strokeWidth={2} />, gradient: 'from-cyan-500 to-teal-600', shadow: 'shadow-cyan-500/25' };
  }
  if (lowerName.includes('rate') || lowerName.includes('price')) {
    return { icon: <IndianRupee size={26} strokeWidth={2} />, gradient: 'from-green-500 to-emerald-600', shadow: 'shadow-green-500/25' };
  }
  if (lowerName.includes('sample')) {
    return { icon: <PackageCheck size={26} strokeWidth={2} />, gradient: 'from-violet-500 to-purple-600', shadow: 'shadow-violet-500/25' };
  }
  if (lowerName.includes('deck') || lowerName.includes('sales')) {
    return { icon: <Presentation size={26} strokeWidth={2} />, gradient: 'from-fuchsia-500 to-pink-600', shadow: 'shadow-fuchsia-500/25' };
  }
  if (lowerName.includes('verification') || lowerName.includes('verify')) {
    return { icon: <ShieldCheck size={26} strokeWidth={2} />, gradient: 'from-teal-500 to-cyan-600', shadow: 'shadow-teal-500/25' };
  }
  if (lowerName.includes('form')) {
    return { icon: <FileText size={26} strokeWidth={2} />, gradient: 'from-emerald-500 to-teal-600', shadow: 'shadow-emerald-500/25' };
  }
  return { icon: <Activity size={26} strokeWidth={2} />, gradient: 'from-emerald-500 to-teal-600', shadow: 'shadow-emerald-500/25' };
};

const DEFAULT_FALLBACK_APPS: { name: string; url: string }[] = [
  { name: 'Product Training Video', url: '' },
  { name: 'Technical Help Form', url: '' },
  { name: 'System Alteration Form', url: '' },
  { name: 'Leave Application', url: '' },
  { name: 'Attendance', url: '' },
  { name: 'Rate Enquiry Form', url: '' },
  { name: 'Sample Form', url: '' },
  { name: 'Sales Deck', url: '' },
  { name: 'Company Verification Form', url: '' }
];

export const QuickAccessApps = () => {
  const [apps, setApps] = useState<AppIconProps[]>([]);
  const [loading, setLoading] = useState(true);
  const { request } = useApi();

  useEffect(() => {
    request('/api/quick-access')
      .then((data: any) => {
        const appLinks: AppIconProps[] = [];
        if (Array.isArray(data) && data.length > 0) {
          // Check if array has objects with name / title & url (D1 Quick_Access table rows)
          if (data[0].name || data[0].title || (data[0].url && typeof data[0].url === 'string')) {
            data.forEach((item: any) => {
              const name = item.name || item.title;
              if (name) {
                appLinks.push({
                  id: item.id,
                  name,
                  url: '',
                  category: item.category || 'OTHER',
                  style: getAppStyle(name)
                });
              }
            });
          } else {
            // Legacy key-value sheet column format
            const firstRow = data[0];
            Object.keys(firstRow).forEach(key => {
              const url = firstRow[key];
              if (url && typeof url === 'string' && !key.startsWith('__col')) {
                appLinks.push({
                  name: key,
                  url: '',
                  style: getAppStyle(key)
                });
              }
            });
          }
        }

        if (appLinks.length > 0) {
          setApps(appLinks);
        } else {
          setApps(DEFAULT_FALLBACK_APPS.map(app => ({
            ...app,
            style: getAppStyle(app.name)
          })));
        }
      })
      .catch(err => {
        console.error("Failed to load Quick Access data:", err);
        setApps(DEFAULT_FALLBACK_APPS.map(app => ({
          ...app,
          style: getAppStyle(app.name)
        })));
      })
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="bg-white border border-slate-200 shadow-sm rounded-2xl p-8 mb-6 animate-pulse flex flex-col items-center justify-center h-48">
        <Activity className="animate-spin text-emerald-500 mb-3" size={28} />
        <span className="text-slate-500 font-medium text-sm">Loading tools and forms...</span>
      </div>
    );
  }

  if (apps.length === 0) return null;

  return (
    <div className="bg-white border border-slate-200 shadow-sm rounded-2xl p-4 sm:p-6 mb-4 transition-all">
      <div className="flex items-center justify-between mb-4 sm:mb-6 pb-3 sm:pb-4 border-b border-slate-100">
        <div className="flex items-center gap-2.5">
          <div className="p-2 bg-emerald-50 text-emerald-600 rounded-xl">
            <Sparkles size={18} />
          </div>
          <div>
            <h3 className="text-sm sm:text-base font-bold text-slate-900 tracking-tight">
              Other Apps & Forms
            </h3>
            <p className="text-[11px] sm:text-xs text-slate-500">
              Quick access to essential company utilities, sheets, and forms ({apps.length} tools available)
            </p>
          </div>
        </div>
      </div>
      
      <div className="grid grid-cols-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-x-3 gap-y-5 sm:gap-4">
        {apps.map((app, idx) => (
          <div
            key={app.id || idx}
            className="group relative flex flex-col items-center justify-start p-1 sm:p-5 bg-transparent sm:bg-slate-50/70 border-0 sm:border sm:border-slate-200/80 rounded-none sm:rounded-2xl sm:hover:bg-white sm:hover:border-emerald-300 sm:hover:shadow-lg sm:hover:-translate-y-1 transition-all duration-200 cursor-default text-center"
          >
            <div className={`w-14 h-14 bg-gradient-to-br ${app.style.gradient} text-white rounded-[18px] sm:rounded-2xl flex items-center justify-center shadow-lg ${app.style.shadow} group-hover:scale-105 sm:group-hover:scale-110 group-hover:shadow-xl transition-all duration-200 mb-2 sm:mb-3.5 ring-2 sm:ring-4 ring-white`}>
              {app.style.icon}
            </div>
            <span className="text-[11px] sm:text-xs font-medium sm:font-semibold text-slate-700 leading-tight group-hover:text-emerald-900 transition-colors line-clamp-2 px-0.5">
              {app.name}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
};
