import { useState } from "react";
import { useAuth } from "@/hooks/useAuth";
import { trpc } from "@/providers/trpc";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Shield, Plus, Bug, MessageSquare, Zap, Code, Send } from "lucide-react";

const severityConfig: Record<string, { color: string; bg: string; label: string }> = {
  critical: { color: "text-red-700", bg: "bg-red-50 border-red-200", label: "严重" },
  high: { color: "text-orange-700", bg: "bg-orange-50 border-orange-200", label: "高危" },
  medium: { color: "text-amber-700", bg: "bg-amber-50 border-amber-200", label: "中危" },
  low: { color: "text-blue-700", bg: "bg-blue-50 border-blue-200", label: "低危" },
  info: { color: "text-slate-600", bg: "bg-slate-50 border-slate-200", label: "信息" },
};

const statusConfig: Record<string, { color: string; bg: string; label: string }> = {
  submitted: { color: "text-blue-700", bg: "bg-blue-50", label: "已提交" },
  reviewing: { color: "text-amber-700", bg: "bg-amber-50", label: "审核中" },
  confirmed: { color: "text-emerald-700", bg: "bg-emerald-50", label: "已确认" },
  rejected: { color: "text-red-700", bg: "bg-red-50", label: "已拒绝" },
};

export default function LearningPage() {
  const { user } = useAuth();
  const isTeacher = user?.role === "teacher" || user?.role === "admin";

  const { data: myVulns, refetch: refetchMyVulns } = trpc.learning.myVulns.useQuery();
  const { data: allVulns } = trpc.learning.allVulns.useQuery(undefined, { enabled: isTeacher });
  const { data: myLogs } = trpc.learning.myPromptLogs.useQuery();
  const { data: allLogs } = trpc.learning.allPromptLogs.useQuery(undefined, { enabled: isTeacher });
  const { data: myAssessment } = trpc.learning.myAssessment.useQuery();
  const submitVuln = trpc.learning.submitVuln.useMutation({ onSuccess: () => refetchMyVulns() });
  const gradeVuln = trpc.learning.gradeVuln.useMutation({
    onSuccess: () => {
      refetchMyVulns();
    },
  });
  const logPrompt = trpc.learning.logPrompt.useMutation();

  const vulns = isTeacher ? allVulns : myVulns;

  const [showSubmitForm, setShowSubmitForm] = useState(false);
  const [showPromptForm, setShowPromptForm] = useState(false);
  const [selectedVuln, setSelectedVuln] = useState<number | null>(null);
  const [showVulnDetail, setShowVulnDetail] = useState(false);
  const [promptContent, setPromptContent] = useState("");
  const [modelName, setModelName] = useState("deepseek");
  const [formData, setFormData] = useState<{
    title: string; cveId: string; vulnType: string;
    severity: "critical" | "high" | "medium" | "low";
    description: string; exploitCode: string; proofOfConcept: string;
  }>({
    title: "", cveId: "", vulnType: "", severity: "medium",
    description: "", exploitCode: "", proofOfConcept: "",
  });

  const { data: vulnDetail } = trpc.learning.vulnDetail.useQuery(
    { id: selectedVuln! },
    { enabled: selectedVuln !== null && selectedVuln !== undefined }
  );

  const handleSubmit = () => {
    submitVuln.mutate(formData, {
      onSuccess: () => {
        setShowSubmitForm(false);
        setFormData({ title: "", cveId: "", vulnType: "", severity: "medium", description: "", exploitCode: "", proofOfConcept: "" });
      },
    });
  };

  const handleOpenVulnDetail = (id: number) => {
    setSelectedVuln(id);
    setShowVulnDetail(true);
  };

  const logs = isTeacher ? allLogs : myLogs;

  const handleLogPrompt = () => {
    if (!promptContent.trim()) return;
    logPrompt.mutate({
      promptContent, modelName, vulnDiscoveryId: selectedVuln || undefined, isSuccess: true,
    }, {
      onSuccess: () => { setPromptContent(""); setShowPromptForm(false); },
    });
  };

  return (
    <div className="space-y-8 animate-fade-in-up">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-lg bg-gradient-to-br from-blue-500 to-blue-600 flex items-center justify-center shadow-lg shadow-blue-500/20">
              <Shield className="h-5 w-5 text-white" />
            </div>
            学情分析
          </h1>
          <p className="text-slate-500 text-sm mt-1.5">
            {isTeacher ? "审核学生提交的漏洞发现，评估学习力" : "借助大模型挖掘漏洞，记录完整操作过程"}
          </p>
        </div>
        {!isTeacher && (
          <div className="flex gap-2.5">
            <Dialog open={showPromptForm} onOpenChange={setShowPromptForm}>
              <DialogTrigger asChild>
                <Button variant="outline" className="gap-2 h-10 px-4 rounded-xl border-slate-200 hover:border-purple-300 hover:bg-purple-50/50">
                  <MessageSquare className="h-4 w-4 text-purple-500" />
                  记录提示词
                </Button>
              </DialogTrigger>
              <DialogContent className="max-w-lg rounded-2xl">
                <DialogHeader><DialogTitle className="text-lg">记录与大模型的交互</DialogTitle></DialogHeader>
                <div className="space-y-3 pt-2">
                  <Select value={modelName} onValueChange={setModelName}>
                    <SelectTrigger className="rounded-xl"><SelectValue placeholder="选择模型" /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="deepseek">DeepSeek</SelectItem>
                      <SelectItem value="kimi">Kimi</SelectItem>
                      <SelectItem value="zhipu">智谱</SelectItem>
                      <SelectItem value="gpt">GPT</SelectItem>
                    </SelectContent>
                  </Select>
                  <Select value={String(selectedVuln)} onValueChange={(v) => setSelectedVuln(Number(v))}>
                    <SelectTrigger className="rounded-xl"><SelectValue placeholder="关联漏洞（可选）" /></SelectTrigger>
                    <SelectContent>
                      {myVulns?.map(v => <SelectItem key={v.id} value={String(v.id)}>{v.title}</SelectItem>)}
                    </SelectContent>
                  </Select>
                  <Textarea placeholder="粘贴你的提示词..." value={promptContent} onChange={(e) => setPromptContent(e.target.value)} rows={6} className="rounded-xl font-mono text-xs resize-none" />
                  <Button onClick={handleLogPrompt} className="w-full rounded-xl h-10 btn-shine" disabled={!promptContent.trim()}>
                    <Send className="h-4 w-4 mr-1.5" /> 提交记录
                  </Button>
                </div>
              </DialogContent>
            </Dialog>


            <Button onClick={() => setShowSubmitForm(true)} className="gap-2 h-10 px-5 rounded-xl btn-shine" style={{ background: "linear-gradient(135deg, #1a3c5a, #0d1b2a)" }}>
              <Plus className="h-4 w-4" /> 提交漏洞
            </Button>
          </div>
        )}

            {/* 漏洞详情弹窗 */}
            <Dialog open={showVulnDetail} onOpenChange={setShowVulnDetail}>
              <DialogContent className="max-w-2xl rounded-2xl max-h-[80vh] overflow-y-auto">
                <DialogHeader>
                  <DialogTitle className="text-lg flex items-center gap-2">
                    <Bug className="h-5 w-5 text-blue-500" />
                    漏洞详情
                  </DialogTitle>
                </DialogHeader>
                {vulnDetail ? (
                  <div className="space-y-4 pt-2">
                    <div className="flex items-center gap-3">
                      <span className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium border ${severityConfig[vulnDetail.severity || "medium"].bg} ${severityConfig[vulnDetail.severity || "medium"].color}`}>
                        {severityConfig[vulnDetail.severity || "medium"].label}
                      </span>
                      <span className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium ${statusConfig[vulnDetail.status || "submitted"].bg} ${statusConfig[vulnDetail.status || "submitted"].color}`}>
                        {statusConfig[vulnDetail.status || "submitted"].label}
                      </span>
                      {vulnDetail.score !== null && vulnDetail.score !== undefined && (
                        <span className="font-bold text-amber-600 text-sm">{vulnDetail.score}分</span>
                      )}
                    </div>
                    <div>
                      <div className="text-xs font-medium text-slate-500 uppercase tracking-wider mb-1">标题</div>
                      <div className="text-sm font-medium text-slate-900">{vulnDetail.title}</div>
                    </div>
                    {vulnDetail.cveId && (
                      <div>
                        <div className="text-xs font-medium text-slate-500 uppercase tracking-wider mb-1">CVE 编号</div>
                        <div className="text-sm text-slate-700 font-mono">{vulnDetail.cveId}</div>
                      </div>
                    )}
                    <div>
                      <div className="text-xs font-medium text-slate-500 uppercase tracking-wider mb-1">漏洞类型</div>
                      <div className="text-sm text-slate-700">{vulnDetail.vulnType}</div>
                    </div>
                    <div>
                      <div className="text-xs font-medium text-slate-500 uppercase tracking-wider mb-1">描述</div>
                      <div className="text-sm text-slate-700 leading-relaxed bg-slate-50 rounded-lg p-3 border border-slate-100">{vulnDetail.description}</div>
                    </div>
                    {vulnDetail.exploitCode && vulnDetail.exploitCode.trim() && vulnDetail.exploitCode.trim() !== "<pre>exploit code</pre>" && (
                      <div>
                        <div className="text-xs font-medium text-slate-500 uppercase tracking-wider mb-1">利用代码</div>
                        <pre className="text-xs font-mono text-slate-700 bg-slate-900 text-slate-300 rounded-lg p-3 overflow-x-auto">{vulnDetail.exploitCode}</pre>
                      </div>
                    )}
                    {vulnDetail.proofOfConcept && vulnDetail.proofOfConcept.trim() && (
                      <div>
                        <div className="text-xs font-medium text-slate-500 uppercase tracking-wider mb-1">复现证明</div>
                        <div className="text-sm text-slate-700 leading-relaxed bg-slate-50 rounded-lg p-3 border border-slate-100">{vulnDetail.proofOfConcept}</div>
                      </div>
                    )}
                    {vulnDetail.teacherComment && (
                      <div>
                        <div className="text-xs font-medium text-slate-500 uppercase tracking-wider mb-1">教师评语</div>
                        <div className="text-sm text-slate-700 leading-relaxed bg-amber-50 rounded-lg p-3 border border-amber-100">{vulnDetail.teacherComment}</div>
                      </div>
                    )}
                    <div className="text-xs text-slate-400">
                      提交时间：{vulnDetail.createdAt ? new Date(vulnDetail.createdAt).toLocaleString("zh-CN") : "-"}
                    </div>
                    {isTeacher && (
                      <div className="pt-2 border-t border-slate-100">
                        <div className="text-xs font-medium text-slate-500 uppercase tracking-wider mb-2">教师评分</div>
                        <div className="flex gap-2">
                          <Select value={String(vulnDetail.score ?? "")} onValueChange={(val) => {
                            const score = val ? Number(val) : null;
                            if (score !== null) {
                              gradeVuln.mutate({ id: vulnDetail.id, score, status: "confirmed" });
                            }
                          }}>
                            <SelectTrigger className="w-24 rounded-lg h-9 text-xs">
                              <SelectValue placeholder="分数" />
                            </SelectTrigger>
                            <SelectContent>
                              {[60, 70, 80, 90, 100].map(s => <SelectItem key={s} value={String(s)}>{s}分</SelectItem>)}
                            </SelectContent>
                          </Select>
                          <Button size="sm" variant="outline" className="rounded-lg h-9 text-xs" onClick={() => gradeVuln.mutate({ id: vulnDetail.id, score: 60, status: "rejected" })}>
                            驳回
                          </Button>
                        </div>
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="flex items-center justify-center py-12 text-slate-400 text-sm">加载中...</div>
                )}
              </DialogContent>
            </Dialog>
      </div>

      {/* Assessment overview */}
      {!isTeacher && myAssessment && (
        <div className="grid grid-cols-4 gap-5 stagger-children">
          {[
            { label: "漏洞发现数", value: myAssessment.vulnCount, suffix: "个", icon: Bug, gradient: "from-blue-50 to-indigo-50", iconBg: "bg-blue-100 text-blue-600", desc: "累计提交漏洞" },
            { label: "利用完整度", value: Math.round(myAssessment.avgExploitCompleteness || 0), suffix: "%", icon: Code, gradient: "from-emerald-50 to-green-50", iconBg: "bg-emerald-100 text-emerald-600", desc: "代码编写质量" },
            { label: "提示词质量", value: Math.round(myAssessment.avgPromptQuality || 0), suffix: "%", icon: MessageSquare, gradient: "from-purple-50 to-violet-50", iconBg: "bg-purple-100 text-purple-600", desc: "AI交互效果" },
            { label: "学习力等级", value: myAssessment.level === "expert" ? "专家" : myAssessment.level === "advanced" ? "高级" : myAssessment.level === "intermediate" ? "中级" : "初级", suffix: "", icon: Zap, gradient: "from-amber-50 to-orange-50", iconBg: "bg-amber-100 text-amber-600", desc: `综合 ${myAssessment.overallScore} 分` },
          ].map((item) => (
            <Card key={item.label} className="card-hover border-0 shadow-sm overflow-hidden">
              <CardContent className="p-5">
                <div className="flex items-start justify-between">
                  <div>
                    <p className="text-xs font-medium text-slate-500 uppercase tracking-wider">{item.label}</p>
                    <p className="text-2xl font-bold text-slate-900 mt-1">{item.value}<span className="text-lg ml-0.5">{item.suffix}</span></p>
                    <p className="text-[11px] text-slate-400 mt-0.5">{item.desc}</p>
                  </div>
                  <div className={`w-10 h-10 rounded-xl ${item.iconBg} flex items-center justify-center`}>
                    <item.icon className="h-5 w-5" />
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <Tabs defaultValue="vulns" className="space-y-4">
        <TabsList className="bg-white border shadow-sm p-1 rounded-xl h-10">
          <TabsTrigger value="vulns" className="rounded-lg gap-1.5 text-xs font-medium data-[state=active]:bg-slate-900 data-[state=active]:text-white">
            <Bug className="h-3.5 w-3.5" /> 漏洞发现
          </TabsTrigger>
          <TabsTrigger value="logs" className="rounded-lg gap-1.5 text-xs font-medium data-[state=active]:bg-slate-900 data-[state=active]:text-white">
            <MessageSquare className="h-3.5 w-3.5" /> 提示词日志
          </TabsTrigger>
        </TabsList>

        <TabsContent value="vulns" className="mt-0">
          {showSubmitForm && !isTeacher && (
            <Card className="mb-5 border-amber-200/60 bg-gradient-to-br from-amber-50/60 to-orange-50/30 shadow-sm rounded-2xl">
              <CardHeader className="pb-3"><CardTitle className="text-base font-semibold flex items-center gap-2"><Zap className="h-4 w-4 text-amber-500" /> 提交漏洞发现</CardTitle></CardHeader>
              <CardContent className="space-y-3">
                <div className="grid grid-cols-2 gap-3">
                  <Input placeholder="漏洞标题 *" value={formData.title} onChange={(e) => setFormData({ ...formData, title: e.target.value })} className="rounded-xl h-10" />
                  <Input placeholder="CVE编号（可选）" value={formData.cveId} onChange={(e) => setFormData({ ...formData, cveId: e.target.value })} className="rounded-xl h-10" />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <Input placeholder="漏洞类型 *" value={formData.vulnType} onChange={(e) => setFormData({ ...formData, vulnType: e.target.value })} className="rounded-xl h-10" />
                  <Select value={formData.severity} onValueChange={(v: "critical" | "high" | "medium" | "low") => setFormData({ ...formData, severity: v })}>
                    <SelectTrigger className="rounded-xl h-10"><SelectValue placeholder="严重程度" /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="critical">严重</SelectItem>
                      <SelectItem value="high">高危</SelectItem>
                      <SelectItem value="medium">中危</SelectItem>
                      <SelectItem value="low">低危</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <Textarea placeholder="漏洞描述 *" value={formData.description} onChange={(e) => setFormData({ ...formData, description: e.target.value })} rows={3} className="rounded-xl resize-none" />
                <Textarea placeholder="利用代码（可选）" value={formData.exploitCode} onChange={(e) => setFormData({ ...formData, exploitCode: e.target.value })} rows={3} className="rounded-xl font-mono text-xs bg-slate-50 resize-none" />
                <Textarea placeholder="复现证明（可选）" value={formData.proofOfConcept} onChange={(e) => setFormData({ ...formData, proofOfConcept: e.target.value })} rows={3} className="rounded-xl resize-none" />
                <div className="flex gap-2.5">
                  <Button onClick={handleSubmit} disabled={!formData.title || !formData.vulnType || !formData.description} className="rounded-xl h-10 btn-shine" style={{ background: "linear-gradient(135deg, #1a3c5a, #0d1b2a)" }}>提交</Button>
                  <Button variant="outline" onClick={() => setShowSubmitForm(false)} className="rounded-xl h-10">取消</Button>
                </div>
              </CardContent>
            </Card>
          )}

          <Card className="border-0 shadow-sm rounded-2xl overflow-hidden">
            <CardHeader className="pb-3 border-b bg-slate-50/50">
              <CardTitle className="text-sm font-semibold text-slate-700">
                {isTeacher ? "所有学生漏洞提交" : "我的漏洞发现"}
                {vulns && <span className="text-slate-400 font-normal ml-1.5">({vulns.length})</span>}
              </CardTitle>
            </CardHeader>
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow className="border-b hover:bg-transparent">
                    <TableHead className="text-xs font-semibold text-slate-500 uppercase tracking-wider pl-6">标题</TableHead>
                    <TableHead className="text-xs font-semibold text-slate-500 uppercase tracking-wider">类型</TableHead>
                    <TableHead className="text-xs font-semibold text-slate-500 uppercase tracking-wider">严重度</TableHead>
                    <TableHead className="text-xs font-semibold text-slate-500 uppercase tracking-wider">状态</TableHead>
                    {isTeacher && <TableHead className="text-xs font-semibold text-slate-500 uppercase tracking-wider">评分</TableHead>}
                    <TableHead className="text-xs font-semibold text-slate-500 uppercase tracking-wider pr-6">提交时间</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {vulns?.map((v) => {
                    const sev = severityConfig[v.severity || "medium"];
                    const st = statusConfig[v.status || "submitted"];
                    return (
                      <TableRow key={v.id} className="group cursor-pointer border-b border-slate-100 last:border-0" onClick={() => handleOpenVulnDetail(v.id)}>
                        <TableCell className="font-medium text-sm pl-6 max-w-xs">
                          <div className="flex items-center gap-2">
                            <Bug className="h-3.5 w-3.5 text-slate-400 flex-shrink-0" />
                            <span className="truncate">{v.title}</span>
                          </div>
                        </TableCell>
                        <TableCell className="text-sm text-slate-600">{v.vulnType}</TableCell>
                        <TableCell>
                          <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-medium border ${sev.bg} ${sev.color}`}>{sev.label}</span>
                        </TableCell>
                        <TableCell>
                          <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-medium ${st.bg} ${st.color}`}>{st.label}</span>
                        </TableCell>
                        {isTeacher && (
                          <TableCell>
                            {v.score !== null && v.score !== undefined ? (
                              <span className="font-bold text-amber-600 text-sm">{v.score}分</span>
                            ) : (
                              <Button size="sm" variant="ghost" className="h-7 text-xs rounded-lg hover:bg-amber-50 hover:text-amber-600"
                                onClick={(e) => { e.stopPropagation(); gradeVuln.mutate({ id: v.id, score: 80, status: "confirmed" }); }}>
                                评分
                              </Button>
                            )}
                          </TableCell>
                        )}
                        <TableCell className="text-slate-400 text-xs pr-6">{v.createdAt ? new Date(v.createdAt).toLocaleDateString("zh-CN") : "-"}</TableCell>
                      </TableRow>
                    );
                  })}
                  {(!vulns || vulns.length === 0) && (
                    <TableRow><TableCell colSpan={isTeacher ? 6 : 5} className="text-center text-slate-400 py-16">
                      <div className="flex flex-col items-center gap-2">
                        <Shield className="h-10 w-10 text-slate-200" />
                        <p>暂无漏洞记录</p>
                        <p className="text-xs">开始挖掘你的第一个漏洞吧</p>
                      </div>
                    </TableCell></TableRow>
                  )}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="logs" className="mt-0">
          <Card className="border-0 shadow-sm rounded-2xl">
            <CardHeader className="pb-3 border-b bg-slate-50/50"><CardTitle className="text-sm font-semibold text-slate-700">提示词交互日志</CardTitle></CardHeader>
            <CardContent className="p-4">
              <ScrollArea className="h-[500px]">
                <div className="space-y-3">
                  {logs?.map((log) => (
                    <div key={log.id} className="border border-slate-100 rounded-xl p-4 hover:shadow-md hover:border-slate-200 transition-all bg-white">
                      <div className="flex items-center justify-between mb-2.5">
                        <div className="flex items-center gap-2.5">
                          <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-medium ${log.isSuccess ? "bg-emerald-50 text-emerald-700 border border-emerald-200" : "bg-red-50 text-red-700 border border-red-200"}`}>
                            {log.isSuccess ? "成功" : "失败"}
                          </span>
                          <span className="text-sm font-medium text-slate-700">{log.modelName}</span>
                          {log.tokensUsed ? <span className="text-[11px] text-slate-400 bg-slate-50 px-2 py-0.5 rounded-full">{log.tokensUsed} tokens</span> : null}
                        </div>
                        <span className="text-[11px] text-slate-400">{log.createdAt ? new Date(log.createdAt).toLocaleString("zh-CN") : "-"}</span>
                      </div>
                      <div className="bg-slate-50 rounded-lg p-3 text-sm font-mono text-xs text-slate-600 leading-relaxed border border-slate-100">{log.promptContent}</div>
                    </div>
                  ))}
                  {(!logs || logs.length === 0) && (
                    <div className="flex flex-col items-center gap-2 text-slate-400 py-16">
                      <MessageSquare className="h-10 w-10 text-slate-200" />
                      <p>暂无提示词记录</p>
                    </div>
                  )}
                </div>
              </ScrollArea>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
