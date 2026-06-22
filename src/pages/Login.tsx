import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
  Shield, User, GraduationCap, Crown, Users, Loader2, Sparkles,
} from "lucide-react";

function getOAuthUrl() {
  const kimiAuthUrl = import.meta.env.VITE_KIMI_AUTH_URL;
  const appID = import.meta.env.VITE_APP_ID;
  const redirectUri = `${window.location.origin}/api/oauth/callback`;
  const state = btoa(redirectUri);

  const url = new URL(`${kimiAuthUrl}/api/oauth/authorize`);
  url.searchParams.set("client_id", appID);
  url.searchParams.set("redirect_uri", redirectUri);
  url.searchParams.set("response_type", "code");
  url.searchParams.set("scope", "profile");
  url.searchParams.set("state", state);

  return url.toString();
}

type DemoAccount = {
  unionId: string;
  name: string;
  role: "admin" | "teacher" | "student";
  desc: string;
  highlight?: boolean;
};

const demoAccounts: DemoAccount[] = [
  { unionId: "demo-admin",   name: "张管理", role: "admin",   desc: "系统管理员" },
  { unionId: "demo-teacher", name: "李教授", role: "teacher", desc: "查看全班学情数据", highlight: true },
  { unionId: "demo-s2",      name: "赵思远", role: "student", desc: "优秀学生 · 综合88分", highlight: true },
  { unionId: "demo-s4",      name: "刘子轩", role: "student", desc: "优秀学生 · 综合80分", highlight: true },
  { unionId: "demo-s1",      name: "王小明", role: "student", desc: "学生 · 综合72分" },
  { unionId: "demo-s6",      name: "周天宇", role: "student", desc: "优秀学生 · 综合85分" },
];

const roleIcon = {
  admin:   Crown,
  teacher: GraduationCap,
  student: User,
};

const roleGradient = {
  admin:   "from-amber-500/10 to-orange-500/10 border-amber-200 hover:border-amber-300 hover:from-amber-500/20",
  teacher: "from-emerald-500/10 to-teal-500/10 border-emerald-200 hover:border-emerald-300 hover:from-emerald-500/20",
  student: "from-blue-500/10 to-indigo-500/10 border-blue-200 hover:border-blue-300 hover:from-blue-500/20",
};

const roleIconBg = {
  admin:   "bg-amber-100 text-amber-600",
  teacher: "bg-emerald-100 text-emerald-600",
  student: "bg-blue-100 text-blue-600",
};

async function demoLogin(unionId: string) {
  const res = await fetch("/api/demo-login", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ unionId }),
  });
  if (!res.ok) throw new Error("Demo login failed");
  window.location.href = "/";
}

export default function Login() {
  const [loadingId, setLoadingId] = useState<string | null>(null);

  const handleDemoLogin = async (account: DemoAccount) => {
    setLoadingId(account.unionId);
    try {
      await demoLogin(account.unionId);
    } catch {
      setLoadingId(null);
    }
  };

  const hasKimiOAuth = !!import.meta.env.VITE_KIMI_AUTH_URL;

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-slate-50 via-blue-50/30 to-indigo-50/30 p-4">
      {/* Decorative blobs */}
      <div className="absolute top-20 left-20 w-72 h-72 bg-amber-200/20 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute bottom-20 right-20 w-96 h-96 bg-blue-200/20 rounded-full blur-3xl pointer-events-none" />

      <Card className="w-full max-w-lg border-0 shadow-2xl shadow-slate-200/50 rounded-3xl relative overflow-hidden">
        {/* Header */}
        <div className="relative px-8 pt-10 pb-6 text-center">
          <div className="relative mx-auto w-16 h-16 rounded-2xl bg-gradient-to-br from-amber-400 to-amber-600 flex items-center justify-center shadow-xl shadow-amber-500/30 mb-5">
            <Shield className="h-8 w-8 text-white" />
            <div className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-emerald-400 border-2 border-white" />
          </div>
          <CardTitle className="text-2xl font-bold text-slate-900 tracking-tight">漏洞伙伴</CardTitle>
          <p className="text-sm text-slate-500 mt-1.5">AI赋能网络安全教学平台</p>
        </div>

        <CardContent className="px-8 pb-8 space-y-5">
          {/* Kimi OAuth (only if configured) */}
          {hasKimiOAuth && (
            <>
              <Button
                className="w-full h-12 rounded-2xl text-base font-semibold"
                size="lg"
                onClick={() => { window.location.href = getOAuthUrl(); }}
              >
                Sign in with Kimi
              </Button>

              <div className="relative">
                <div className="absolute inset-0 flex items-center">
                  <div className="w-full border-t border-slate-200" />
                </div>
                <div className="relative flex justify-center">
                  <span className="bg-white px-4 text-xs font-medium text-slate-400 uppercase tracking-wider">演示模式</span>
                </div>
              </div>
            </>
          )}

          {/* Demo mode header */}
          {!hasKimiOAuth && (
            <div className="flex items-center gap-2 justify-center mb-1">
              <Sparkles className="h-4 w-4 text-amber-500" />
              <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">选择演示身份</span>
              <Sparkles className="h-4 w-4 text-amber-500" />
            </div>
          )}

          {/* Recommended accounts */}
          <div className="space-y-2">
            <p className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider px-1">推荐演示</p>
            <div className="grid grid-cols-1 gap-2">
              {demoAccounts.filter(a => a.highlight).map((account) => {
                const Icon = roleIcon[account.role];
                const isLoading = loadingId === account.unionId;
                return (
                  <button
                    key={account.unionId}
                    onClick={() => handleDemoLogin(account)}
                    disabled={isLoading}
                    className={`flex items-center gap-3.5 p-3.5 rounded-2xl border-2 bg-gradient-to-r transition-all duration-200 text-left group ${roleGradient[account.role]} disabled:opacity-60`}
                  >
                    <div className={`w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0 ${roleIconBg[account.role]}`}>
                      {isLoading ? <Loader2 className="h-5 w-5 animate-spin" /> : <Icon className="h-5 w-5" />}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="font-semibold text-slate-800 text-sm">{account.name}</p>
                      <p className="text-xs text-slate-500">{account.desc}</p>
                    </div>
                    <span className="text-xs font-medium text-slate-400 group-hover:text-slate-600 transition-colors flex-shrink-0">
                      进入 →
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Other accounts */}
          <div className="space-y-2">
            <p className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider px-1">其他身份</p>
            <div className="flex flex-wrap gap-2">
              {demoAccounts.filter(a => !a.highlight).map((account) => {
                const Icon = roleIcon[account.role];
                const isLoading = loadingId === account.unionId;
                return (
                  <button
                    key={account.unionId}
                    onClick={() => handleDemoLogin(account)}
                    disabled={isLoading}
                    className="flex items-center gap-2 px-3 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 hover:border-slate-300 transition-all text-left disabled:opacity-60"
                  >
                    {isLoading ? <Loader2 className="h-4 w-4 animate-spin text-slate-400" /> : <Icon className="h-4 w-4 text-slate-500" />}
                    <div>
                      <p className="text-xs font-semibold text-slate-700">{account.name}</p>
                      <p className="text-[10px] text-slate-400">{account.desc}</p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Footer hint */}
          <p className="text-center text-[11px] text-slate-400 pt-2">
            <Users className="h-3 w-3 inline mr-1" />
            演示数据已预填充 · 包含16条漏洞记录、12个知识原子、4段AI对话
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
