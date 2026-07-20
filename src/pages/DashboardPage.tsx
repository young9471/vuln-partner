import { useAuth } from "@/hooks/useAuth";
import { trpc } from "@/providers/trpc";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Link } from "react-router";
import {
  Shield, BookOpen, Brain, ClipboardCheck, Target,
  TrendingUp, AlertTriangle, CheckCircle, Users,
  Zap, Award, BarChart3, ArrowRight
} from "lucide-react";
import {
  RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis, Radar,
  ResponsiveContainer, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Cell
} from "recharts";

export default function DashboardPage() {
  const { user } = useAuth();
  const isTeacher = user?.role === "teacher" || user?.role === "admin";

  const { data: stats } = trpc.assessment.dashboardStats.useQuery(undefined, { enabled: isTeacher });
  const { data: myAssessment } = trpc.learning.myAssessment.useQuery(undefined, { enabled: !isTeacher });
  const { data: myRecord } = trpc.assessment.myAssessment.useQuery(undefined, { enabled: !isTeacher });

  const overallScore = myRecord?.overallScore || 0;
  const radarDataStudent = myRecord ? [
    { dim: "提问", score: myRecord.questioningAbility || 0 },
    { dim: "纠错", score: myRecord.errorCorrection || 0 },
    { dim: "操作", score: myRecord.operationAbility || 0 },
    { dim: "设计", score: myRecord.designAbility || 0 },
    { dim: "知识", score: 100 - (myRecord.knowledgeDecay || 0) },
    { dim: "诚信", score: myRecord.academicIntegrity || 100 },
  ] : [
    { dim: "提问", score: 0 },
    { dim: "纠错", score: 0 },
    { dim: "操作", score: 0 },
    { dim: "设计", score: 0 },
    { dim: "知识", score: 0 },
    { dim: "诚信", score: 0 },
  ];
  const levelInfo = overallScore >= 80 ? { label: "专家级", color: "text-purple-600", bg: "bg-purple-50 border-purple-200" } :
    overallScore >= 60 ? { label: "高级", color: "text-emerald-600", bg: "bg-emerald-50 border-emerald-200" } :
    overallScore >= 40 ? { label: "中级", color: "text-amber-600", bg: "bg-amber-50 border-amber-200" } :
    { label: "初级", color: "text-slate-600", bg: "bg-slate-50 border-slate-200" };

  // 学生端六维柱状图：与雷达图同源，取真实评估记录
  const barDataStudent = [
    { name: "提问能力", score: myRecord?.questioningAbility || 0, fill: "#3b82f6" },
    { name: "纠错能力", score: myRecord?.errorCorrection || 0, fill: "#22c55e" },
    { name: "操作能力", score: myRecord?.operationAbility || 0, fill: "#a855f7" },
    { name: "设计能力", score: myRecord?.designAbility || 0, fill: "#f97316" },
    { name: "知识保持", score: 100 - (myRecord?.knowledgeDecay || 0), fill: "#06b6d4" },
    { name: "学术诚信", score: myRecord?.academicIntegrity || 0, fill: "#ef4444" },
  ];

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
            {isTeacher ? "管理学生学情、查看评估数据、配置数字学员" : "持续学习，提升你的漏洞挖掘能力"}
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

      {/* Teacher Dashboard */}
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

          {/* Charts */}
          <div className="grid grid-cols-2 gap-5">
            <Card className="border-0 shadow-sm">
              <CardHeader className="pb-0">
                <CardTitle className="text-base font-semibold flex items-center gap-2">
                  <BarChart3 className="h-4 w-4 text-amber-500" />
                  六维评估平均得分
                </CardTitle>
              </CardHeader>
              <CardContent className="pt-4">
                <ResponsiveContainer width="100%" height={280}>
                  <BarChart data={[
                    { name: "提问", score: stats.avgDimensions?.questioning || 0, fill: "#3b82f6" },
                    { name: "纠错", score: stats.avgDimensions?.errorCorrection || 0, fill: "#22c55e" },
                    { name: "操作", score: stats.avgDimensions?.operation || 0, fill: "#a855f7" },
                    { name: "设计", score: stats.avgDimensions?.design || 0, fill: "#f97316" },
                    { name: "知识", score: stats.avgDimensions?.knowledge || 0, fill: "#06b6d4" },
                    { name: "诚信", score: stats.avgDimensions?.integrity || 0, fill: "#ef4444" },
                  ]}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                    <XAxis dataKey="name" tick={{ fontSize: 12, fill: '#94a3b8' }} axisLine={false} tickLine={false} />
                    <YAxis tick={{ fontSize: 12, fill: '#94a3b8' }} axisLine={false} tickLine={false} domain={[0, 100]} />
                    <Tooltip
                      contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 4px 20px rgba(0,0,0,0.1)' }}
                      formatter={(v: number) => [`${v}分`, '得分']}
                    />
                    <Bar dataKey="score" radius={[6, 6, 0, 0]} maxBarSize={40}>
                      {(stats.avgDimensions ? [
                        { name: "提问", fill: "#3b82f6" },
                        { name: "纠错", fill: "#22c55e" },
                        { name: "操作", fill: "#a855f7" },
                        { name: "设计", fill: "#f97316" },
                        { name: "知识", fill: "#06b6d4" },
                        { name: "诚信", fill: "#ef4444" },
                      ] : []).map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.fill} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>

            <Card className="border-0 shadow-sm">
              <CardHeader className="pb-0">
                <CardTitle className="text-base font-semibold flex items-center gap-2">
                  <Target className="h-4 w-4 text-amber-500" />
                  能力雷达图
                </CardTitle>
              </CardHeader>
              <CardContent className="pt-4 flex justify-center">
                <ResponsiveContainer width="100%" height={280}>
                  <RadarChart data={[
                    { dim: "提问", score: stats.avgDimensions?.questioning || 0 },
                    { dim: "纠错", score: stats.avgDimensions?.errorCorrection || 0 },
                    { dim: "操作", score: stats.avgDimensions?.operation || 0 },
                    { dim: "设计", score: stats.avgDimensions?.design || 0 },
                    { dim: "知识", score: stats.avgDimensions?.knowledge || 0 },
                    { dim: "诚信", score: stats.avgDimensions?.integrity || 0 },
                  ]}>
                    <PolarGrid stroke="#e2e8f0" />
                    <PolarAngleAxis dataKey="dim" tick={{ fontSize: 12, fill: '#64748b' }} />
                    <PolarRadiusAxis angle={30} domain={[0, 100]} tick={false} axisLine={false} />
                    <Radar name="能力" dataKey="score" stroke="#e8963a" fill="#e8963a" fillOpacity={0.15} strokeWidth={2} />
                  </RadarChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>
          </div>
        </>
      )}

      {/* Student Dashboard */}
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

          {/* Charts + Dimensions */}
          <div className="grid grid-cols-5 gap-5">
            <Card className="col-span-3 border-0 shadow-sm">
              <CardHeader className="pb-2">
                <CardTitle className="text-base font-semibold flex items-center gap-2">
                  <BarChart3 className="h-4 w-4 text-amber-500" />
                  六维能力分析
                </CardTitle>
              </CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={260}>
                  <BarChart data={barDataStudent}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                    <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#94a3b8' }} axisLine={false} tickLine={false} />
                    <YAxis tick={{ fontSize: 11, fill: '#94a3b8' }} axisLine={false} tickLine={false} domain={[0, 100]} />
                    <Tooltip contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 4px 20px rgba(0,0,0,0.1)' }} />
                    <Bar dataKey="score" radius={[6, 6, 0, 0]} maxBarSize={36}>
                      {barDataStudent.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.fill} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>

            <Card className="col-span-2 border-0 shadow-sm">
              <CardHeader className="pb-2">
                <CardTitle className="text-base font-semibold">能力雷达</CardTitle>
              </CardHeader>
              <CardContent className="flex justify-center">
                <ResponsiveContainer width="100%" height={240}>
                  <RadarChart data={radarDataStudent}>
                    <PolarGrid stroke="#e2e8f0" />
                    <PolarAngleAxis dataKey="dim" tick={{ fontSize: 11, fill: '#64748b' }} />
                    <PolarRadiusAxis angle={30} domain={[0, 100]} tick={false} axisLine={false} />
                    <Radar name="能力" dataKey="score" stroke="#1a3c5a" fill="#1a3c5a" fillOpacity={0.1} strokeWidth={2} />
                  </RadarChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>
          </div>

          {/* Quick actions */}
          <div className="grid grid-cols-3 gap-5">
            {[
              { icon: Shield, title: "开始漏洞挖掘", desc: "提交你的漏洞发现", path: "/learning", gradient: "from-blue-500/5 to-blue-600/10", iconBg: "bg-blue-100 text-blue-600", hoverBorder: "hover:border-blue-300" },
              { icon: Brain, title: "对话数字学员", desc: "AI伴学答疑", path: "/digital", gradient: "from-purple-500/5 to-purple-600/10", iconBg: "bg-purple-100 text-purple-600", hoverBorder: "hover:border-purple-300" },
              { icon: BookOpen, title: "学习知识原子", desc: "下载自学包", path: "/knowledge", gradient: "from-emerald-500/5 to-emerald-600/10", iconBg: "bg-emerald-100 text-emerald-600", hoverBorder: "hover:border-emerald-300" },
            ].map((item) => (
              <Link key={item.path} to={item.path}>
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
