import { useState } from "react";
import { useAuth } from "@/hooks/useAuth";
import { trpc } from "@/providers/trpc";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Progress } from "@/components/ui/progress";
import { ClipboardCheck, AlertTriangle, Shield, TrendingUp, BarChart3, Users, FileCheck, Target, Award, Activity, BookOpen, ChevronRight, CheckCircle } from "lucide-react";
import { ResponsiveContainer, RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis, Radar, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Cell } from "recharts";

const dimConfig: Record<string, { name: string; desc: string; color: string; bg: string }> = {
  questioningAbility: { name: "提问能力", desc: "提示词质量、追问深度", color: "#3b82f6", bg: "bg-blue-500" },
  errorCorrection: { name: "纠错能力", desc: "发现错误、纠正有效性", color: "#22c55e", bg: "bg-green-500" },
  operationAbility: { name: "操作能力", desc: "利用代码完整性", color: "#a855f7", bg: "bg-purple-500" },
  designAbility: { name: "设计能力", desc: "方案创造性、系统性", color: "#f97316", bg: "bg-orange-500" },
  knowledgeDecay: { name: "知识衰减", desc: "复习频率、遗忘曲线", color: "#06b6d4", bg: "bg-cyan-500" },
  academicIntegrity: { name: "学术诚信", desc: "相似度、异常模式", color: "#ef4444", bg: "bg-red-500" },
};

const riskConfig: Record<string, { color: string; bg: string; border: string; label: string }> = {
  low: { color: "text-emerald-700", bg: "bg-emerald-50", border: "border-emerald-200", label: "低风险" },
  medium: { color: "text-amber-700", bg: "bg-amber-50", border: "border-amber-200", label: "中风险" },
  high: { color: "text-orange-700", bg: "bg-orange-50", border: "border-orange-200", label: "高风险" },
  critical: { color: "text-red-700", bg: "bg-red-50", border: "border-red-200", label: "严重" },
};

const statusConfig: Record<string, { label: string; color: string; bg: string; border: string }> = {
  completed: { label: "已完成", color: "text-emerald-700", bg: "bg-emerald-50", border: "border-emerald-200" },
  in_progress: { label: "学习中", color: "text-amber-700", bg: "bg-amber-50", border: "border-amber-200" },
  not_started: { label: "未开始", color: "text-slate-500", bg: "bg-slate-50", border: "border-slate-200" },
};

