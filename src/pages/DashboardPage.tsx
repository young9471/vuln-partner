import { useAuth } from "@/hooks/useAuth";
import { trpc } from "@/providers/trpc";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Link } from "react-router";
import {
  Shield, BookOpen, Brain, ClipboardCheck, Target,
  TrendingUp, AlertTriangle, CheckCircle, Users,
  Zap, Award, ArrowRight, Activity, Flame, ArrowDownRight, ArrowUpRight, Network
} from "lucide-react";
import {
  ResponsiveContainer, AreaChart, Area, Tooltip
} from "recharts";

export default function DashboardPage() {
  const { user } = useAuth();
  const isTeacher = user?.role === "teacher" || user?.role === "admin";

  // 教师端：统计 + 全部评估记录 + 全部诚信检测（用于待办与动态）
  const { data: stats } = trpc.assessment.dashboardStats.useQuery(undefined, { enabled: isTeacher });
  const { data: allAssessments } = trpc.assessment.allAssessments.useQuery(undefined, { enabled: isTeacher });
  const { data: allIntegrity } = trpc.assessment.allIntegrityChecks.useQuery(undefined, { enabled: isTeacher });
  // 学生端：实时学习数据 + 六维评估记录 + 知识原子进度
  const { data: myAssessment } = trpc.learning.myAssessment.useQuery(undefined, { enabled: !isTeacher });
  const { data: myRecord } = trpc.assessment.myAssessment.useQuery(undefined, { enabled: !isTeacher });
  const { data: studentProgress } = trpc.knowledge.studentProgress.useQuery(undefined, { enabled: !isTeacher });

  const overallScore = myRecord?.overallScore || 0;
  const levelInfo = overallScore >= 80 ? { label: "专家级", color: "text-purple-600", bg: "bg-purple-50 border-purple-200" } :
    overallScore >= 60 ? { label: "高级", color: "text-emerald-600", bg: "bg-emerald-50 border-emerald-200" } :
    overallScore >= 40 ? { label: "中级", color: "text-amber-600", bg: "bg-amber-50 border-amber-200" } :
    { label: "初级", color: "text-slate-600", bg: "bg-slate-50 border-slate-200" };

  // 教师端：待审查的诚信检测（reviewedBy 为空视为未审查）
  const pendingIntegrityCount = allIntegrity?.filter((ic) => ic.reviewedBy === null).length ?? 0;
  // 教师端：最近评估动态（接口已按时间倒序，取前 8 条）
  const recentAssessments = allAssessments?.slice(0, 8) ?? [];
  // 教师端：评估平均分趋势（按时间正序取分数字段）
  const trendData = [...(allAssessments ?? [])]
    .sort((a, b) => new Date(a.createdAt ?? 0).getTime() - new Date(b.createdAt ?? 0).getTime())
    .map((a, i) => ({ idx: i + 1, score: a.overallScore || 0 }));

  // 学生端：六维能力，找出最强 / 最弱维度
  const studentDims = [
    { name: "提问能力", value: myRecord?.questioningAbility || 0 },
    { name: "纠错能力", value: myRecord?.errorCorrection || 0 },
    { name: "操作能力", value: myRecord?.operationAbility || 0 },
    { name: "设计能力", value: myRecord?.designAbility || 0 },
    { name: "知识保持", value: 100 - (myRecord?.knowledgeDecay || 0) },
    { name: "学术诚信", value: myRecord?.academicIntegrity || 0 },
  ];
  const strongest = studentDims.reduce((a, b) => (b.value > a.value ? b : a), studentDims[0]);
  const weakest = studentDims.reduce((a, b) => (b.value < a.value ? b : a), studentDims[0]);

  return (
    <div className="space-y-8">
      {/* Welcome header */}
      <div className="flex items-end justify-between">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <h1 className="text-3xl font-bold text-slate-900 tracking-tight">
              欢迎回来，{user?.name || "用户"}
            </h1>
            <Zap className="h-6 w-6 text-amber-500 animate-pulse" />
          </div>
          <p className="text-slate-500 text-sm mt-1">
            {isTeacher ? "教学概览：现在整体情况怎么样，哪些事需要处理" : "持续学习，提升你的漏洞挖掘能力"}
          </p>
        </div>
        {!isTeacher && (
          <div className={`px-4 py-2 rounded-xl border ${levelInfo.bg} flex items-center gap-2`}>
            <Award className={`h-5 w-5 ${levelInfo.color}`} />
            <div>
              <p className={`text-xs font-semibold ${levelInfo.color}`}>{levelInfo.label}</p>
              <p className="text-[10px] text-slate-500">综合评分 {overallScore} 分</p>
            </div>
          </div>
        )}
      </div>

      {/* Teacher Dashboard：概览与待办入口，明细数据见考核评估页 */}
      {isTeacher && stats && (
        <>
          {/* Stats cards */}
          <div className="grid grid-cols-4 gap-5 stagger-children">
            {[
              { label: "学生总数", value: stats.totalStudents, icon: Users, color: "from-blue-500 to-blue-600", light: "bg-blue-50 text-blue-600" },
              { label: "评估次数", value: stats.totalAssessments, icon: ClipboardCheck, color: "from-emerald-500 to-emerald-600", light: "bg-emerald-50 text-emerald-600" },
              { label: "平均分", value: stats.averageScore, icon: TrendingUp, color: "from-amber-500 to-amber-600", light: "bg-amber-50 text-amber-600" },
              { label: "风险案例", value: stats.flaggedCases, icon: AlertTriangle, color: "from-red-500 to-red-600", light: "bg-red-50 text-red-600" },
            ].map((item) => (
              <Card key={item.label} className="card-hover border-0 shadow-sm overflow-hidden relative">
                <div className={`absolute top-0 right-0 w-24 h-24 rounded-full -translate-y-8 translate-x-8 bg-gradient-to-br ${item.color} opacity-[0.07]`} />
                <CardContent className="p-5 relative">
                  <div className="flex items-start justify-between">
                    <div>
                      <p className="text-xs font-medium text-slate-500 uppercase tracking-wider">{item.label}</p>
                      <p className="text-3xl font-bold text-slate-900 mt-1">{item.value}</p>
                    </div>
                    <div className={`w-11 h-11 rounded-xl ${item.light} flex items-center justify-center`}>
                      <item.icon className="h-5 w-5" />
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>

          {/* 待办 + 动态 + 趋势 */}
          <div className="grid grid-cols-3 gap-5">
            {/* 待办事项 */}
            <Card className="border-0 shadow-sm">
              <CardHeader className="pb-3">
                <CardTitle className="text-base font-semibold flex items-center gap-2">
                  <AlertTriangle className="h-4 w-4 text-red-500" />
                  待办事项
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className={`flex items-center justify-between p-3 rounded-xl border ${pendingIntegrityCount > 0 ? "bg-red-50/60 border-red-200" : "bg-slate-50 border-slate-100"}`}>
                  <div>
                    <p className="text-sm font-medium text-slate-800">待审查诚信检测</p>
                    <p className="text-xs text-slate-500 mt-0.5">
                      {pendingIntegrityCount > 0 ? `${pendingIntegrityCount} 条记录待处理` : "暂无待处理记录"}
                    </p>
                  </div>
                  <span className={`text-2xl font-bold ${pendingIntegrityCount > 0 ? "text-red-600" : "text-slate-300"}`}>{pendingIntegrityCount}</span>
                </div>
                {(stats.flaggedCases ?? 0) > 0 && (
                  <div className="flex items-center justify-between p-3 rounded-xl border bg-orange-50/60 border-orange-200">
                    <div>
                      <p className="text-sm font-medium text-slate-800">风险学生预警</p>
                      <p className="text-xs text-slate-500 mt-0.5">存在被标记的风险案例，请尽快关注</p>
                    </div>
                    <span className="text-2xl font-bold text-orange-600">{stats.flaggedCases}</span>
                  </div>
                )}
                <Link to="/assessment" className="flex items-center gap-1 text-xs font-medium text-amber-600 hover:text-amber-700 pt-1">
                  前往考核评估页处理 <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </CardContent>
            </Card>

            {/* 最近评估动态 */}
            <Card className="border-0 shadow-sm">
              <CardHeader className="pb-3">
                <CardTitle className="text-base font-semibold flex items-center gap-2">
                  <Activity className="h-4 w-4 text-amber-500" />
                  最近评估动态
                </CardTitle>
              </CardHeader>
              <CardContent>
                {recentAssessments.length > 0 ? (
                  <div className="divide-y divide-slate-100">
                    {recentAssessments.map((a) => (
                      <div key={a.id} className="flex items-center justify-between py-2">
                        <div className="min-w-0">
                          <p className="text-sm font-medium text-slate-800 truncate">学生 #{a.studentId}</p>
                          <p className="text-[11px] text-slate-400">
                            {a.createdAt ? new Date(a.createdAt).toLocaleDateString("zh-CN") : "-"}
                          </p>
                        </div>
                        <span className={`text-sm font-bold ${(a.overallScore || 0) >= 60 ? "text-emerald-600" : "text-amber-600"}`}>
                          {a.overallScore} 分
                        </span>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-sm text-slate-400 py-8 text-center">暂无评估记录</p>
                )}
                <Link to="/assessment" className="flex items-center gap-1 text-xs font-medium text-amber-600 hover:text-amber-700 pt-2">
                  查看全部评估记录 <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </CardContent>
            </Card>

            {/* 评估得分趋势迷你图 */}
            <Card className="border-0 shadow-sm">
              <CardHeader className="pb-0">
                <CardTitle className="text-base font-semibold flex items-center gap-2">
                  <TrendingUp className="h-4 w-4 text-amber-500" />
                  评估得分趋势
                </CardTitle>
              </CardHeader>
              <CardContent className="pt-4">
                {trendData.length > 1 ? (
                  <ResponsiveContainer width="100%" height={200}>
                    <AreaChart data={trendData} margin={{ top: 8, right: 8, bottom: 0, left: 8 }}>
                      <defs>
                        <linearGradient id="trendFill" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="0%" stopColor="#e8963a" stopOpacity={0.3} />
                          <stop offset="100%" stopColor="#e8963a" stopOpacity={0.02} />
                        </linearGradient>
                      </defs>
                      <Tooltip
                        contentStyle={{ borderRadius: "12px", border: "none", boxShadow: "0 4px 20px rgba(0,0,0,0.1)" }}
                        formatter={(v: number) => [`${v}分`, "综合评分"]}
                        labelFormatter={(l) => `第 ${l} 次评估`}
                      />
                      <Area type="monotone" dataKey="score" stroke="#e8963a" strokeWidth={2} fill="url(#trendFill)" dot={false} />
                    </AreaChart>
                  </ResponsiveContainer>
                ) : (
                  <p className="text-sm text-slate-400 py-16 text-center">评估数据不足，暂无趋势</p>
                )}
                <Link to="/assessment" className="flex items-center gap-1 text-xs font-medium text-amber-600 hover:text-amber-700 pt-2">
                  查看详情 <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </CardContent>
            </Card>
          </div>
        </>
      )}

      {/* Student Dashboard：实时状态与入口，六维明细见考核评估页 */}
      {!isTeacher && (
        <>
          {/* Quick stats */}
          <div className="grid grid-cols-4 gap-5 stagger-children">
            {[
              { label: "发现漏洞", value: myAssessment?.vulnCount || 0, icon: Shield, color: "from-blue-500 to-blue-600", light: "bg-blue-50 text-blue-600", desc: "累计提交" },
              { label: "利用完整度", value: `${Math.round(myAssessment?.avgExploitCompleteness || 0)}%`, icon: CheckCircle, color: "from-emerald-500 to-emerald-600", light: "bg-emerald-50 text-emerald-600", desc: "代码质量" },
              { label: "提示词质量", value: `${Math.round(myAssessment?.avgPromptQuality || 0)}%`, icon: Brain, color: "from-purple-500 to-purple-600", light: "bg-purple-50 text-purple-600", desc: "AI交互" },
              { label: "学习评分", value: myAssessment?.overallScore || 0, icon: Target, color: "from-amber-500 to-amber-600", light: "bg-amber-50 text-amber-600", desc: ({ beginner: "初级", intermediate: "中级", advanced: "高级", expert: "专家级" } as Record<string, string>)[myAssessment?.level || ""] || "初级" },
            ].map((item) => (
              <Card key={item.label} className="card-hover border-0 shadow-sm overflow-hidden relative">
                <div className={`absolute top-0 right-0 w-24 h-24 rounded-full -translate-y-8 translate-x-8 bg-gradient-to-br ${item.color} opacity-[0.07]`} />
                <CardContent className="p-5 relative">
                  <div className="flex items-start justify-between">
                    <div>
                      <p className="text-xs font-medium text-slate-500 uppercase tracking-wider">{item.label}</p>
                      <p className="text-3xl font-bold text-slate-900 mt-1">{item.value}</p>
                      <p className="text-[11px] text-slate-400 mt-0.5">{item.desc}</p>
                    </div>
                    <div className={`w-11 h-11 rounded-xl ${item.light} flex items-center justify-center`}>
                      <item.icon className="h-5 w-5" />
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>

          {/* 学习等级 + 能力画像摘要 */}
          <div className="grid grid-cols-2 gap-5">
            {/* 学习等级 */}
            <Card className="border-0 shadow-sm">
              <CardHeader className="pb-3">
                <CardTitle className="text-base font-semibold flex items-center gap-2">
                  <Award className="h-4 w-4 text-amber-500" />
                  学习等级
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-xl font-bold text-slate-900">
                      Lv.{studentProgress?.level.level ?? 1} {studentProgress?.level.title ?? ""}
                    </p>
                    <p className="text-xs text-slate-500 mt-0.5">
                      当前 XP {studentProgress?.xp ?? 0}
                      {studentProgress?.level.nextXp != null && ` / 下一级 ${studentProgress.level.nextXp}`}
                    </p>
                  </div>
                  <div className="w-12 h-12 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center">
                    <Flame className="h-6 w-6" />
                  </div>
                </div>
                <div className="h-2.5 bg-slate-100 rounded-full overflow-hidden">
                  <div
                    className="h-full rounded-full transition-all duration-700"
                    style={{ width: `${studentProgress?.level.progressToNext ?? 0}%`, background: "linear-gradient(90deg, #f59e0b88, #f59e0b)" }}
                  />
                </div>
                <div className="grid grid-cols-3 gap-3 pt-1">
                  {[
                    { label: "已掌握", value: studentProgress?.completedCount ?? 0, cls: "text-emerald-600" },
                    { label: "学习中", value: studentProgress?.inProgressCount ?? 0, cls: "text-amber-600" },
                    { label: "未解锁", value: studentProgress?.lockedCount ?? 0, cls: "text-slate-400" },
                  ].map((s) => (
                    <div key={s.label} className="text-center p-2 rounded-lg bg-slate-50">
                      <p className={`text-lg font-bold ${s.cls}`}>{s.value}</p>
                      <p className="text-[11px] text-slate-500">{s.label}</p>
                    </div>
                  ))}
                </div>
                <Link to="/knowledge" className="flex items-center gap-1 text-xs font-medium text-amber-600 hover:text-amber-700">
                  继续学习知识原子 <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </CardContent>
            </Card>

            {/* 能力画像摘要 */}
            <Card className="border-0 shadow-sm">
              <CardHeader className="pb-3">
                <CardTitle className="text-base font-semibold flex items-center gap-2">
                  <Target className="h-4 w-4 text-amber-500" />
                  能力画像摘要
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-center gap-3 p-3 rounded-xl bg-emerald-50 border border-emerald-100">
                  <div className="w-9 h-9 rounded-lg bg-emerald-100 text-emerald-600 flex items-center justify-center flex-shrink-0">
                    <ArrowUpRight className="h-5 w-5" />
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-slate-800">最强维度：{strongest.name}</p>
                    <p className="text-xs text-slate-500">{strongest.value} 分，保持优势</p>
                  </div>
                </div>
                <div className="flex items-center gap-3 p-3 rounded-xl bg-amber-50 border border-amber-100">
                  <div className="w-9 h-9 rounded-lg bg-amber-100 text-amber-600 flex items-center justify-center flex-shrink-0">
                    <ArrowDownRight className="h-5 w-5" />
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-slate-800">待提升：{weakest.name}</p>
                    <p className="text-xs text-slate-500">{weakest.value} 分，建议重点练习</p>
                  </div>
                </div>
                <Link to="/assessment" className="flex items-center gap-1 text-xs font-medium text-amber-600 hover:text-amber-700">
                  查看六维能力明细 <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </CardContent>
            </Card>
          </div>

          {/* Quick actions */}
          <div className="grid grid-cols-4 gap-5">
            {[
              { icon: Shield, title: "开始漏洞挖掘", desc: "提交你的漏洞发现", path: "/learning", gradient: "from-blue-500/5 to-blue-600/10", iconBg: "bg-blue-100 text-blue-600", hoverBorder: "hover:border-blue-300" },
              { icon: Brain, title: "对话数字学员", desc: "AI伴学答疑", path: "/digital", gradient: "from-purple-500/5 to-purple-600/10", iconBg: "bg-purple-100 text-purple-600", hoverBorder: "hover:border-purple-300" },
              { icon: BookOpen, title: "学习知识原子", desc: "下载自学包", path: "/knowledge", gradient: "from-emerald-500/5 to-emerald-600/10", iconBg: "bg-emerald-100 text-emerald-600", hoverBorder: "hover:border-emerald-300" },
              { icon: Network, title: "知识图谱", desc: "查看知识结构", path: "/knowledge", gradient: "from-cyan-500/5 to-cyan-600/10", iconBg: "bg-cyan-100 text-cyan-600", hoverBorder: "hover:border-cyan-300" },
            ].map((item) => (
              <Link key={item.title} to={item.path}>
                <Card className={`card-hover border-0 shadow-sm cursor-pointer bg-gradient-to-br ${item.gradient} ${item.hoverBorder} transition-all`}>
                  <CardContent className="p-5 flex items-center gap-4">
                    <div className={`w-12 h-12 rounded-xl ${item.iconBg} flex items-center justify-center flex-shrink-0`}>
                      <item.icon className="h-6 w-6" />
                    </div>
                    <div className="flex-1">
                      <p className="font-semibold text-slate-800">{item.title}</p>
                      <p className="text-xs text-slate-500">{item.desc}</p>
                    </div>
                    <ArrowRight className="h-4 w-4 text-slate-400" />
                  </CardContent>
                </Card>
              </Link>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
