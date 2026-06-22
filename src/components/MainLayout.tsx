import { Link, useLocation } from "react-router";
import { useAuth } from "@/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import {
  Shield, BookOpen, Brain, ClipboardCheck, LayoutDashboard,
  LogOut, ChevronLeft, ChevronRight, GraduationCap, User, Sparkles
} from "lucide-react";
import { useState } from "react";

const navItems = [
  { icon: LayoutDashboard, label: "仪表盘", path: "/" },
  { icon: Shield, label: "学情分析", path: "/learning" },
  { icon: BookOpen, label: "知识原子", path: "/knowledge" },
  { icon: Brain, label: "漏洞伴学数字人", path: "/digital" },
  { icon: ClipboardCheck, label: "考核评估", path: "/assessment" },
];

export default function MainLayout({ children }: { children: React.ReactNode }) {
  const location = useLocation();
  const { user, logout } = useAuth();
  const [collapsed, setCollapsed] = useState(false);

  return (
    <div className="flex h-screen bg-[#f0f2f5] font-sans">
      {/* Sidebar */}
      <aside
        className={`flex flex-col relative transition-all duration-500 ease-[cubic-bezier(0.4,0,0.2,1)] ${
          collapsed ? "w-[68px]" : "w-[250px]"
        }`}
        style={{
          background: "linear-gradient(180deg, #0a1628 0%, #0d1b2a 40%, #111d32 100%)",
        }}
      >
        {/* Subtle pattern overlay */}
        <div className="absolute inset-0 opacity-[0.03]" style={{
          backgroundImage: `radial-gradient(circle at 1px 1px, rgba(255,255,255,0.8) 1px, transparent 0)`,
          backgroundSize: '20px 20px'
        }} />

        {/* Logo */}
        <div className="relative flex items-center gap-3 px-4 h-[68px] border-b border-white/[0.06]">
          <div className="relative flex-shrink-0">
            <div className="absolute inset-0 rounded-lg bg-amber-500/20 blur-md" />
            <div className="relative w-9 h-9 rounded-lg bg-gradient-to-br from-amber-400 to-amber-600 flex items-center justify-center shadow-lg shadow-amber-500/20">
              <Shield className="h-5 w-5 text-white" />
            </div>
          </div>
          {!collapsed && (
            <div className="overflow-hidden animate-fade-in">
              <h1 className="text-[15px] font-bold text-white/95 tracking-tight">漏洞伙伴</h1>
              <p className="text-[10px] text-white/35 -mt-0.5 tracking-widest uppercase">VulnPartner</p>
            </div>
          )}
        </div>

        {/* Navigation */}
        <ScrollArea className="flex-1 py-4 relative">
          <nav className="px-3 space-y-1">
            <div className={`px-3 mb-3 ${collapsed ? 'text-center' : ''}`}>
              {!collapsed && <span className="text-[10px] font-semibold text-white/25 uppercase tracking-[0.15em]">主菜单</span>}
              {collapsed && <div className="w-4 h-px bg-white/20 mx-auto" />}
            </div>
            {navItems.map((item) => {
              const isActive = location.pathname === item.path;
              return (
                <Link key={item.path} to={item.path} className="block">
                  <Button
                    variant="ghost"
                    className={`w-full justify-start gap-3 h-[42px] relative transition-all duration-300 ${
                      isActive
                        ? "text-amber-400 hover:text-amber-300"
                        : "text-white/50 hover:text-white/90 hover:bg-white/[0.04]"
                    } ${collapsed ? "px-2.5" : "px-3"}`}
                    style={isActive ? {
                      background: "linear-gradient(90deg, rgba(232,150,58,0.12) 0%, rgba(232,150,58,0.04) 100%)",
                    } : undefined}
                  >
                    {isActive && (
                      <div className="absolute left-0 top-1/2 -translate-y-1/2 w-[3px] h-5 rounded-r-full bg-amber-400" />
                    )}
                    <item.icon className={`h-[18px] w-[18px] flex-shrink-0 transition-transform duration-300 ${isActive ? 'scale-110' : ''}`} />
                    {!collapsed && (
                      <span className={`text-[13px] font-medium transition-all ${isActive ? 'tracking-wide' : ''}`}>
                        {item.label}
                      </span>
                    )}
                    {isActive && !collapsed && (
                      <Sparkles className="h-3 w-3 ml-auto text-amber-400/60 animate-pulse" />
                    )}
                  </Button>
                </Link>
              );
            })}
          </nav>
        </ScrollArea>

        {/* User section */}
        <div className="relative border-t border-white/[0.06] p-3">
          {!collapsed && user && (
            <div className="px-2 py-2 mb-2 animate-fade-in">
              <div className="flex items-center gap-2.5">
                <div className="relative">
                  <div className="w-8 h-8 rounded-full bg-gradient-to-br from-slate-600 to-slate-700 flex items-center justify-center ring-2 ring-white/10">
                    <User className="h-3.5 w-3.5 text-white/70" />
                  </div>
                  <div className="absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-emerald-500 ring-2 ring-[#0d1b2a]" />
                </div>
                <div className="overflow-hidden flex-1 min-w-0">
                  <p className="text-[13px] font-medium text-white/85 truncate">{user.name || "用户"}</p>
                  <p className="text-[10px] text-white/35 truncate">
                    {user.role === "teacher" ? "教师" : user.role === "admin" ? "管理员" : "学生"}
                  </p>
                </div>
              </div>
            </div>
          )}
          <div className="flex gap-1">
            <Button
              variant="ghost" size="sm"
              className="flex-1 text-white/30 hover:text-white/70 hover:bg-white/[0.04] h-8"
              onClick={() => setCollapsed(!collapsed)}
            >
              {collapsed ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
            </Button>
            <Button
              variant="ghost" size="sm"
              className="flex-1 text-white/30 hover:text-red-400 hover:bg-red-500/10 h-8"
              onClick={logout}
            >
              <LogOut className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </aside>

      {/* Main content */}
      <main className="flex-1 flex flex-col overflow-hidden min-w-0">
        {/* Top bar */}
        <header className="h-[68px] bg-white/80 backdrop-blur-xl border-b border-slate-200/60 flex items-center justify-between px-8 flex-shrink-0">
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-2 text-sm text-slate-500">
              <GraduationCap className="h-4 w-4 text-slate-400" />
              <span className="font-medium">AI赋能网络安全教学平台</span>
            </div>
            <Separator orientation="vertical" className="h-4 bg-slate-200" />
            <span className="text-xs font-semibold px-2.5 py-1 rounded-full" style={{
              background: user?.role === "teacher" ? "linear-gradient(135deg, #e8963a15, #e8963a08)" :
                user?.role === "student" ? "linear-gradient(135deg, #3a9bc415, #3a9bc408)" :
                "linear-gradient(135deg, #1a3c5a15, #1a3c5a08)",
              color: user?.role === "teacher" ? "#b8762e" : user?.role === "student" ? "#2e7a9c" : "#1a3c5a",
              border: `1px solid ${user?.role === "teacher" ? "#e8963a25" : user?.role === "student" ? "#3a9bc425" : "#1a3c5a25"}`,
            }}>
              {user?.role === "teacher" ? "教师端" : user?.role === "student" ? "学生端" : "管理端"}
            </span>
          </div>
          <div className="flex items-center gap-4 text-xs text-slate-400">
            <span className="flex items-center gap-1.5">
              <span className="relative flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500" />
              </span>
              系统运行正常
            </span>
            <span>漏洞挖掘与应用课程</span>
          </div>
        </header>

        {/* Content area */}
        <div className="flex-1 overflow-auto p-8">
          <div className="max-w-[1400px] mx-auto animate-fade-in-up">
            {children}
          </div>
        </div>
      </main>
    </div>
  );
}