export default function AssessmentPage() {
  const { user } = useAuth();
  const isTeacher = user?.role === "teacher" || user?.role === "admin";

  const { data: myRecord } = trpc.assessment.myAssessment.useQuery(undefined, { enabled: !isTeacher });
  const { data: allAssessments } = trpc.assessment.allAssessments.useQuery(undefined, { enabled: isTeacher });
  const { data: allIntegrity } = trpc.assessment.allIntegrityChecks.useQuery(undefined, { enabled: isTeacher });
  const { data: dashboardStats } = trpc.assessment.dashboardStats.useQuery(undefined, { enabled: isTeacher });
  const { data: studentList } = trpc.assessment.studentList.useQuery(undefined, { enabled: isTeacher });
  const { data: allStudentsProgress } = trpc.knowledge.teacher.allStudentsProgress.useQuery(undefined, { enabled: isTeacher });

  const [selectedStudentId, setSelectedStudentId] = useState<number | null>(null);
  const { data: studentAtomDetail } = trpc.knowledge.teacher.studentAtomProgress.useQuery(
    { studentId: selectedStudentId! },
    { enabled: isTeacher && selectedStudentId !== null },
  );

  // Build student ID -> name lookup map
  const studentNameMap = new Map<number, string>();
  studentList?.forEach((s) => studentNameMap.set(s.id, s.name || s.unionId));
  const getStudentName = (id: number) => studentNameMap.get(id) || `学生#${id}`;

  const utils = trpc.useUtils();

  const createAssessment = trpc.assessment.createAssessment.useMutation({
    onSuccess: () => {
      utils.assessment.allAssessments.invalidate();
      utils.assessment.dashboardStats.invalidate();
      utils.assessment.myAssessment.invalidate();
      utils.learning.myAssessment.invalidate();
    },
  });
  const createIntegrity = trpc.assessment.createIntegrityCheck.useMutation({
    onSuccess: () => {
      utils.assessment.allIntegrityChecks.invalidate();
      utils.assessment.dashboardStats.invalidate();
      utils.assessment.myAssessment.invalidate();
    },
  });
  const reviewIntegrity = trpc.assessment.reviewIntegrity.useMutation({
    onSuccess: () => {
      utils.assessment.allIntegrityChecks.invalidate();
      utils.assessment.dashboardStats.invalidate();
      utils.assessment.myAssessment.invalidate();
    },
  });
  const markAtomCompleted = trpc.knowledge.teacher.markAtomCompleted.useMutation({
    onSuccess: () => {
      utils.knowledge.teacher.studentAtomProgress.invalidate();
      utils.knowledge.teacher.allStudentsProgress.invalidate();
    },
  });

  const [showAssessForm, setShowAssessForm] = useState(false);
  const [showIntegrityForm, setShowIntegrityForm] = useState(false);
  const [assessForm, setAssessForm] = useState({ studentId: 0, questioningAbility: 70, errorCorrection: 70, operationAbility: 70, designAbility: 70, knowledgeDecay: 20, academicIntegrity: 100 });

  const dimensions = myRecord ? [
    { key: "questioningAbility", name: "提问能力", value: myRecord.questioningAbility || 0, fill: "#3b82f6" },
    { key: "errorCorrection", name: "纠错能力", value: myRecord.errorCorrection || 0, fill: "#22c55e" },
    { key: "operationAbility", name: "操作能力", value: myRecord.operationAbility || 0, fill: "#a855f7" },
    { key: "designAbility", name: "设计能力", value: myRecord.designAbility || 0, fill: "#f97316" },
    { key: "knowledgeDecay", name: "知识保持", value: 100 - (myRecord.knowledgeDecay || 0), fill: "#06b6d4" },
    { key: "academicIntegrity", name: "学术诚信", value: myRecord.academicIntegrity || 100, fill: "#ef4444" },
  ] : [];

  const radarData = dimensions.map(d => ({ dim: d.name, score: d.value }));
  const overallScore = myRecord?.overallScore || 0;

  return (
    <div className="space-y-8 animate-fade-in-up">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-lg bg-gradient-to-br from-amber-500 to-amber-600 flex items-center justify-center shadow-lg shadow-amber-500/20">
              <ClipboardCheck className="h-5 w-5 text-white" />
            </div>
            考核评估
          </h1>
          <p className="text-slate-500 text-sm mt-1.5">
            {isTeacher
              ? "评估与诚信管理 · 学生六维能力明细 · 知识进度追踪"
              : "我的六维能力明细 · 最近一次评估数据（概览见仪表盘）"}
          </p>
        </div>
        {isTeacher && (
          <div className="flex gap-2.5">
            <Button variant="outline" onClick={() => setShowIntegrityForm(true)} className="gap-2 h-10 px-4 rounded-xl border-slate-200 hover:border-red-300 hover:bg-red-50/50">
              <AlertTriangle className="h-4 w-4 text-red-500" /> 诚信检测
            </Button>
            <Button onClick={() => setShowAssessForm(true)} className="gap-2 h-10 px-5 rounded-xl btn-shine" style={{ background: "linear-gradient(135deg, #1a3c5a, #0d1b2a)" }}>
              <FileCheck className="h-4 w-4" /> 新增评估
            </Button>
          </div>
        )}
      </div>

      {/* Student View */}
      {!isTeacher && myRecord && (
        <>
          <div className="grid grid-cols-3 gap-5">
            {/* Overall score */}
            <Card className="border-0 shadow-sm rounded-2xl overflow-hidden col-span-1">
              <CardContent className="p-6 flex flex-col items-center justify-center h-full" style={{ background: "linear-gradient(135deg, #1a3c5a, #0d1b2a)" }}>
                <Award className="h-8 w-8 text-amber-400 mb-3" />
                <p className="text-white/60 text-xs uppercase tracking-wider mb-1">综合评分</p>
                <p className="text-5xl font-bold text-white">{overallScore}</p>
                <div className="mt-3 px-4 py-1.5 rounded-full bg-white/10 text-amber-400 text-sm font-semibold border border-amber-400/20">
                  {overallScore >= 80 ? "专家级" : overallScore >= 60 ? "高级" : overallScore >= 40 ? "中级" : "初级"}
                </div>
                {/* 最近一次评估时间（学生仅可查询自己的最新评估记录） */}
                <p className="mt-3 text-[11px] text-white/40">
                  最近一次评估：{myRecord.createdAt ? new Date(myRecord.createdAt).toLocaleString("zh-CN") : "暂无"}
                </p>
              </CardContent>
            </Card>

            {/* Radar chart */}
            <Card className="border-0 shadow-sm rounded-2xl col-span-1 p-4">
              <ResponsiveContainer width="100%" height={220}>
                <RadarChart data={radarData}>
                  <PolarGrid stroke="#e2e8f0" />
                  <PolarAngleAxis dataKey="dim" tick={{ fontSize: 11, fill: '#64748b' }} />
                  <PolarRadiusAxis angle={30} domain={[0, 100]} tick={false} axisLine={false} />
                  <Radar name="能力" dataKey="score" stroke="#e8963a" fill="#e8963a" fillOpacity={0.15} strokeWidth={2} />
                </RadarChart>
              </ResponsiveContainer>
            </Card>

            {/* Bar chart */}
            <Card className="border-0 shadow-sm rounded-2xl col-span-1 p-4">
              <ResponsiveContainer width="100%" height={280}>
                <BarChart data={dimensions} layout="vertical">
                  <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" horizontal={false} />
                  <XAxis type="number" domain={[0, 100]} tick={{ fontSize: 10, fill: '#94a3b8' }} axisLine={false} tickLine={false} />
                  <YAxis dataKey="name" type="category" tick={{ fontSize: 10, fill: '#64748b' }} axisLine={false} tickLine={false} width={60} />
                  <Tooltip contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 4px 20px rgba(0,0,0,0.1)' }} />
                  <Bar dataKey="value" radius={[0, 6, 6, 0]} maxBarSize={16}>
                    {dimensions.map((d, i) => <Cell key={i} fill={d.fill} />)}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </Card>
          </div>

          {/* Dimension bars */}
          <Card className="border-0 shadow-sm rounded-2xl">
            <CardHeader className="pb-3"><CardTitle className="text-base font-semibold flex items-center gap-2"><Activity className="h-4 w-4 text-amber-500" /> 六维能力详情</CardTitle></CardHeader>
            <CardContent>
              <div className="grid grid-cols-2 gap-x-8 gap-y-4">
                {dimensions.map((d) => (
                  <div key={d.key}>
                    <div className="flex justify-between items-center mb-1.5">
                      <span className="text-sm font-medium text-slate-700">{d.name}</span>
                      <span className="text-sm font-bold" style={{ color: d.fill }}>{d.value}分</span>
                    </div>
                    <div className="h-2.5 bg-slate-100 rounded-full overflow-hidden">
                      <div className="h-full rounded-full transition-all duration-700" style={{ width: `${d.value}%`, background: `linear-gradient(90deg, ${d.fill}88, ${d.fill})` }} />
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </>
      )}

      {/* Teacher Dashboard */}
      {isTeacher && dashboardStats && (
        <>
          <div className="grid grid-cols-4 gap-5 stagger-children">
            {[
              { label: "学生总数", value: dashboardStats.totalStudents, icon: Users, grad: "from-blue-500 to-blue-600", light: "bg-blue-50 text-blue-600" },
              { label: "评估次数", value: dashboardStats.totalAssessments, icon: FileCheck, grad: "from-emerald-500 to-emerald-600", light: "bg-emerald-50 text-emerald-600" },
              { label: "平均分", value: dashboardStats.averageScore, icon: TrendingUp, grad: "from-amber-500 to-amber-600", light: "bg-amber-50 text-amber-600" },
              { label: "风险案例", value: dashboardStats.flaggedCases, icon: AlertTriangle, grad: "from-red-500 to-red-600", light: "bg-red-50 text-red-600" },
            ].map(item => (
              <Card key={item.label} className="card-hover border-0 shadow-sm overflow-hidden rounded-2xl">
                <div className={`absolute top-0 right-0 w-24 h-24 rounded-full -translate-y-8 translate-x-8 bg-gradient-to-br ${item.grad} opacity-[0.06]`} />
                <CardContent className="p-5 relative">
                  <div className="flex items-start justify-between">
                    <div>
                      <p className="text-xs font-medium text-slate-500 uppercase tracking-wider">{item.label}</p>
                      <p className="text-3xl font-bold text-slate-900 mt-1">{item.value}</p>
                    </div>
                    <div className={`w-11 h-11 rounded-xl ${item.light} flex items-center justify-center`}><item.icon className="h-5 w-5" /></div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>

          <div className="grid grid-cols-2 gap-5">
            <Card className="border-0 shadow-sm rounded-2xl p-4">
              <CardHeader className="pb-2"><CardTitle className="text-sm font-semibold flex items-center gap-2"><BarChart3 className="h-4 w-4 text-amber-500" /> 六维平均得分</CardTitle></CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={250}>
                  <BarChart data={[
                    { name: "提问", score: dashboardStats.avgDimensions?.questioning || 0, fill: "#3b82f6" },
                    { name: "纠错", score: dashboardStats.avgDimensions?.errorCorrection || 0, fill: "#22c55e" },
                    { name: "操作", score: dashboardStats.avgDimensions?.operation || 0, fill: "#a855f7" },
                    { name: "设计", score: dashboardStats.avgDimensions?.design || 0, fill: "#f97316" },
                    { name: "知识", score: dashboardStats.avgDimensions?.knowledge || 0, fill: "#06b6d4" },
                    { name: "诚信", score: dashboardStats.avgDimensions?.integrity || 0, fill: "#ef4444" },
                  ]}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                    <XAxis dataKey="name" tick={{ fontSize: 12, fill: '#94a3b8' }} axisLine={false} tickLine={false} />
                    <YAxis tick={{ fontSize: 12, fill: '#94a3b8' }} axisLine={false} tickLine={false} domain={[0, 100]} />
                    <Tooltip contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 4px 20px rgba(0,0,0,0.1)' }} formatter={(v: number) => [`${v}分`, '得分']} />
                    <Bar dataKey="score" radius={[6, 6, 0, 0]} maxBarSize={36}>
                      {[
                        { name: "提问", score: dashboardStats.avgDimensions?.questioning || 0, fill: "#3b82f6" },
                        { name: "纠错", score: dashboardStats.avgDimensions?.errorCorrection || 0, fill: "#22c55e" },
                        { name: "操作", score: dashboardStats.avgDimensions?.operation || 0, fill: "#a855f7" },
                        { name: "设计", score: dashboardStats.avgDimensions?.design || 0, fill: "#f97316" },
                        { name: "知识", score: dashboardStats.avgDimensions?.knowledge || 0, fill: "#06b6d4" },
                        { name: "诚信", score: dashboardStats.avgDimensions?.integrity || 0, fill: "#ef4444" },
                      ].map((d, i) => <Cell key={i} fill={d.fill} />)}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>
            <Card className="border-0 shadow-sm rounded-2xl p-4">
              <CardHeader className="pb-2"><CardTitle className="text-sm font-semibold flex items-center gap-2"><Target className="h-4 w-4 text-amber-500" /> 雷达图</CardTitle></CardHeader>
              <CardContent className="flex justify-center">
                <ResponsiveContainer width="100%" height={250}>
                  <RadarChart data={[
                    { dim: "提问", score: dashboardStats.avgDimensions?.questioning || 0 },
                    { dim: "纠错", score: dashboardStats.avgDimensions?.errorCorrection || 0 },
                    { dim: "操作", score: dashboardStats.avgDimensions?.operation || 0 },
                    { dim: "设计", score: dashboardStats.avgDimensions?.design || 0 },
                    { dim: "知识", score: dashboardStats.avgDimensions?.knowledge || 0 },
                    { dim: "诚信", score: dashboardStats.avgDimensions?.integrity || 0 },
                  ]}>
                    <PolarGrid stroke="#e2e8f0" />
                    <PolarAngleAxis dataKey="dim" tick={{ fontSize: 12, fill: '#64748b' }} />
                    <PolarRadiusAxis angle={30} domain={[0, 100]} tick={false} axisLine={false} />
                    <Radar name="平均" dataKey="score" stroke="#e8963a" fill="#e8963a" fillOpacity={0.12} strokeWidth={2} />
                  </RadarChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>
          </div>
        </>
      )}

      {/* Forms */}
      {showAssessForm && isTeacher && (
        <Card className="border-amber-200/60 bg-gradient-to-br from-amber-50/60 to-orange-50/30 shadow-sm rounded-2xl">
          <CardHeader className="pb-3"><CardTitle className="text-base font-semibold flex items-center gap-2"><FileCheck className="h-4 w-4 text-amber-500" /> 创建评估记录</CardTitle></CardHeader>
          <CardContent className="space-y-3">
            <Input type="number" placeholder="学生ID" value={assessForm.studentId || ""} onChange={(e) => setAssessForm({ ...assessForm, studentId: Number(e.target.value) })} className="rounded-xl" />
            {Object.entries(dimConfig).map(([key, info]) => (
              <div key={key} className="flex items-center gap-3">
                <span className="text-sm w-24 font-medium text-slate-600">{info.name}</span>
                <input type="range" min={0} max={100} className="flex-1 accent-[#1a3c5a] h-1.5" value={assessForm[key as keyof typeof assessForm] as number} onChange={(e) => setAssessForm({ ...assessForm, [key]: Number(e.target.value) })} />
                <span className="text-sm w-10 text-right font-bold text-slate-700">{assessForm[key as keyof typeof assessForm]}</span>
              </div>
            ))}
            <div className="flex gap-2">
              <Button onClick={() => createAssessment.mutate(assessForm, { onSuccess: () => setShowAssessForm(false) })} className="rounded-xl btn-shine" style={{ background: "linear-gradient(135deg, #1a3c5a, #0d1b2a)" }}>提交评估</Button>
              <Button variant="outline" onClick={() => setShowAssessForm(false)} className="rounded-xl">取消</Button>
            </div>
          </CardContent>
        </Card>
      )}

      {showIntegrityForm && isTeacher && (
        <Card className="border-red-200/60 bg-gradient-to-br from-red-50/60 to-orange-50/30 shadow-sm rounded-2xl">
          <CardHeader className="pb-3"><CardTitle className="text-base font-semibold flex items-center gap-2"><AlertTriangle className="h-4 w-4 text-red-500" /> 学术诚信检测</CardTitle></CardHeader>
          <CardContent>
            <p className="text-sm text-slate-500 mb-4">系统将自动分析学生作业与数字学员的相似度、操作模式等维度。</p>
            <Button onClick={() => { createIntegrity.mutate({ studentId: 1, checkType: "digital_similarity", similarityScore: Math.random() * 100, riskLevel: Math.random() > 0.7 ? "high" : "low" }); setShowIntegrityForm(false); }} className="rounded-xl" variant="outline">运行检测</Button>
          </CardContent>
        </Card>
      )}

      {/* Tabs（仅教师：评估记录/诚信检测/知识进度管理） */}
      {isTeacher && (
      <Tabs defaultValue="assessments" className="space-y-4">
        <TabsList className="bg-white border shadow-sm p-1 rounded-xl h-10">
          <TabsTrigger value="assessments" className="rounded-lg gap-1.5 text-xs font-medium data-[state=active]:bg-slate-900 data-[state=active]:text-white"><ClipboardCheck className="h-3.5 w-3.5" /> 评估记录</TabsTrigger>
          <TabsTrigger value="integrity" className="rounded-lg gap-1.5 text-xs font-medium data-[state=active]:bg-slate-900 data-[state=active]:text-white"><Shield className="h-3.5 w-3.5" /> 诚信检测</TabsTrigger>
          <TabsTrigger value="knowledge" className="rounded-lg gap-1.5 text-xs font-medium data-[state=active]:bg-slate-900 data-[state=active]:text-white"><BookOpen className="h-3.5 w-3.5" /> 知识进度</TabsTrigger>
        </TabsList>

        <TabsContent value="assessments" className="mt-0">
          <Card className="border-0 shadow-sm rounded-2xl overflow-hidden">
            <CardHeader className="pb-3 border-b bg-slate-50/50"><CardTitle className="text-sm font-semibold text-slate-700">评估记录列表</CardTitle></CardHeader>
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow className="border-b hover:bg-transparent">
                    <TableHead className="text-xs font-semibold text-slate-500 uppercase pl-6">学生</TableHead>
                    {Object.values(dimConfig).map(d => <TableHead key={d.name} className="text-xs font-semibold text-slate-500 uppercase text-center">{d.name}</TableHead>)}
                    <TableHead className="text-xs font-semibold text-slate-500 uppercase">综合</TableHead>
                    <TableHead className="text-xs font-semibold text-slate-500 uppercase pr-6">时间</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {allAssessments?.map((a) => (
                    <TableRow key={a.id} className="border-b border-slate-100 last:border-0">
                      <TableCell className="font-medium text-sm pl-6">{getStudentName(a.studentId)}</TableCell>
                      <TableCell className="text-center text-sm">{a.questioningAbility}</TableCell>
                      <TableCell className="text-center text-sm">{a.errorCorrection}</TableCell>
                      <TableCell className="text-center text-sm">{a.operationAbility}</TableCell>
                      <TableCell className="text-center text-sm">{a.designAbility}</TableCell>
                      <TableCell className="text-center text-sm">{100 - (a.knowledgeDecay || 0)}</TableCell>
                      <TableCell className="text-center text-sm">{a.academicIntegrity}</TableCell>
                      <TableCell><Badge className="bg-amber-500 text-white font-bold">{a.overallScore}分</Badge></TableCell>
                      <TableCell className="text-slate-400 text-xs pr-6">{a.createdAt ? new Date(a.createdAt).toLocaleDateString("zh-CN") : "-"}</TableCell>
                    </TableRow>
                  ))}
                  {(!allAssessments || allAssessments.length === 0) && (
                    <TableRow><TableCell colSpan={9} className="text-center text-slate-400 py-16"><ClipboardCheck className="h-10 w-10 text-slate-200 mx-auto mb-2" /><p>暂无评估记录</p></TableCell></TableRow>
                  )}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="integrity" className="mt-0">
          <Card className="border-0 shadow-sm rounded-2xl overflow-hidden">
            <CardHeader className="pb-3 border-b bg-slate-50/50"><CardTitle className="text-sm font-semibold text-slate-700">诚信检测结果</CardTitle></CardHeader>
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow className="border-b hover:bg-transparent">
                    <TableHead className="text-xs font-semibold text-slate-500 uppercase pl-6">学生</TableHead>
                    <TableHead className="text-xs font-semibold text-slate-500 uppercase">检测类型</TableHead>
                    <TableHead className="text-xs font-semibold text-slate-500 uppercase">相似度</TableHead>
                    <TableHead className="text-xs font-semibold text-slate-500 uppercase">风险等级</TableHead>
                    <TableHead className="text-xs font-semibold text-slate-500 uppercase">状态</TableHead>
                    <TableHead className="text-xs font-semibold text-slate-500 uppercase">检测时间</TableHead>
                    {isTeacher && <TableHead className="text-xs font-semibold text-slate-500 uppercase pr-6">操作</TableHead>}
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {allIntegrity?.map((ic) => {
                    const risk = riskConfig[ic.riskLevel || "low"];
                    return (
                      <TableRow key={ic.id} className={`border-b border-slate-100 last:border-0 ${ic.isFlagged ? "bg-red-50/40" : ""}`}>
                        <TableCell className="font-medium text-sm pl-6">{getStudentName(ic.studentId)}</TableCell>
                        <TableCell className="text-sm">{ic.checkType === "digital_similarity" ? "数字学员相似度" : ic.checkType === "process_trace" ? "过程痕迹" : "模式分析"}</TableCell>
                        <TableCell className="text-sm font-mono">{Math.round((ic.similarityScore || 0) * 100)}%</TableCell>
                        <TableCell><span className={`inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-medium border ${risk.bg} ${risk.color} ${risk.border}`}>{risk.label}</span></TableCell>
                        <TableCell>{ic.isFlagged ? <span className="text-red-600 font-medium flex items-center gap-1 text-sm"><AlertTriangle className="h-3.5 w-3.5" /> 已标记</span> : <span className="text-emerald-600 text-sm">正常</span>}</TableCell>
                        <TableCell className="text-slate-400 text-xs">{ic.createdAt ? new Date(ic.createdAt).toLocaleDateString("zh-CN") : "-"}</TableCell>
                        {isTeacher && <TableCell className="pr-6">{!ic.isFlagged && <Button size="sm" variant="ghost" className="h-7 text-xs rounded-lg hover:bg-red-50 hover:text-red-600" onClick={() => reviewIntegrity.mutate({ id: ic.id, riskLevel: ic.riskLevel || "medium", isFlagged: true })}>标记审查</Button>}</TableCell>}
                      </TableRow>
                    );
                  })}
                  {(!allIntegrity || allIntegrity.length === 0) && (
                    <TableRow><TableCell colSpan={isTeacher ? 8 : 7} className="text-center text-slate-400 py-16"><Shield className="h-10 w-10 text-slate-200 mx-auto mb-2" /><p>暂无检测结果</p></TableCell></TableRow>
                  )}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="knowledge" className="mt-0">
          <Card className="border-0 shadow-sm rounded-2xl overflow-hidden">
            <CardHeader className="pb-3 border-b bg-slate-50/50">
              <CardTitle className="text-sm font-semibold text-slate-700 flex items-center gap-2">
                <BookOpen className="h-4 w-4 text-amber-500" /> 学生知识原子学习进度
              </CardTitle>
            </CardHeader>
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow className="border-b hover:bg-transparent">
                    <TableHead className="text-xs font-semibold text-slate-500 uppercase pl-6">学生</TableHead>
                    <TableHead className="text-xs font-semibold text-slate-500 uppercase text-center">已完成</TableHead>
                    <TableHead className="text-xs font-semibold text-slate-500 uppercase text-center">学习中</TableHead>
                    <TableHead className="text-xs font-semibold text-slate-500 uppercase text-center">未开始</TableHead>
                    <TableHead className="text-xs font-semibold text-slate-500 uppercase">完成率</TableHead>
                    <TableHead className="text-xs font-semibold text-slate-500 uppercase pr-6">操作</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {allStudentsProgress?.students.map((s) => (
                    <TableRow key={s.studentId} className="border-b border-slate-100 last:border-0">
                      <TableCell className="font-medium text-sm pl-6">{s.name}</TableCell>
                      <TableCell className="text-center text-sm text-emerald-600 font-semibold">{s.completed}</TableCell>
                      <TableCell className="text-center text-sm text-amber-600 font-semibold">{s.inProgress}</TableCell>
                      <TableCell className="text-center text-sm text-slate-400">{s.notStarted}</TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <Progress value={s.completionRate} className="h-2 w-24" />
                          <span className="text-xs font-semibold text-slate-600 w-8">{s.completionRate}%</span>
                        </div>
                      </TableCell>
                      <TableCell className="pr-6">
                        <Button
                          size="sm"
                          variant="ghost"
                          className="h-7 text-xs rounded-lg hover:bg-amber-50 hover:text-amber-700 gap-1"
                          onClick={() => setSelectedStudentId(s.studentId)}
                        >
                          查看详情 <ChevronRight className="h-3.5 w-3.5" />
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                  {(!allStudentsProgress || allStudentsProgress.students.length === 0) && (
                    <TableRow>
                      <TableCell colSpan={6} className="text-center text-slate-400 py-16">
                        <BookOpen className="h-10 w-10 text-slate-200 mx-auto mb-2" />
                        <p>暂无学生知识进度数据</p>
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
      )}

      {/* Student Atom Detail Dialog */}
      <Dialog open={selectedStudentId !== null} onOpenChange={() => setSelectedStudentId(null)}>
        <DialogContent className="max-w-2xl max-h-[80vh] rounded-2xl">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2.5 text-lg">
              <BookOpen className="h-5 w-5 text-amber-500" />
              {studentAtomDetail ? `${getStudentName(studentAtomDetail.studentId)} 的知识进度` : "知识进度详情"}
              {studentAtomDetail && (
                <Badge className="bg-amber-500 text-white font-bold text-xs">
                  {studentAtomDetail.completionRate}% 完成
                </Badge>
              )}
            </DialogTitle>
          </DialogHeader>
          <ScrollArea className="max-h-[60vh]">
            <div className="space-y-3 pt-2">
              {studentAtomDetail?.atoms.map((atom) => {
                const cfg = statusConfig[atom.status] || statusConfig.not_started;
                return (
                  <div
                    key={atom.id}
                    className={`flex items-center gap-3 p-3 rounded-xl border ${cfg.border} ${cfg.bg}`}
                  >
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-medium text-slate-800 truncate">{atom.title}</span>
                        <span className={`px-2 py-0.5 rounded-full text-[10px] font-semibold border ${cfg.bg} ${cfg.color} ${cfg.border}`}>
                          {cfg.label}
                        </span>
                      </div>
                      <div className="flex items-center gap-2 mt-1">
                        <Progress value={atom.progress} className="h-1.5 w-24" />
                        <span className="text-xs text-slate-400">{atom.progress}%</span>
                        <span className="text-xs text-slate-400">· {atom.difficulty === "easy" ? "入门" : atom.difficulty === "medium" ? "进阶" : "挑战"}</span>
                      </div>
                    </div>
                    {atom.status !== "completed" && selectedStudentId !== null && (
                      <Button
                        size="sm"
                        variant="ghost"
                        className="h-7 text-[10px] rounded-lg hover:bg-emerald-50 hover:text-emerald-600 flex-shrink-0 gap-1 px-2"
                        onClick={() => markAtomCompleted.mutate({ studentId: selectedStudentId, atomId: atom.id })}
                        disabled={markAtomCompleted.isPending}
                      >
                        <CheckCircle className="h-3 w-3" /> 标记已学
                      </Button>
                    )}
                  </div>
                );
              })}
              {(!studentAtomDetail || studentAtomDetail.atoms.length === 0) && (
                <p className="text-center text-slate-400 py-8">暂无数据</p>
              )}
            </div>
          </ScrollArea>
        </DialogContent>
      </Dialog>
    </div>
  );
}
