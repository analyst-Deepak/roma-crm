import React, { useEffect, useState } from 'react';
import { 
  Activity, 
  Users, 
  CalendarDays, 
  Settings2, 
  LifeBuoy, 
  Video, 
  FileText, 
  DollarSign, 
  ShieldCheck, 
  Presentation, 
  ExternalLink,
  Layers,
  Sparkles
} from 'lucide-react';
import { useApi } from '../lib/api';

interface AppIconProps {
  id?: number | string;
  name: string;
  url: string;
  icon: React.ReactNode;
  category?: string;
}

const getIconForName = (name: string) => {
  const lowerName = (name || '').toLowerCase();
  if (lowerName.includes('video') || lowerName.includes('training')) return <Video size={24} />;
  if (lowerName.includes('help') || lowerName.includes('technical')) return <LifeBuoy size={24} />;
  if (lowerName.includes('alteration') || lowerName.includes('setting')) return <Settings2 size={24} />;
  if (lowerName.includes('leave')) return <CalendarDays size={24} />;
  if (lowerName.includes('attendance')) return <Users size={24} />;
  if (lowerName.includes('rate') || lowerName.includes('price')) return <DollarSign size={24} />;
  if (lowerName.includes('sample')) return <Layers size={24} />;
  if (lowerName.includes('deck') || lowerName.includes('sales')) return <Presentation size={24} />;
  if (lowerName.includes('verification') || lowerName.includes('verify')) return <ShieldCheck size={24} />;
  if (lowerName.includes('form')) return <FileText size={24} />;
  return <Activity size={24} />;
};

const DEFAULT_FALLBACK_APPS: { name: string; url: string }[] = [
  {
    name: 'Product Training Video',
    url: 'https://drive.google.com/file/d/1aZXJI9BkV042hRil-FN3KHY4K-E4QDfl/view?usp=sharing'
  },
  {
    name: 'Technical Help Form',
    url: 'https://docs.google.com/forms/d/e/1FAIpQLScf0KJBQlCXEA9aA597Fq6zB6cCTpsB_yVjZ-EkaGBXUVE5Vg/viewform?usp=dialog'
  },
  {
    name: 'System Alteration Form',
    url: 'https://docs.google.com/forms/d/e/1FAIpQLSewFXJwJjtXErhqO_PoCLqIi-eH7i3Qau94LcnARJsgiwf2Lw/viewform?usp=dialog'
  },
  {
    name: 'Leave Application',
    url: 'https://docs.google.com/forms/d/e/1FAIpQLSdyJDuUMLR7oI-1rULcwEYn-CWISSb-DUl-vWZxLlURbBaxQQ/viewform'
  },
  {
    name: 'Attendance',
    url: 'https://attendance01.vercel.app/login'
  },
  {
    name: 'Rate Enquiry Form',
    url: 'https://docs.google.com/forms/d/e/1FAIpQLSeWOajIs6LAXdPH4hzBxCOjFi5yQ9zQi7DvT4gs6pHmCC8e0Q/viewform'
  },
  {
    name: 'Sample Form',
    url: 'https://docs.google.com/forms/d/e/1FAIpQLScT6Sr_RzbeC5lA2w3LFs9pptct8yxQ6-DLsv6fm9prRPlveQ/viewform?usp=dialog'
  },
  {
    name: 'Sales Deck',
    url: 'https://docs.google.com/spreadsheets/d/12nzS8YyzEv_1BeW7KGfxdiVDIQb_w5c1oxXa3liHyoY/edit?usp=drive_open&ouid=113906479186417162902'
  },
  {
    name: 'Company Verification Form',
    url: 'https://docs.google.com/forms/d/e/1FAIpQLScdqqiXwcYrjE_dgKyoRlB8nt2nYIMGG9D4A3EWlZPD2IUFDQ/viewform'
  }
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
              const url = item.url;
              if (name && url && typeof url === 'string' && url.startsWith('http')) {
                appLinks.push({
                  id: item.id,
                  name,
                  url,
                  category: item.category || 'OTHER',
                  icon: getIconForName(name)
                });
              }
            });
          } else {
            // Legacy key-value sheet column format
            const firstRow = data[0];
            Object.keys(firstRow).forEach(key => {
              const url = firstRow[key];
              if (url && typeof url === 'string' && url.startsWith('http') && !key.startsWith('__col')) {
                appLinks.push({
                  name: key,
                  url: url,
                  icon: getIconForName(key)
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
            icon: getIconForName(app.name)
          })));
        }
      })
      .catch(err => {
        console.error("Failed to load Quick Access data:", err);
        setApps(DEFAULT_FALLBACK_APPS.map(app => ({
          ...app,
          icon: getIconForName(app.name)
        })));
      })
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="bg-white border border-slate-200 shadow-sm rounded-2xl p-8 mb-6 animate-pulse flex flex-col items-center justify-center h-48">
        <Activity className="animate-spin text-indigo-500 mb-3" size={28} />
        <span className="text-slate-500 font-medium text-sm">Loading tools and forms...</span>
      </div>
    );
  }

  if (apps.length === 0) return null;

  return (
    <div className="bg-white border border-slate-200 shadow-sm rounded-2xl p-6 sm:p-8 mb-6 transition-all">
      <div className="flex items-center justify-between mb-6 pb-4 border-b border-slate-100">
        <div className="flex items-center gap-2.5">
          <div className="p-2 bg-indigo-50 text-indigo-600 rounded-xl">
            <Sparkles size={18} />
          </div>
          <div>
            <h3 className="text-base font-bold text-slate-900 tracking-tight">
              Other Apps & Forms
            </h3>
            <p className="text-xs text-slate-500">
              Quick access to essential company utilities, sheets, and forms ({apps.length} tools available)
            </p>
          </div>
        </div>
      </div>
      
      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4 sm:gap-5">
        {apps.map((app, idx) => (
          <a
            key={app.id || idx}
            href={app.url}
            target="_blank"
            rel="noopener noreferrer"
            className="group relative flex flex-col items-center justify-center p-5 bg-slate-50/70 border border-slate-200/80 rounded-2xl hover:bg-white hover:border-indigo-300 hover:shadow-lg hover:-translate-y-1 transition-all duration-200 cursor-pointer text-center"
          >
            <div className="w-14 h-14 bg-white text-indigo-600 rounded-2xl flex items-center justify-center shadow-sm border border-slate-100 group-hover:scale-110 group-hover:bg-gradient-to-tr group-hover:from-indigo-600 group-hover:to-violet-600 group-hover:text-white group-hover:shadow-md transition-all duration-200 mb-3.5">
              {app.icon}
            </div>
            <span className="text-xs font-semibold text-slate-700 leading-snug group-hover:text-indigo-900 transition-colors line-clamp-2 px-1">
              {app.name}
            </span>
            <div className="absolute top-2.5 right-2.5 opacity-0 group-hover:opacity-100 transition-opacity text-indigo-400">
              <ExternalLink size={13} />
            </div>
          </a>
        ))}
      </div>
    </div>
  );
};
