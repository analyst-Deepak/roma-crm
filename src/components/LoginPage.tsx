import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { useApi } from '../lib/api';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Label } from './ui/label';
import { Checkbox } from './ui/checkbox';
import { LayoutDashboard, Eye, EyeOff, TrendingUp, Users, Target, BarChart3, ArrowRight, ShieldCheck, Zap, ChevronLeft } from 'lucide-react';
import { toast } from 'sonner';
import { motion, Variants } from 'framer-motion';

export default function LoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);
  const { login } = useAuth();
  const { request, loading } = useApi();
  const navigate = useNavigate();

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const data = await request('/api/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email, password }),
      });
      login(data.token, data.user);
      toast.success('Access initialized');
      navigate('/');
    } catch (err: any) {
      toast.error(err.message || 'Verification failed');
    }
  };

  // Animation Variants
  const staggerContainer: Variants = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: {
        staggerChildren: 0.1,
        delayChildren: 0.2,
      },
    },
  };

  const fadeUpVariant: Variants = {
    hidden: { opacity: 0, y: 30 },
    visible: { 
      opacity: 1, 
      y: 0, 
      transition: { 
        type: 'spring' as const, 
        stiffness: 300, 
        damping: 24 
      } 
    },
  };

  return (
    <div className="min-h-screen w-full flex bg-white font-sans overflow-hidden">
      
      {/* Left Panel - Branding (Hidden on Mobile) */}
      <div className="hidden lg:flex w-1/2 bg-gradient-to-br from-[#0a2e26] via-[#07221c] to-[#051814] relative flex-col justify-between p-12 overflow-hidden">
        {/* Dynamic Abstract Background */}
        <div className="absolute inset-0 z-0">
          <motion.div 
            animate={{ 
              scale: [1, 1.2, 1],
              opacity: [0.3, 0.5, 0.3],
            }}
            transition={{ duration: 8, repeat: Infinity, ease: "easeInOut" }}
            className="absolute top-[-20%] left-[-10%] w-[60%] h-[60%] bg-emerald-600/30 blur-[120px] rounded-full mix-blend-screen" 
          />
          <motion.div 
            animate={{ 
              scale: [1, 1.3, 1],
              opacity: [0.2, 0.4, 0.2],
            }}
            transition={{ duration: 10, repeat: Infinity, ease: "easeInOut", delay: 1 }}
            className="absolute bottom-[-10%] right-[-10%] w-[60%] h-[60%] bg-teal-500/25 blur-[120px] rounded-full mix-blend-screen" 
          />
        </div>
        
        {/* Floating Grid Pattern */}
        <div className="absolute inset-0 z-0 opacity-[0.03]" style={{ backgroundImage: 'linear-gradient(to right, #ffffff 1px, transparent 1px), linear-gradient(to bottom, #ffffff 1px, transparent 1px)', backgroundSize: '40px 40px' }}></div>

        {/* Logo Section */}
        <motion.div 
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.8, ease: "easeOut" }}
          className="z-10 flex items-center gap-3"
        >
          <div className="h-11 rounded-xl overflow-hidden border border-emerald-400/25 shadow-lg bg-gradient-to-r from-emerald-500/20 to-teal-500/20 backdrop-blur-md px-3.5 py-1.5 flex items-center">
            <img src="/romas-logo.jpg" alt="ROMAS" className="h-8 w-auto object-contain grayscale contrast-[3.5] mix-blend-screen" />
          </div>
        </motion.div>

        {/* Main Content & Text Animation */}
        <div className="z-10 w-full max-w-lg relative">
          
          <motion.div
            variants={staggerContainer}
            initial="hidden"
            animate="visible"
            className="mb-8"
          >
            <div className="flex flex-wrap gap-x-3 gap-y-1 text-5xl xl:text-6xl font-black text-white leading-[1.1] font-heading uppercase tracking-tight">
              <motion.span variants={fadeUpVariant}>Accelerate</motion.span>
              <motion.span variants={fadeUpVariant} className="text-transparent bg-clip-text bg-gradient-to-r from-emerald-400 to-teal-300">Your Sales</motion.span>
              <motion.span variants={fadeUpVariant}>Pipeline.</motion.span>
            </div>
          </motion.div>

          <motion.p 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.6 }}
            className="text-slate-400 text-lg leading-relaxed font-medium max-w-md"
          >
            An enterprise-grade platform to track, analyze, and convert leads with powerful AI-driven insights.
          </motion.p>

          <motion.div 
            variants={staggerContainer}
            initial="hidden"
            animate="visible"
            className="mt-12 grid grid-cols-2 gap-4"
          >
            {[
              { icon: TrendingUp, label: "Analytics" },
              { icon: Users, label: "Team Sync" },
              { icon: Target, label: "Conversion" },
              { icon: Zap, label: "Automation" }
            ].map((item, idx) => (
              <motion.div 
                key={idx}
                variants={fadeUpVariant}
                whileHover={{ scale: 1.05, backgroundColor: "rgba(255,255,255,0.1)" }}
                className="flex items-center gap-3 p-3 bg-white/5 rounded-xl border border-white/5 backdrop-blur-md cursor-pointer transition-colors"
              >
                <div className="p-2 bg-emerald-500/20 rounded-lg"><item.icon className="text-emerald-400" size={18} /></div>
                <span className="text-slate-200 text-sm font-semibold uppercase tracking-wider">{item.label}</span>
              </motion.div>
            ))}
          </motion.div>
          
          {/* Floating Glassmorphic CRM Preview Card */}
          <motion.div 
            initial={{ opacity: 0, x: 50, y: 20 }}
            animate={{ opacity: 1, x: 0, y: 0 }}
            transition={{ duration: 1, delay: 0.8, type: "spring", stiffness: 100 }}
            className="absolute -right-16 -bottom-12 w-64 p-4 bg-white/10 backdrop-blur-xl border border-white/20 shadow-2xl rounded-2xl hidden xl:block"
          >
            <div className="flex items-center justify-between mb-4">
              <span className="text-white text-xs font-bold uppercase tracking-wider">Conversion Rate</span>
              <span className="text-emerald-400 text-xs font-bold bg-emerald-400/10 px-2 py-1 rounded-md">+14.2%</span>
            </div>
            <div className="flex items-end gap-2 h-16 w-full">
              {[40, 70, 45, 90, 65, 100, 85].map((height, i) => (
                <motion.div 
                  key={i}
                  initial={{ height: 0 }}
                  animate={{ height: `${height}%` }}
                  transition={{ duration: 1, delay: 1 + (i * 0.1) }}
                  className="flex-1 bg-emerald-500 rounded-sm opacity-80"
                />
              ))}
            </div>
          </motion.div>
        </div>

        <motion.div 
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.8, delay: 1 }}
          className="z-10 flex items-center justify-between w-full border-t border-white/10 pt-6 mt-12"
        >
          <div className="flex items-center gap-2 text-slate-500">
            <ShieldCheck size={16} />
            <span className="text-xs font-bold uppercase tracking-wider">Enterprise Security</span>
          </div>
          <p className="text-xs text-slate-500 font-bold uppercase tracking-[0.2em]">
            Developed By <span className="text-emerald-400">Deepak Sahu</span>
          </p>
        </motion.div>
      </div>

      {/* Right Panel - Login Form (Desktop Only with Clean White Theme 3D Elements) */}
      <div 
        className="hidden lg:flex lg:w-1/2 items-center justify-center p-4 sm:p-8 bg-gradient-to-br from-[#f6fefc] via-[#eefbf7] to-[#e7f8f3] relative min-h-screen overflow-hidden select-none"
        style={{ perspective: '1200px' }}
      >
        {/* 3D Background Glowing Mesh Orbs & Light Pillars */}
        <div className="absolute inset-0 pointer-events-none overflow-hidden z-0">
          {/* Animated 3D Light Orb 1 */}
          <motion.div 
            animate={{ 
              x: [0, 35, -25, 0],
              y: [0, -40, 25, 0],
              scale: [1, 1.2, 0.95, 1],
              opacity: [0.45, 0.7, 0.45],
            }}
            transition={{ duration: 10, repeat: Infinity, ease: "easeInOut" }}
            className="absolute -top-[15%] -right-[10%] w-[520px] h-[520px] bg-gradient-to-br from-emerald-200/60 via-teal-200/40 to-transparent blur-[100px] rounded-full"
          />
          {/* Animated 3D Light Orb 2 */}
          <motion.div 
            animate={{ 
              x: [0, -30, 20, 0],
              y: [0, 35, -25, 0],
              scale: [1, 1.15, 1, 1],
              opacity: [0.35, 0.6, 0.35],
            }}
            transition={{ duration: 12, repeat: Infinity, ease: "easeInOut", delay: 2 }}
            className="absolute -bottom-[15%] -left-[10%] w-[480px] h-[480px] bg-gradient-to-tr from-teal-200/60 via-cyan-200/40 to-transparent blur-[100px] rounded-full"
          />

          {/* 3D Floating Isometric Grid Plane (Light Theme) */}
          <div 
            className="absolute inset-0 opacity-[0.06]"
            style={{
              backgroundImage: 'linear-gradient(to right, #059669 1px, transparent 1px), linear-gradient(to bottom, #059669 1px, transparent 1px)',
              backgroundSize: '44px 44px',
              transform: 'rotateX(55deg) translateY(-20%) scale(1.5)',
              transformOrigin: '50% 0%',
            }}
          />

          {/* 3D Orbiting Gyroscope Rings (Light Theme) */}
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[580px] h-[580px] pointer-events-none opacity-60">
            <motion.div 
              animate={{ rotateZ: 360, rotateX: [65, 75, 65] }}
              transition={{ duration: 25, repeat: Infinity, ease: "linear" }}
              className="absolute inset-0 rounded-full border border-emerald-400/30 border-dashed"
              style={{ transformStyle: 'preserve-3d' }}
            />
            <motion.div 
              animate={{ rotateZ: -360, rotateY: [60, 70, 60] }}
              transition={{ duration: 20, repeat: Infinity, ease: "linear" }}
              className="absolute inset-8 rounded-full border border-teal-400/30 border-dotted"
              style={{ transformStyle: 'preserve-3d' }}
            />
            <motion.div 
              animate={{ rotateZ: 360, rotateX: [45, 55, 45], rotateY: [30, 40, 30] }}
              transition={{ duration: 30, repeat: Infinity, ease: "linear" }}
              className="absolute inset-16 rounded-full border border-cyan-300/30"
              style={{ transformStyle: 'preserve-3d' }}
            />
          </div>

          {/* Floating 3D Micro Crystals / Bubbles */}
          {[
            { top: '15%', left: '18%', size: 10, delay: 0, dur: 5, color: 'bg-emerald-300/70 border border-emerald-200' },
            { top: '22%', right: '14%', size: 8, delay: 1, dur: 7, color: 'bg-teal-300/70 border border-teal-200' },
            { bottom: '20%', left: '12%', size: 12, delay: 2, dur: 6, color: 'bg-cyan-300/70 border border-cyan-200' },
            { bottom: '16%', right: '16%', size: 9, delay: 0.5, dur: 8, color: 'bg-emerald-300/70 border border-emerald-200' },
            { top: '48%', right: '8%', size: 7, delay: 1.5, dur: 6.5, color: 'bg-teal-300/70 border border-teal-200' },
          ].map((pt, idx) => (
            <motion.div
              key={idx}
              animate={{ 
                y: [0, -18, 0, 18, 0],
                x: [0, 10, 0, -10, 0],
                rotateZ: [0, 180, 360],
                opacity: [0.4, 0.9, 0.4],
                scale: [1, 1.2, 1]
              }}
              transition={{ duration: pt.dur, repeat: Infinity, delay: pt.delay, ease: "easeInOut" }}
              className={`absolute rounded-full ${pt.color} shadow-sm backdrop-blur-sm`}
              style={{ 
                top: pt.top, 
                left: pt.left, 
                right: pt.right, 
                bottom: pt.bottom, 
                width: pt.size, 
                height: pt.size 
              }}
            />
          ))}
        </div>

        {/* Interactive 3D Card Container */}
        <div className="relative w-full max-w-[440px] z-10 py-6">
          
          {/* Floating 3D Badge 1 - Top Left: Real-time Live Status (Depth: Z +45px) */}
          <motion.div
            initial={{ opacity: 0, x: -30, y: -20 }}
            animate={{ 
              opacity: 1, 
              x: 0, 
              y: [0, -8, 0],
            }}
            transition={{ 
              opacity: { duration: 0.8, delay: 0.6 },
              y: { duration: 4, repeat: Infinity, ease: "easeInOut" }
            }}
            className="absolute -top-4 -left-6 z-30 px-3.5 py-1.5 rounded-full bg-white/95 backdrop-blur-xl border border-emerald-100 shadow-[0_12px_30px_-5px_rgba(16,185,129,0.22)] flex items-center gap-2"
          >
            <span className="relative flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
            </span>
            <span className="text-[11px] font-heading font-bold text-slate-900 tracking-wider uppercase">Live CRM 2.0</span>
          </motion.div>

          {/* Floating 3D Badge 2 - Bottom Right: High Security Shield (Depth: Z +35px) */}
          <motion.div
            initial={{ opacity: 0, x: 30, y: 20 }}
            animate={{ 
              opacity: 1, 
              x: 0, 
              y: [0, 8, 0],
            }}
            transition={{ 
              opacity: { duration: 0.8, delay: 0.8 },
              y: { duration: 5, repeat: Infinity, ease: "easeInOut", delay: 1 }
            }}
            className="absolute -bottom-3 -right-5 z-30 px-3.5 py-1.5 rounded-xl bg-white/95 backdrop-blur-xl border border-teal-100 shadow-[0_12px_30px_-5px_rgba(20,184,166,0.2)] flex items-center gap-2"
          >
            <ShieldCheck size={15} className="text-teal-600" />
            <span className="text-[10px] font-heading font-bold text-slate-800 tracking-widest uppercase">Secured Cloud Access</span>
          </motion.div>

          {/* 3D Glassmorphism Pure White Login Card */}
          <motion.div
            initial={{ opacity: 0, scale: 0.94, rotateX: 10, y: 30 }}
            animate={{ opacity: 1, scale: 1, rotateX: 0, y: 0 }}
            transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
            whileHover={{ 
              rotateX: -3,
              rotateY: 4,
              scale: 1.015,
              transition: { duration: 0.3, ease: "easeOut" }
            }}
            className="w-full bg-white/95 p-8 sm:p-10 rounded-[2.2rem] shadow-[0_25px_70px_-15px_rgba(5,150,105,0.2),0_10px_30px_-10px_rgba(0,0,0,0.06)] border border-white/80 relative z-20 backdrop-blur-2xl overflow-hidden group"
            style={{ transformStyle: 'preserve-3d' }}
          >
            {/* Dynamic Glass Specular Reflection Highlight */}
            <div 
              className="absolute inset-0 rounded-[2.2rem] pointer-events-none opacity-40 group-hover:opacity-75 transition-opacity duration-500"
              style={{
                background: 'linear-gradient(135deg, rgba(16,185,129,0.08) 0%, rgba(255,255,255,0.6) 40%, transparent 70%, rgba(20,184,166,0.08) 100%)'
              }}
            />

            {/* Top Multi-Color Neon Accent */}
            <div className="absolute top-0 left-0 right-0 h-[3px] bg-gradient-to-r from-emerald-500 via-teal-500 to-cyan-400" />

            {/* Inner Precision Hairline Ring */}
            <div className="absolute inset-[1px] rounded-[calc(2.2rem-1px)] pointer-events-none ring-1 ring-inset ring-slate-100" />

            {/* Header Content with 3D Depth */}
            <div className="space-y-2 text-center sm:text-left relative z-10">
              <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-lg bg-emerald-50 border border-emerald-100 text-emerald-600 text-[10px] font-heading font-bold uppercase tracking-widest mb-1">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-600 animate-pulse"></span>
                Secure Workspace
              </div>
              <motion.h2 
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.2, duration: 0.5 }}
                className="text-3xl font-black text-slate-900 font-heading tracking-tight uppercase"
              >
                Welcome Back
              </motion.h2>
              <motion.p 
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.3, duration: 0.5 }}
                className="text-slate-500 font-medium text-sm leading-relaxed"
              >
                Enter your credentials to securely access your workspace and manage your pipeline.
              </motion.p>
            </div>
            
            {/* Form Fields */}
            <form onSubmit={handleLogin} className="space-y-5 mt-7 relative z-10">
              <motion.div 
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.4, duration: 0.5 }}
                className="space-y-4"
              >
                <div className="space-y-1.5 group">
                  <Label htmlFor="email" className="text-[11px] uppercase font-bold text-slate-500 tracking-widest group-focus-within:text-emerald-600 transition-colors">User ID / Email</Label>
                  <div className="relative">
                    <Input 
                      id="email" 
                      type="text" 
                      placeholder="Enter your ID or Email" 
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      required
                      className="bg-slate-50/70 border-slate-200 text-slate-900 h-12 font-medium px-4 rounded-xl focus-visible:ring-4 focus-visible:ring-emerald-500/10 transition-all border focus-visible:border-emerald-500 focus-visible:bg-white shadow-sm placeholder:text-slate-400 text-sm"
                    />
                  </div>
                </div>
                
                <div className="space-y-1.5 group">
                  <div className="flex items-center justify-between">
                    <Label htmlFor="password" className="text-[11px] uppercase font-bold text-slate-500 tracking-widest group-focus-within:text-emerald-600 transition-colors">Password</Label>
                    <a href="#" className="text-[10px] font-bold text-emerald-600 hover:text-emerald-800 uppercase tracking-widest transition-colors">Forgot Password?</a>
                  </div>
                  <div className="relative">
                    <Input 
                      id="password" 
                      type={showPassword ? "text" : "password"} 
                      placeholder="••••••••"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      required
                      className="bg-slate-50/70 border-slate-200 text-slate-900 h-12 font-medium px-4 pr-12 rounded-xl focus-visible:ring-4 focus-visible:ring-emerald-500/10 transition-all border focus-visible:border-emerald-500 focus-visible:bg-white shadow-sm placeholder:text-slate-400 text-sm tracking-widest"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 hover:text-emerald-600 transition-colors p-1"
                    >
                      {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                    </button>
                  </div>
                </div>
                
                <div className="flex items-center space-x-3 pt-1">
                  <Checkbox 
                    id="remember" 
                    checked={rememberMe}
                    onCheckedChange={(checked) => setRememberMe(checked as boolean)}
                    className="border-slate-300 data-[state=checked]:bg-emerald-600 data-[state=checked]:border-emerald-600 rounded w-4 h-4"
                  />
                  <label htmlFor="remember" className="text-[11px] uppercase font-bold text-slate-500 tracking-wider cursor-pointer select-none">Remember me for 30 days</label>
                </div>
              </motion.div>
              
              <motion.div 
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.5, duration: 0.5 }}
                className="pt-2"
              >
                <Button 
                   type="submit" 
                   className="w-full bg-slate-900 hover:bg-emerald-600 text-white font-bold h-12 rounded-xl uppercase tracking-widest text-xs shadow-lg shadow-slate-900/10 hover:shadow-emerald-600/25 hover:scale-[1.01] active:scale-[0.99] transition-all duration-300 border-0 group relative overflow-hidden"
                   disabled={loading}
                >
                  {/* Button Specular Shimmer */}
                  <div className="absolute inset-0 w-full h-full bg-gradient-to-r from-transparent via-white/20 to-transparent -translate-x-full group-hover:translate-x-full transition-transform duration-1000 ease-in-out"></div>

                  {loading ? (
                    <div className="flex items-center justify-center gap-2 relative z-10 w-full">
                      <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                      <span>Authenticating...</span>
                    </div>
                  ) : (
                    <div className="flex items-center justify-center gap-2 relative z-10 w-full">
                      <span>Sign In to Workspace</span>
                      <ArrowRight size={16} className="group-hover:translate-x-1.5 transition-transform duration-300" />
                    </div>
                  )}
                </Button>
              </motion.div>
            </form>
          </motion.div>
        </div>
      </div>

      {/* Mobile-Only Layout — Clean Light App Login Theme */}
      <div className="lg:hidden w-full h-[100dvh] flex flex-col relative overflow-hidden bg-gradient-to-br from-emerald-600 via-teal-600 to-emerald-700">
        
        {/* Soft Ambient Light Accents */}
        <div className="absolute inset-0 z-0 overflow-hidden pointer-events-none">
          <motion.div 
            animate={{ 
              x: [0, 25, -15, 0],
              y: [0, -25, 15, 0],
              scale: [1, 1.2, 0.95, 1],
              opacity: [0.25, 0.45, 0.25],
            }}
            transition={{ duration: 10, repeat: Infinity, ease: "easeInOut" }}
            className="absolute -top-[15%] -left-[15%] w-[65%] h-[45%] bg-white/20 blur-[80px] rounded-full"
          />
          <motion.div 
            animate={{ 
              x: [0, -20, 15, 0],
              y: [0, 20, -15, 0],
              scale: [1, 1.15, 1],
              opacity: [0.2, 0.35, 0.2],
            }}
            transition={{ duration: 12, repeat: Infinity, ease: "easeInOut", delay: 2 }}
            className="absolute top-[10%] -right-[15%] w-[55%] h-[40%] bg-teal-300/25 blur-[80px] rounded-full"
          />
        </div>

        {/* Subtle grid overlay */}
        <div className="absolute inset-0 z-0 opacity-[0.05]" style={{ backgroundImage: 'linear-gradient(to right, #ffffff 1px, transparent 1px), linear-gradient(to bottom, #ffffff 1px, transparent 1px)', backgroundSize: '32px 32px' }}></div>

        {/* Top Section — Logo & Brand */}
        <div className="flex-shrink-0 flex flex-col items-center justify-center px-6 py-6 relative z-10" style={{ height: '27%', minHeight: '165px' }}>
          <motion.div
            initial={{ opacity: 0, scale: 0.85, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            transition={{ duration: 0.6, type: "spring", stiffness: 200 }}
            className="relative mb-3"
          >
            <div className="relative h-14 px-5 py-2.5 bg-white/15 backdrop-blur-md rounded-2xl flex items-center justify-center shadow-xl border border-white/30">
              <img src="/romas-logo.jpg" alt="ROMAS" className="h-9 w-auto object-contain grayscale contrast-[3.5] mix-blend-screen" />
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2, duration: 0.5 }}
            className="text-center"
          >
            <p className="text-[11px] text-emerald-50 font-semibold tracking-[0.25em] uppercase">Lead Management System</p>
          </motion.div>
        </div>

        {/* Bottom Card — Clean White App Sheet */}
        <motion.div
          initial={{ opacity: 0, y: 50 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.15, ease: [0.16, 1, 0.3, 1] }}
          className="flex-1 relative z-10 flex flex-col"
        >
          <div className="flex-1 rounded-t-[2rem] bg-white px-6 pt-7 pb-5 flex flex-col justify-between shadow-[0_-12px_40px_-10px_rgba(0,0,0,0.18)]">
            <div className="flex-1 flex flex-col justify-center max-w-sm mx-auto w-full">
              {/* Header */}
              <motion.div 
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.3, duration: 0.4 }}
                className="text-center mb-5"
              >
                <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-50 border border-emerald-100 text-emerald-700 text-[10px] font-heading font-bold uppercase tracking-widest mb-2">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-600 animate-pulse"></span>
                  Secure Workspace
                </div>
                <h2 className="text-2xl font-heading font-black text-slate-900 uppercase tracking-tight">Welcome Back</h2>
                <p className="text-xs text-slate-500 font-medium mt-1">Sign in to continue to your workspace</p>
              </motion.div>

              <form onSubmit={handleLogin} className="space-y-3.5">
                {/* Email Input */}
                <motion.div 
                  initial={{ opacity: 0, x: -15 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.4, duration: 0.4 }}
                >
                  <div className="border border-slate-200 focus-within:border-emerald-500 focus-within:ring-4 focus-within:ring-emerald-500/10 rounded-2xl px-4 py-2 flex flex-col transition-all h-[56px] justify-center bg-slate-50/70 focus-within:bg-white shadow-xs">
                    <span className="text-[9px] font-bold text-slate-400 uppercase tracking-[0.18em]">User ID / Email</span>
                    <input 
                      type="text"
                      placeholder="Enter your email or ID"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      required
                      className="border-0 bg-transparent p-0 h-6 text-[14px] font-semibold text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-0 mt-0.5 w-full"
                    />
                  </div>
                </motion.div>

                {/* Password Input */}
                <motion.div 
                  initial={{ opacity: 0, x: -15 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.45, duration: 0.4 }}
                >
                  <div className="relative border border-slate-200 focus-within:border-emerald-500 focus-within:ring-4 focus-within:ring-emerald-500/10 rounded-2xl px-4 py-2 flex flex-col transition-all h-[56px] justify-center bg-slate-50/70 focus-within:bg-white shadow-xs">
                    <span className="text-[9px] font-bold text-slate-400 uppercase tracking-[0.18em]">Password</span>
                    <input 
                      type={showPassword ? "text" : "password"} 
                      placeholder="••••••••••••"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      required
                      className="border-0 bg-transparent p-0 h-6 pr-8 text-[14px] font-semibold text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-0 mt-0.5 w-full tracking-widest"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 hover:text-emerald-600 transition-colors"
                    >
                      {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                    </button>
                  </div>
                </motion.div>

                {/* Remember Me */}
                <motion.div 
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ delay: 0.5, duration: 0.4 }}
                  className="flex items-center space-x-2.5 pt-0.5"
                >
                  <Checkbox 
                    id="mobile-remember" 
                    checked={rememberMe}
                    onCheckedChange={(checked) => setRememberMe(checked as boolean)}
                    className="border-slate-300 data-[state=checked]:bg-emerald-600 data-[state=checked]:border-emerald-600 rounded w-4 h-4"
                  />
                  <label htmlFor="mobile-remember" className="text-[11px] uppercase font-bold text-slate-500 tracking-wider cursor-pointer select-none">Remember me for 30 days</label>
                </motion.div>

                {/* Sign In Button */}
                <motion.div 
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.55, duration: 0.4 }}
                  className="pt-2"
                >
                  <Button 
                     type="submit" 
                     className="w-full h-[50px] rounded-2xl uppercase tracking-[0.18em] text-xs font-black border-0 group relative overflow-hidden shadow-lg shadow-emerald-600/25 transition-all duration-300 hover:shadow-emerald-500/40 active:scale-[0.98]"
                     style={{ background: 'linear-gradient(135deg, #059669 0%, #0d9488 100%)' }}
                     disabled={loading}
                  >
                    {loading ? (
                      <div className="flex items-center justify-center gap-2.5 w-full relative z-10">
                        <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                        <span className="text-white">Authenticating...</span>
                      </div>
                    ) : (
                      <div className="flex items-center justify-center gap-2 w-full relative z-10">
                        <span className="text-white">Sign In</span>
                        <ArrowRight size={16} className="text-white/90 group-hover:translate-x-1 transition-transform duration-300" />
                      </div>
                    )}
                  </Button>
                </motion.div>
              </form>
            </div>

            {/* Footer with security badge */}
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.65, duration: 0.4 }}
              className="mt-3 flex flex-col items-center gap-1.5 shrink-0"
            >
              <div className="flex items-center gap-1.5 text-slate-400">
                <ShieldCheck size={12} className="text-emerald-600" />
                <span className="text-[9px] font-bold uppercase tracking-[0.2em]">Secured Connection</span>
              </div>
              <p className="text-[10px] text-slate-400 font-bold uppercase tracking-[0.2em]">
                Developed By <span className="text-emerald-600">Deepak Sahu</span>
              </p>
            </motion.div>
          </div>
        </motion.div>
      </div>
    </div>
  );
}
