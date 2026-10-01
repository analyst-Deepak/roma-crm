import React, { useState, useEffect } from 'react';
import { useApi } from '../lib/api';
import { User, UserRole } from '../types';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Label } from './ui/label';
import { 
  Dialog, 
  DialogContent, 
  DialogHeader, 
  DialogTitle, 
  DialogTrigger,
  DialogFooter,
  DialogDescription
} from './ui/dialog';
import { 
  Select, 
  SelectContent, 
  SelectItem, 
  SelectTrigger, 
  SelectValue 
} from './ui/select';
import { toast } from 'sonner';
import { 
  UserPlus, 
  User as UserIcon, 
  Shield, 
  Mail, 
  Edit2, 
  Trash2, 
  Key, 
  Users, 
  Phone, 
  MessageSquare, 
  Send,
  PhoneCall,
  Sparkles,
  Smartphone
} from 'lucide-react';
import { Badge } from './ui/badge';
import { Avatar, AvatarFallback, AvatarImage } from './ui/avatar';
import { getEmbeddableUrl } from '../lib/utils';

export default function UserManagement() {
  const { request, loading } = useApi();
  const [users, setUsers] = useState<User[]>([]);
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [newUser, setNewUser] = useState({
    name: '',
    email: '',
    role: UserRole.SALES,
    employee_id: '',
    mobile: '',
    password: 'password'
  });
  const [editingUser, setEditingUser] = useState<User | null>(null);

  // Send WhatsApp Dialog States
  const [isWaOpen, setIsWaOpen] = useState(false);
  const [waRecipientUser, setWaRecipientUser] = useState<User | null>(null);
  const [waRecipientMobile, setWaRecipientMobile] = useState('');
  const [waMessageText, setWaMessageText] = useState('');
  const [isSendingWa, setIsSendingWa] = useState(false);

  const fetchUsers = async () => {
    try {
      const data = await request('/api/users');
      setUsers(Array.isArray(data) ? data : []);
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    fetchUsers();
  }, []);

  const handleAddUser = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editingUser) {
        await request(`/api/users/${editingUser.id}`, {
          method: 'PUT',
          body: JSON.stringify(newUser),
        });
        toast.success('User updated successfully');
      } else {
        await request('/api/users', {
          method: 'POST',
          body: JSON.stringify(newUser),
        });
        toast.success('User added successfully');
      }
      setIsAddOpen(false);
      setEditingUser(null);
      setNewUser({ name: '', email: '', role: UserRole.SALES, employee_id: '', mobile: '', password: 'password' });
      fetchUsers();
    } catch (err: any) {
      toast.error(err.message || 'Failed to save user');
    }
  };

  const handleDeleteUser = async (id: string) => {
    if (!confirm('Are you sure you want to delete this user?')) return;
    try {
      await request(`/api/users/${id}`, { method: 'DELETE' });
      toast.success('User deleted successfully');
      fetchUsers();
    } catch (err: any) {
      toast.error(err.message);
    }
  };

  const openEdit = (user: User) => {
    setEditingUser(user);
    setNewUser({
      name: user.name || '',
      email: user.email || '',
      role: user.role || UserRole.SALES,
      employee_id: user.employee_id || user.id || '',
      mobile: user.mobile || '',
      password: ''
    });
    setIsAddOpen(true);
  };

  const openSendWhatsApp = (user: User) => {
    setWaRecipientUser(user);
    setWaRecipientMobile(user.mobile || '');
    setWaMessageText(`👋 Hello ${user.name},\n\nThis is an operational update from Piramal CRM.\n\n⚡ Please check your scheduled follow-ups for today.\n\n_Piramal Petroleum Pvt. Ltd._`);
    setIsWaOpen(true);
  };

  const handleSendWhatsAppSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!waRecipientMobile.trim()) {
      toast.error('Mobile number is required to send WhatsApp message');
      return;
    }
    if (!waMessageText.trim()) {
      toast.error('Message content cannot be empty');
      return;
    }

    setIsSendingWa(true);
    try {
      const res = await request('/api/users/send-whatsapp', {
        method: 'POST',
        body: JSON.stringify({
          userId: waRecipientUser?.id,
          mobile: waRecipientMobile.trim(),
          message: waMessageText.trim()
        })
      });

      if (res && res.success) {
        toast.success(`WhatsApp message sent successfully to ${waRecipientUser?.name || waRecipientMobile}!`);
        setIsWaOpen(false);
      } else {
        toast.error(res?.error || 'Failed to send WhatsApp message');
      }
    } catch (err: any) {
      toast.error(err.message || 'Error sending WhatsApp message');
    } finally {
      setIsSendingWa(false);
    }
  };

  const getRoleBadge = (role: UserRole) => {
    if (role === UserRole.ADMIN) {
      return (
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[9px] font-bold uppercase tracking-wider bg-rose-50 text-rose-600 border border-rose-100">
          <Shield size={9} /> Admin
        </span>
      );
    }
    if (role === UserRole.CRM) {
      return (
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[9px] font-bold uppercase tracking-wider bg-amber-50 text-amber-600 border border-amber-100">
          CRM
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[9px] font-bold uppercase tracking-wider bg-indigo-50 text-indigo-600 border border-indigo-100">
        Sales
      </span>
    );
  };

  const AddUserDialog = (
    <Dialog open={isAddOpen} onOpenChange={(open) => {
      setIsAddOpen(open);
      if (!open) {
        setEditingUser(null);
        setNewUser({ name: '', email: '', role: UserRole.SALES, employee_id: '', mobile: '', password: 'password' });
      }
    }}>
      <DialogTrigger asChild>
        <Button className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold h-11 px-6 uppercase tracking-wider text-xs gap-2 rounded-xl shadow-xs transition-all">
          <UserPlus size={16} /> Add Team Member
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-[480px] bg-white rounded-3xl p-6 shadow-2xl border-slate-200">
        <DialogHeader className="pb-2 border-b border-slate-100">
          <DialogTitle className="text-xl font-bold text-slate-900 tracking-tight font-heading">
            {editingUser ? 'Edit Team Member' : 'Add New Team Member'}
          </DialogTitle>
          <DialogDescription className="text-xs text-slate-400 font-medium">
            Configure employee credentials, WhatsApp contact number, and authorization tier.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleAddUser} className="space-y-4 pt-3">
          <div className="space-y-1.5">
            <Label className="text-[10px] font-bold uppercase text-slate-400 tracking-widest font-heading">
              Full Legal Name <span className="text-rose-500">*</span>
            </Label>
            <Input 
              placeholder="e.g. Rahul Verma"
              value={newUser.name}
              onChange={e => setNewUser({...newUser, name: e.target.value})}
              className="bg-slate-50 border-slate-300 h-11 text-slate-900 font-medium px-4 rounded-xl"
              required
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label className="text-[10px] font-bold uppercase text-slate-400 tracking-widest font-heading">
                Corporate Email <span className="text-rose-500">*</span>
              </Label>
              <Input 
                type="email"
                placeholder="name@piramal.com"
                value={newUser.email}
                onChange={e => setNewUser({...newUser, email: e.target.value})}
                className="bg-slate-50 border-slate-300 h-11 text-slate-900 font-medium px-4 rounded-xl"
                required
              />
            </div>

            <div className="space-y-1.5">
              <Label className="text-[10px] font-bold uppercase text-slate-400 tracking-widest font-heading">
                WhatsApp / Mobile <span className="text-rose-500">*</span>
              </Label>
              <Input 
                type="tel"
                placeholder="e.g. 9876543210"
                value={newUser.mobile}
                onChange={e => setNewUser({...newUser, mobile: e.target.value})}
                className="bg-slate-50 border-slate-300 h-11 text-slate-900 font-medium px-4 rounded-xl font-mono"
                required
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label className="text-[10px] font-bold uppercase text-slate-400 tracking-widest font-heading">
                Role Permission <span className="text-rose-500">*</span>
              </Label>
              <Select 
                value={newUser.role} 
                onValueChange={(val: UserRole) => setNewUser({...newUser, role: val})}
              >
                <SelectTrigger className="bg-slate-50 border-slate-300 h-11 text-slate-900 font-medium px-4 rounded-xl">
                  <SelectValue placeholder="Select role" />
                </SelectTrigger>
                <SelectContent className="bg-white border-slate-200 rounded-xl">
                  <SelectItem value={UserRole.ADMIN}>Admin (Full Control)</SelectItem>
                  <SelectItem value={UserRole.CRM}>CRM Operator</SelectItem>
                  <SelectItem value={UserRole.SALES}>Sales Executive</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label className="text-[10px] font-bold uppercase text-slate-400 tracking-widest font-heading">
                Employee ID <span className="text-rose-500">*</span>
              </Label>
              <Input 
                placeholder="e.g. PPPL-101"
                value={newUser.employee_id}
                onChange={e => setNewUser({...newUser, employee_id: e.target.value})}
                className="bg-slate-50 border-slate-300 h-11 text-slate-900 font-mono text-xs px-4 rounded-xl uppercase"
                required
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <Label className="text-[10px] font-bold uppercase text-slate-400 tracking-widest font-heading">
              {editingUser ? 'Reset Password (Optional)' : 'Password'}
            </Label>
            <Input 
              type="text"
              placeholder={editingUser ? 'Leave blank to keep existing password' : 'User password'}
              value={newUser.password}
              onChange={e => setNewUser({...newUser, password: e.target.value})}
              className="bg-slate-50 border-slate-300 h-11 text-slate-900 font-medium px-4 rounded-xl"
              required={!editingUser}
            />
          </div>

          <DialogFooter className="pt-2">
            <Button type="submit" className="w-full bg-slate-900 hover:bg-slate-800 text-white font-bold h-12 uppercase tracking-widest text-xs rounded-xl shadow-md transition-all">
              {editingUser ? 'Update Account' : 'Provision Account'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );

  return (
    <div className="w-full space-y-6 animate-in fade-in duration-300 pb-16 px-1 sm:px-2">
      {/* Top Header Card */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-6 rounded-2xl border border-slate-200/80 shadow-xs">
        <div>
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-xl bg-indigo-600/10 text-indigo-600 flex items-center justify-center font-bold">
              <Users size={20} />
            </div>
            <div>
              <h2 className="text-2xl font-extrabold tracking-tight text-slate-900 font-heading">
                User Management
              </h2>
              <p className="text-slate-500 font-medium text-xs">Manage executive access, WhatsApp contact numbers, and dispatch direct notifications.</p>
            </div>
          </div>
        </div>
        
        <div className="flex items-center gap-3">
          <div className="hidden sm:flex items-center gap-2.5 px-3.5 py-1.5 bg-indigo-50 border border-indigo-100 rounded-xl">
            <span className="h-2 w-2 rounded-full bg-indigo-600"></span>
            <span className="text-xs font-bold text-indigo-700">{users.length} Active Staff</span>
          </div>
          {AddUserDialog}
        </div>
      </div>

      {/* Main Full-Width Table Card */}
      <div className="bg-white border border-slate-200/90 rounded-2xl shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse font-sans">
            <thead className="bg-slate-50/80 border-b border-slate-200 text-[10px] font-bold uppercase tracking-wider text-slate-500">
              <tr>
                <th className="py-3.5 pl-6 text-left">Identity</th>
                <th className="py-3.5 px-4 text-left">Email Address</th>
                <th className="py-3.5 px-4 text-left">WhatsApp / Mobile</th>
                <th className="py-3.5 px-4 text-left">Employee ID</th>
                <th className="py-3.5 px-4 text-left">Permission Tier</th>
                <th className="py-3.5 pr-6 text-right">Quick Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {users.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-16 text-center text-slate-400 font-medium text-xs">
                    {loading ? 'Loading user directory...' : 'No active users found.'}
                  </td>
                </tr>
              ) : (
                users.map((u) => (
                  <tr key={u.id} className="hover:bg-slate-50/70 transition-colors group">
                    <td className="py-3.5 pl-6">
                      <div className="flex items-center gap-3">
                        <Avatar className="w-9 h-9 ring-2 ring-indigo-500/10">
                          {u.profile_url && <AvatarImage src={getEmbeddableUrl(u.profile_url)} referrerPolicy="no-referrer" />}
                          <AvatarFallback className="bg-indigo-50 text-indigo-600 font-bold text-xs">
                            {u.name?.charAt(0) || <UserIcon size={14} />}
                          </AvatarFallback>
                        </Avatar>
                        <div>
                          <p className="text-sm font-bold text-slate-900 leading-none mb-1">{u.name}</p>
                          <p className="text-[10px] font-medium text-slate-400 uppercase tracking-wide">Active Account</p>
                        </div>
                      </div>
                    </td>
                    <td className="py-3.5 px-4">
                      <span className="text-xs font-semibold text-slate-700">{u.email}</span>
                    </td>
                    <td className="py-3.5 px-4">
                      {u.mobile ? (
                        <div className="flex items-center gap-2">
                          <span className="font-mono font-bold text-slate-800 text-xs">{u.mobile}</span>
                          <span className="h-1.5 w-1.5 rounded-full bg-emerald-500"></span>
                        </div>
                      ) : (
                        <span className="text-slate-400 text-xs italic">Not configured</span>
                      )}
                    </td>
                    <td className="py-3.5 px-4">
                      <span className="font-mono text-[10px] font-bold text-slate-600 bg-slate-100 border border-slate-200 px-2.5 py-1 rounded-lg uppercase">
                        {u.employee_id || u.id}
                      </span>
                    </td>
                    <td className="py-3.5 px-4">{getRoleBadge(u.role)}</td>
                    <td className="py-3.5 pr-6">
                      <div className="flex items-center justify-end gap-1.5">
                        {/* Send WhatsApp Message Button */}
                        <button 
                          onClick={() => openSendWhatsApp(u)} 
                          className="h-8 px-2.5 flex items-center gap-1.5 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 transition-colors text-[11px] font-bold"
                          title={`Send WhatsApp message to ${u.name}`}
                        >
                          <MessageSquare size={13} className="text-emerald-600" />
                          <span>Send WhatsApp</span>
                        </button>

                        {/* Edit User Button */}
                        <button 
                          onClick={() => openEdit(u)} 
                          className="w-8 h-8 flex items-center justify-center rounded-lg text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 transition-colors"
                          title="Edit User"
                        >
                          <Edit2 size={14} />
                        </button>

                        {/* Delete User Button */}
                        <button 
                          onClick={() => handleDeleteUser(u.id)} 
                          className="w-8 h-8 flex items-center justify-center rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors"
                          title="Delete User"
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Send Direct WhatsApp Dialog */}
      <Dialog open={isWaOpen} onOpenChange={setIsWaOpen}>
        <DialogContent className="sm:max-w-[500px] bg-white rounded-3xl p-6 shadow-2xl border-slate-200">
          <DialogHeader className="pb-3 border-b border-slate-100">
            <div className="flex items-center gap-2">
              <div className="h-8 w-8 rounded-lg bg-emerald-600 text-white flex items-center justify-center font-bold">
                <MessageSquare size={16} />
              </div>
              <div>
                <DialogTitle className="text-lg font-bold text-slate-900 font-heading">
                  Send WhatsApp to {waRecipientUser?.name}
                </DialogTitle>
                <DialogDescription className="text-xs text-slate-400">
                  Dispatch an instant SMS / WhatsApp notification directly to this team member.
                </DialogDescription>
              </div>
            </div>
          </DialogHeader>

          <form onSubmit={handleSendWhatsAppSubmit} className="space-y-4 pt-3">
            <div className="space-y-1.5">
              <Label className="text-[10px] font-bold uppercase text-slate-400 tracking-widest font-heading">
                Recipient Mobile / WhatsApp Number <span className="text-rose-500">*</span>
              </Label>
              <Input 
                placeholder="e.g. 9876543210"
                value={waRecipientMobile}
                onChange={(e) => setWaRecipientMobile(e.target.value)}
                className="bg-slate-50 border-slate-300 h-11 text-slate-900 font-mono font-bold text-xs px-4 rounded-xl"
                required
              />
            </div>

            {/* Quick Template Fill Pills */}
            <div className="space-y-1.5">
              <Label className="text-[10px] font-bold uppercase text-slate-400 tracking-widest font-heading block">
                Quick Preset Templates
              </Label>
              <div className="flex flex-wrap gap-1.5">
                {[
                  {
                    label: '🔔 Follow-up Reminder',
                    msg: `🔔 *Follow-up Reminder*\n\nDear ${waRecipientUser?.name || 'Staff'},\n\nPlease review your scheduled follow-ups and update latest notes in CRM.\n\n_Piramal Petroleum Pvt. Ltd._`
                  },
                  {
                    label: '📅 Meeting Alert',
                    msg: `📅 *Meeting Alert*\n\nDear ${waRecipientUser?.name || 'Staff'},\n\nA new client meeting has been assigned to you. Please check the Meeting section in CRM.\n\n_Piramal Petroleum Pvt. Ltd._`
                  },
                  {
                    label: '⚡ Urgent Action Required',
                    msg: `⚡ *URGENT ACTION REQUIRED*\n\nDear ${waRecipientUser?.name || 'Staff'},\n\nPlease immediately check the CRM pipeline for high-priority lead updates.\n\n_Piramal Petroleum Pvt. Ltd._`
                  }
                ].map((preset, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => setWaMessageText(preset.msg)}
                    className="text-[10px] font-bold px-2.5 py-1 bg-slate-50 hover:bg-emerald-50 text-slate-700 hover:text-emerald-700 border border-slate-200 hover:border-emerald-300 rounded-lg transition-colors"
                  >
                    {preset.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-1.5">
              <Label className="text-[10px] font-bold uppercase text-slate-400 tracking-widest font-heading">
                Message Body <span className="text-rose-500">*</span>
              </Label>
              <textarea 
                rows={6}
                value={waMessageText}
                onChange={(e) => setWaMessageText(e.target.value)}
                placeholder="Type your WhatsApp message here..."
                className="w-full text-xs font-sans p-3 rounded-xl border border-slate-300 bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/20 leading-relaxed text-slate-800"
                required
              />
            </div>

            <DialogFooter className="pt-2">
              <Button 
                type="submit" 
                disabled={isSendingWa}
                className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-bold h-12 uppercase tracking-widest text-xs rounded-xl shadow-md transition-all gap-2"
              >
                <Send size={15} />
                <span>{isSendingWa ? 'Sending WhatsApp...' : 'Send WhatsApp Message'}</span>
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}