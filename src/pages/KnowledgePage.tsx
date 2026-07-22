import { useState, useEffect } from "react";
import { useAuth } from "@/hooks/useAuth";
import { trpc } from "@/providers/trpc";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Progress } from "@/components/ui/progress";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  BookOpen, Download, Plus, CheckCircle, Clock, Sparkles, Package, Layers,
  GraduationCap, Lock, Unlock, Globe, Film, Trophy, Settings2, Save,
} from "lucide-react";
import AnimationViewer from "@/components/AnimationViewer";
import KnowledgeGraph, { type GraphAtom, type GraphCategory } from "@/components/KnowledgeGraph";
import StudentProgression, { type LevelInfo } from "@/components/StudentProgression";
import ErrorBoundary from "@/components/ErrorBoundary";

type Difficulty = "easy" | "medium" | "hard";

/** 详情弹窗所需的原子字段：图谱节点（GraphAtom）与列表行（atoms 查询结果）都满足该结构 */
type AtomDetail = Pick<GraphAtom, "id" | "title" | "difficulty" | "content" | "promptTemplate" | "animationHtml">;

const diffConfig: Record<string, { label: string; bg: string; text: string; border: string }> = {
  easy: { label: "入门", bg: "bg-emerald-50", text: "text-emerald-700", border: "border-emerald-200" },
  medium: { label: "进阶", bg: "bg-amber-50", text: "text-amber-700", border: "border-amber-200" },
  hard: { label: "挑战", bg: "bg-red-50", text: "text-red-700", border: "border-red-200" },
};

export default function KnowledgePage() {
  const { user } = useAuth();
  const isTeacher = user?.role === "teacher" || user?.role === "admin";

  const { data: categories } = trpc.knowledge.categories.useQuery();
  const { data: atoms } = trpc.knowledge.atoms.useQuery({});
  const { data: packs } = trpc.knowledge.studyPacks.useQuery();
  const { data: myRecords } = trpc.knowledge.myStudyRecords.useQuery();
  const { data: graphData } = trpc.knowledge.knowledgeGraph.useQuery();
  const { data: progressData } = trpc.knowledge.studentProgress.useQuery();

  const createAtom = trpc.knowledge.createAtom.useMutation();
  const createPack = trpc.knowledge.createStudyPack.useMutation();
  const updateProgress = trpc.knowledge.updateStudyProgress.useMutation();
  const downloadPack = trpc.knowledge.downloadStudyPack.useMutation({
    onSuccess: () => {
      utils.knowledge.studyPacks.invalidate();
    },
  });
  const completeAtom = trpc.knowledge.completeAtom.useMutation();
  const updateAtomMeta = trpc.knowledge.updateAtomMeta.useMutation();

  const [selectedAtom, setSelectedAtom] = useState<AtomDetail | null>(null);
  const [showAtomForm, setShowAtomForm] = useState(false);
  const [showPackForm, setShowPackForm] = useState(false);
  const [showPrereqManager, setShowPrereqManager] = useState(false);
  const [showAnimEditor, setShowAnimEditor] = useState(false);
  const [activeCategory, setActiveCategory] = useState<number | null>(null);
  const [atomForm, setAtomForm] = useState<{
    categoryId: number; title: string; content: string; promptTemplate: string;
    difficulty: Difficulty; tags: string; estimatedTime: number;
  }>({
    categoryId: 0, title: "", content: "", promptTemplate: "",
    difficulty: "medium", tags: "", estimatedTime: 15,
  });
  const [packForm, setPackForm] = useState<{
    title: string; description: string; atomIds: number[]; difficulty: Difficulty;
  }>({
    title: "", description: "", atomIds: [], difficulty: "medium",
  });
  const [prereqForm, setPrereqForm] = useState({ atomId: 0, prereqIds: [] as number[] });

  const utils = trpc.useUtils();

  // Auto-record in_progress when student opens an atom detail
  useEffect(() => {
    if (!isTeacher && selectedAtom && myRecords) {
      const existing = myRecords.find((r) => r.atomId === selectedAtom.id);
      if (!existing) {
        updateProgress.mutate({
          atomId: selectedAtom.id,
          status: "in_progress",
          progress: 10,
        }, {
          onSuccess: () => {
            utils.knowledge.myStudyRecords.invalidate();
            utils.knowledge.studentProgress.invalidate();
            utils.knowledge.knowledgeGraph.invalidate();
            utils.learning.myAssessment.invalidate();
          },
        });
      }
    }
  }, [selectedAtom, isTeacher, myRecords, updateProgress, utils]);
  const [animForm, setAnimForm] = useState({ atomId: 0, html: "" });
  const [xpToast, setXpToast] = useState<string | null>(null);

  const handleCreateAtom = () => {
    if (!atomForm.categoryId || !atomForm.title || !atomForm.content) return;
    createAtom.mutate(
      {
        ...atomForm,
        categoryId: Number(atomForm.categoryId),
        tags: atomForm.tags.split(",").map((t) => t.trim()).filter(Boolean),
      },
      {
        onSuccess: () => {
          setShowAtomForm(false);
          setAtomForm({ categoryId: 0, title: "", content: "", promptTemplate: "", difficulty: "medium", tags: "", estimatedTime: 15 });
          utils.knowledge.atoms.invalidate();
          utils.knowledge.categories.invalidate();
        },
      },
    );
  };

  const getProgress = (atomId: number) => {
    const record = myRecords?.find((r) => r.atomId === atomId);
    return record ? { status: record.status, progress: record.progress } : { status: "not_started", progress: 0 };
  };

  // Build graph state for atom cards
  const graphAtomMap = new Map<number, { isLocked: boolean; status: string }>();
  if (graphData?.atoms) {
    for (const a of graphData.atoms) {
      graphAtomMap.set(a.id, { isLocked: a.isLocked, status: a.status });
    }
  }

  const filteredAtoms = activeCategory ? atoms?.filter((a) => a.categoryId === activeCategory) : atoms;

  const handleCompleteAtom = (atomId: number) => {
    completeAtom.mutate(
      { atomId },
      {
        onSuccess: (data) => {
          if (data.success) {
            const bonus = (data.categoryBonus ?? 0) > 0 ? ` + ${data.categoryBonus} 分类奖励` : "";
            setXpToast(`+${data.xpGain} XP${bonus} | ${data.level?.title ?? ""} (Lv.${data.level?.level ?? 1})`);
            setTimeout(() => setXpToast(null), 3000);
            utils.knowledge.myStudyRecords.invalidate();
            utils.knowledge.studentProgress.invalidate();
            utils.knowledge.knowledgeGraph.invalidate();
            utils.learning.myAssessment.invalidate();
          }
          setSelectedAtom(null);
        },
      },
    );
  };

  const handleSavePrereqs = () => {
    if (!prereqForm.atomId) return;
    updateAtomMeta.mutate(
      { id: prereqForm.atomId, prerequisites: prereqForm.prereqIds },
      { onSuccess: () => setShowPrereqManager(false) },
    );
  };

  const handleSaveAnimation = () => {
    if (!animForm.atomId || !animForm.html) return;
    updateAtomMeta.mutate(
      { id: animForm.atomId, animationHtml: animForm.html },
      { onSuccess: () => setShowAnimEditor(false) },
    );
  };

  return (
    <div className="space-y-8 animate-fade-in-up">
      {/* XP Toast */}
      {xpToast && (
        <div className="fixed top-6 right-6 z-50 bg-gradient-to-r from-amber-500 to-orange-500 text-white px-5 py-3 rounded-xl shadow-lg animate-fade-in-up font-semibold text-sm flex items-center gap-2">
          <Trophy className="h-4 w-4" />
          {xpToast}
        </div>
      )}

      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-lg bg-gradient-to-br from-emerald-500 to-emerald-600 flex items-center justify-center shadow-lg shadow-emerald-500/20">
              <BookOpen className="h-5 w-5 text-white" />
            </div>
            知识原子
          </h1>
          <p className="text-slate-500 text-sm mt-1.5">
            《软件逆向与漏洞分析利用》 — 105个知识原子，前置关联，个性化进阶
          </p>
        </div>
        {isTeacher && (
          <div className="flex gap-2.5">
            <Button
              variant="outline"
              onClick={() => { setPrereqForm({ atomId: 0, prereqIds: [] }); setShowPrereqManager(true); }}
              className="gap-2 h-10 px-4 rounded-xl border-purple-200 hover:border-purple-300 hover:bg-purple-50/50"
            >
              <Settings2 className="h-4 w-4 text-purple-500" /> 管理前置关系
            </Button>
            <Button
              variant="outline"
              onClick={() => setShowPackForm(true)}
              className="gap-2 h-10 px-4 rounded-xl border-slate-200 hover:border-emerald-300 hover:bg-emerald-50/50"
            >
              <Package className="h-4 w-4 text-emerald-500" /> 创建自学包
            </Button>
            <Button
              onClick={() => setShowAtomForm(true)}
              className="gap-2 h-10 px-5 rounded-xl btn-shine"
              style={{ background: "linear-gradient(135deg, #1a3c5a, #0d1b2a)" }}
            >
              <Plus className="h-4 w-4" /> 创建知识原子
            </Button>
          </div>
        )}
      </div>

      <Tabs defaultValue="graph" className="space-y-5">
        <TabsList className="bg-white border shadow-sm p-1 rounded-xl h-10">
          <TabsTrigger value="graph" className="rounded-lg gap-1.5 text-xs font-medium data-[state=active]:bg-slate-900 data-[state=active]:text-white">
            <Globe className="h-3.5 w-3.5" /> 知识图谱
          </TabsTrigger>
          <TabsTrigger value="atoms" className="rounded-lg gap-1.5 text-xs font-medium data-[state=active]:bg-slate-900 data-[state=active]:text-white">
            <Sparkles className="h-3.5 w-3.5" /> 知识原子
          </TabsTrigger>
          <TabsTrigger value="animations" className="rounded-lg gap-1.5 text-xs font-medium data-[state=active]:bg-slate-900 data-[state=active]:text-white">
            <Film className="h-3.5 w-3.5" /> 动画演示
          </TabsTrigger>
          {!isTeacher && (
            <TabsTrigger value="progress" className="rounded-lg gap-1.5 text-xs font-medium data-[state=active]:bg-slate-900 data-[state=active]:text-white">
              <Trophy className="h-3.5 w-3.5" /> 我的进阶
            </TabsTrigger>
          )}
          <TabsTrigger value="packs" className="rounded-lg gap-1.5 text-xs font-medium data-[state=active]:bg-slate-900 data-[state=active]:text-white">
            <Package className="h-3.5 w-3.5" /> 自学包
          </TabsTrigger>
        </TabsList>

        {/* ── Tab: 知识图谱 ── */}
        <TabsContent value="graph" className="mt-0">
          <ErrorBoundary>
            {graphData && graphData.atoms.length > 0 ? (
              <KnowledgeGraph
                atoms={graphData.atoms as GraphAtom[]}
                categories={graphData.categories as GraphCategory[]}
                edges={graphData.edges}
                initialSelectedId={Number(new URLSearchParams(window.location.search).get("atom")) || null}
                initialViewMode={(["explore", "path", "layer"] as const).find((m) => m === new URLSearchParams(window.location.search).get("mode")) ?? undefined}
                onAtomClick={(atom) => {
                  // graphData.atoms already contains full atom data
                  setSelectedAtom(atom);
                }}
              />
            ) : (
              <div className="flex flex-col items-center gap-3 text-slate-400 py-20">
                <Globe className="h-16 w-16 text-slate-200" />
                <p className="text-sm">知识图谱加载中...</p>
              </div>
            )}
          </ErrorBoundary>
        </TabsContent>

        {/* ── Tab: 知识原子 ── */}
        <TabsContent value="atoms" className="mt-0 space-y-5">
          {/* Categories */}
          <div className="flex gap-2 flex-wrap">
            <button
              onClick={() => setActiveCategory(null)}
              className={`px-4 py-2 rounded-xl text-xs font-medium transition-all ${
                !activeCategory ? "bg-slate-900 text-white shadow-md" : "bg-white border border-slate-200 text-slate-600 hover:border-slate-300"
              }`}
            >
              全部
            </button>
            {categories?.map((c) => (
              <button
                key={c.id}
                onClick={() => setActiveCategory(c.id)}
                className={`px-4 py-2 rounded-xl text-xs font-medium transition-all ${
                  activeCategory === c.id ? "bg-slate-900 text-white shadow-md" : "bg-white border border-slate-200 text-slate-600 hover:border-slate-300"
                }`}
              >
                {c.name}
              </button>
            ))}
          </div>

          {/* Create atom form */}
          {showAtomForm && (
            <Card className="mb-4 border-amber-200/60 bg-gradient-to-br from-amber-50/60 to-orange-50/30 shadow-sm rounded-2xl">
              <CardHeader className="pb-3"><CardTitle className="text-base font-semibold">创建知识原子</CardTitle></CardHeader>
              <CardContent className="space-y-3">
                <Select onValueChange={(v) => setAtomForm({ ...atomForm, categoryId: Number(v) })}>
                  <SelectTrigger className="rounded-xl"><SelectValue placeholder="选择分类" /></SelectTrigger>
                  <SelectContent>{categories?.map((c) => <SelectItem key={c.id} value={String(c.id)}>{c.name}</SelectItem>)}</SelectContent>
                </Select>
                <Input placeholder="标题" value={atomForm.title} onChange={(e) => setAtomForm({ ...atomForm, title: e.target.value })} className="rounded-xl" />
                <Textarea placeholder="知识内容" value={atomForm.content} onChange={(e) => setAtomForm({ ...atomForm, content: e.target.value })} rows={3} className="rounded-xl resize-none" />
                <Textarea placeholder="提示词模板" value={atomForm.promptTemplate} onChange={(e) => setAtomForm({ ...atomForm, promptTemplate: e.target.value })} rows={2} className="rounded-xl font-mono text-xs bg-slate-50 resize-none" />
                <div className="grid grid-cols-3 gap-3">
                  <Select value={atomForm.difficulty} onValueChange={(v: Difficulty) => setAtomForm({ ...atomForm, difficulty: v })}>
                    <SelectTrigger className="rounded-xl"><SelectValue /></SelectTrigger>
                    <SelectContent>{["easy", "medium", "hard"].map((d) => <SelectItem key={d} value={d}>{diffConfig[d].label}</SelectItem>)}</SelectContent>
                  </Select>
                  <Input placeholder="标签,逗号分隔" value={atomForm.tags} onChange={(e) => setAtomForm({ ...atomForm, tags: e.target.value })} className="rounded-xl" />
                  <Input type="number" placeholder="预计用时(分)" value={atomForm.estimatedTime} onChange={(e) => setAtomForm({ ...atomForm, estimatedTime: Number(e.target.value) })} className="rounded-xl" />
                </div>
                <div className="flex gap-2">
                  <Button onClick={handleCreateAtom} className="rounded-xl btn-shine" style={{ background: "linear-gradient(135deg, #1a3c5a, #0d1b2a)" }}>创建</Button>
                  <Button variant="outline" onClick={() => setShowAtomForm(false)} className="rounded-xl">取消</Button>
                </div>
              </CardContent>
            </Card>
          )}

          {/* Atom grid */}
          <div className="grid grid-cols-3 gap-4">
            {filteredAtoms?.map((atom, idx) => {
              const prog = getProgress(atom.id);
              const diff = diffConfig[atom.difficulty || "medium"];
              const graphState = graphAtomMap.get(atom.id);
              const isLocked = graphState?.isLocked ?? false;
              return (
                <Card
                  key={atom.id}
                  className={`card-hover border-0 shadow-sm rounded-2xl overflow-hidden cursor-pointer group ${isLocked ? "opacity-60" : ""}`}
                  onClick={() => setSelectedAtom(atom)}
                  style={{ animationDelay: `${idx * 40}ms` }}
                >
                  <div
                    className="h-1"
                    style={{
                      background: isLocked
                        ? "#cbd5e1"
                        : diff.bg.includes("emerald")
                          ? "#34d399"
                          : diff.bg.includes("amber")
                            ? "#fbbf24"
                            : "#f87171",
                    }}
                  />
                  <CardHeader className="pb-2 pt-4">
                    <div className="flex items-start justify-between">
                      <div className="flex-1 min-w-0">
                        <CardTitle className="text-sm font-semibold text-slate-800 truncate group-hover:text-[#1a3c5a] transition-colors flex items-center gap-1.5">
                          {isLocked && <Lock className="h-3 w-3 text-slate-400 flex-shrink-0" />}
                          {atom.title}
                        </CardTitle>
                        <div className="flex items-center gap-2 mt-1.5">
                          <Clock className="h-3 w-3 text-slate-400" />
                          <CardDescription className="text-[11px]">{atom.estimatedTime}分钟</CardDescription>
                        </div>
                      </div>
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-semibold border ${diff.bg} ${diff.text} ${diff.border} ml-2 flex-shrink-0`}>
                        {diff.label}
                      </span>
                    </div>
                  </CardHeader>
                  <CardContent className="pt-0">
                    <p className="text-xs text-slate-500 line-clamp-2 leading-relaxed mb-3">{atom.content}</p>
                    <div className="flex items-center justify-between">
                      <div className="flex gap-1 flex-wrap">
                        {(atom.tags as string[] || []).slice(0, 3).map((tag: string) => (
                          <span key={tag} className="text-[10px] bg-slate-100 text-slate-500 px-2 py-0.5 rounded-md font-medium">{tag}</span>
                        ))}
                      </div>
                      {prog.status === "completed" && <CheckCircle className="h-4 w-4 text-emerald-500" />}
                      {prog.status === "in_progress" && <div className="w-5 h-5 rounded-full border-2 border-amber-400 border-t-transparent animate-spin" />}
                    </div>
                    {prog.status !== "not_started" && (
                      <div className="mt-3">
                        <Progress value={prog.progress} className="h-1.5 rounded-full" />
                      </div>
                    )}
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </TabsContent>

        {/* ── Tab: 动画演示 ── */}
        <TabsContent value="animations" className="mt-0">
          <div className="grid grid-cols-3 gap-4 stagger-children">
            {atoms?.filter((a) => a.animationHtml).map((atom) => {
              const diff = diffConfig[atom.difficulty || "medium"];
              return (
                <Card key={atom.id} className="card-hover border-0 shadow-sm rounded-2xl overflow-hidden">
                  <div className="h-1 bg-gradient-to-r from-purple-500 to-pink-500" />
                  <CardHeader className="pb-2 pt-4">
                    <CardTitle className="text-sm font-semibold text-slate-800 flex items-center gap-1.5">
                      <Film className="h-3.5 w-3.5 text-purple-500" />
                      {atom.title}
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="pt-0">
                    <p className="text-xs text-slate-500 line-clamp-2 mb-3">{atom.content}</p>
                    <div className="flex items-center justify-between">
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-semibold border ${diff.bg} ${diff.text} ${diff.border}`}>
                        {diff.label}
                      </span>
                      <AnimationViewer atomId={atom.id} atomTitle={atom.title} animationHtml={atom.animationHtml!} />
                    </div>
                  </CardContent>
                </Card>
              );
            })}
            {(!atoms || atoms.filter((a) => a.animationHtml).length === 0) && (
              <div className="col-span-3 flex flex-col items-center gap-3 text-slate-400 py-16">
                <Film className="h-12 w-12 text-slate-200" />
                <p>暂无动画演示</p>
                {isTeacher && <p className="text-xs">在知识原子详情页添加动画HTML</p>}
              </div>
            )}
          </div>
        </TabsContent>

        {/* ── Tab: 我的进阶 ── */}
        {!isTeacher && (
          <TabsContent value="progress" className="mt-0">
            <ErrorBoundary>
              {progressData ? (
                <StudentProgression
                  xp={progressData.xp}
                  level={progressData.level as LevelInfo}
                  totalAtoms={progressData.totalAtoms}
                  completedCount={progressData.completedCount}
                  inProgressCount={progressData.inProgressCount}
                  lockedCount={progressData.lockedCount}
                  categoryProgress={progressData.categoryProgress}
                  achievements={progressData.achievements}
                />
              ) : (
                <div className="flex flex-col items-center gap-3 text-slate-400 py-20">
                  <Trophy className="h-16 w-16 text-slate-200" />
                  <p>加载中...</p>
                </div>
              )}
            </ErrorBoundary>
          </TabsContent>
        )}

        {/* ── Tab: 自学包 ── */}
        <TabsContent value="packs" className="mt-0">
          {showPackForm && (
            <Card className="mb-5 border-emerald-200/60 bg-gradient-to-br from-emerald-50/60 to-green-50/30 shadow-sm rounded-2xl">
              <CardHeader className="pb-3"><CardTitle className="text-base font-semibold">创建自学包</CardTitle></CardHeader>
              <CardContent className="space-y-3">
                <Input placeholder="标题" value={packForm.title} onChange={(e) => setPackForm({ ...packForm, title: e.target.value })} className="rounded-xl" />
                <Textarea placeholder="描述" value={packForm.description} onChange={(e) => setPackForm({ ...packForm, description: e.target.value })} rows={2} className="rounded-xl resize-none" />
                <Select value={packForm.difficulty} onValueChange={(v: Difficulty) => setPackForm({ ...packForm, difficulty: v })}>
                  <SelectTrigger className="rounded-xl"><SelectValue /></SelectTrigger>
                  <SelectContent>{["easy", "medium", "hard"].map((d) => <SelectItem key={d} value={d}>{diffConfig[d].label}</SelectItem>)}</SelectContent>
                </Select>
                <div className="border rounded-xl p-3 max-h-36 overflow-y-auto bg-slate-50/50">
                  <p className="text-xs text-slate-500 mb-2 font-medium">选择知识原子</p>
                  {atoms?.map((a) => (
                    <label key={a.id} className="flex items-center gap-2 py-1.5 text-sm cursor-pointer hover:bg-white rounded-lg px-2 transition-colors">
                      <input
                        type="checkbox"
                        checked={packForm.atomIds.includes(a.id)}
                        onChange={(e) => {
                          if (e.target.checked) setPackForm({ ...packForm, atomIds: [...packForm.atomIds, a.id] });
                          else setPackForm({ ...packForm, atomIds: packForm.atomIds.filter((id) => id !== a.id) });
                        }}
                        className="rounded accent-slate-900"
                      />
                      <span className="truncate">{a.title}</span>
                      <span className={`text-[10px] ml-auto px-1.5 py-0.5 rounded ${diffConfig[a.difficulty || "medium"].bg} ${diffConfig[a.difficulty || "medium"].text}`}>
                        {diffConfig[a.difficulty || "medium"].label}
                      </span>
                    </label>
                  ))}
                </div>
                <div className="flex gap-2">
                  <Button onClick={() => createPack.mutate(packForm, { onSuccess: () => { setShowPackForm(false); utils.knowledge.studyPacks.invalidate(); } })} className="rounded-xl btn-shine" style={{ background: "linear-gradient(135deg, #1a3c5a, #0d1b2a)" }}>创建</Button>
                  <Button variant="outline" onClick={() => setShowPackForm(false)} className="rounded-xl">取消</Button>
                </div>
              </CardContent>
            </Card>
          )}

          <div className="grid grid-cols-2 gap-5">
            {packs?.map((pack) => {
              const diff = diffConfig[pack.difficulty || "medium"];
              return (
                <Card key={pack.id} className="card-hover border-0 shadow-sm rounded-2xl overflow-hidden">
                  <div className="p-5">
                    <div className="flex items-start justify-between mb-4">
                      <div>
                        <h3 className="font-semibold text-slate-800 text-base">{pack.title}</h3>
                        <p className="text-xs text-slate-500 mt-1">{pack.description}</p>
                      </div>
                      <span className={`px-2.5 py-1 rounded-full text-[11px] font-semibold border ${diff.bg} ${diff.text} ${diff.border}`}>{diff.label}</span>
                    </div>
                    <div className="flex items-center gap-4 text-xs text-slate-500 mb-4 bg-slate-50 rounded-lg p-3">
                      <div className="flex items-center gap-1.5">
                        <Layers className="h-3.5 w-3.5" />
                        <span>{(pack.atomIds as number[] || []).length} 个知识原子</span>
                      </div>
                      <div className="w-px h-3 bg-slate-200" />
                      <div className="flex items-center gap-1.5">
                        <Download className="h-3.5 w-3.5" />
                        <span>{pack.downloadCount || 0} 次下载</span>
                      </div>
                    </div>
                    <Button variant="outline" size="sm" className="w-full gap-1.5 rounded-xl h-9 hover:bg-emerald-50 hover:text-emerald-600 hover:border-emerald-200" onClick={() => downloadPack.mutate({ id: pack.id })}>
                      <Download className="h-4 w-4" /> 下载自学包
                    </Button>
                  </div>
                </Card>
              );
            })}
            {(!packs || packs.length === 0) && (
              <div className="col-span-2 flex flex-col items-center gap-2 text-slate-400 py-16">
                <Package className="h-12 w-12 text-slate-200" />
                <p>暂无自学包</p>
              </div>
            )}
          </div>
        </TabsContent>
      </Tabs>

      {/* ── Atom Detail Dialog (shared across tabs) ── */}
      <Dialog open={!!selectedAtom} onOpenChange={() => setSelectedAtom(null)}>
        <DialogContent className="max-w-2xl max-h-[80vh] rounded-2xl">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2.5 text-lg">
              <Layers className="h-5 w-5 text-amber-500" />
              {selectedAtom?.title}
              <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold border ${diffConfig[selectedAtom?.difficulty || "medium"].bg} ${diffConfig[selectedAtom?.difficulty || "medium"].text} ${diffConfig[selectedAtom?.difficulty || "medium"].border}`}>
                {diffConfig[selectedAtom?.difficulty || "medium"].label}
              </span>
            </DialogTitle>
          </DialogHeader>
          <ScrollArea className="max-h-[60vh]">
            <div className="space-y-5 pt-2">
              <div>
                <h4 className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2">知识内容</h4>
                <div className="bg-slate-50 rounded-xl p-4 text-sm text-slate-700 leading-relaxed whitespace-pre-wrap border border-slate-100">
                  {selectedAtom?.content}
                </div>
              </div>
              {selectedAtom?.promptTemplate && (
                <div>
                  <h4 className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2 flex items-center gap-1.5">
                    <Sparkles className="h-3.5 w-3.5 text-amber-500" />提示词模板
                  </h4>
                  <div className="bg-gradient-to-br from-amber-50 to-orange-50 border border-amber-200/60 rounded-xl p-4 font-mono text-xs whitespace-pre-wrap text-slate-700 leading-relaxed">
                    {selectedAtom.promptTemplate}
                  </div>
                </div>
              )}

              {/* Animation viewer */}
              {selectedAtom?.animationHtml && (
                <AnimationViewer
                  atomId={selectedAtom.id}
                  atomTitle={selectedAtom.title}
                  animationHtml={selectedAtom.animationHtml}
                />
              )}

              {/* Prerequisites info */}
              {selectedAtom && graphData && (() => {
                const graphAtom = graphData.atoms.find((a) => a.id === selectedAtom.id);
                const prereqs = graphAtom?.prerequisites ?? [];
                if (prereqs.length === 0) return null;
                const prereqAtoms = atoms?.filter((a) => prereqs.includes(a.id)) ?? [];
                return (
                  <div>
                    <h4 className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2 flex items-center gap-1.5">
                      <Unlock className="h-3.5 w-3.5 text-blue-500" />前置知识
                    </h4>
                    <div className="flex flex-wrap gap-2">
                      {prereqAtoms.map((pa) => {
                        const paProg = getProgress(pa.id);
                        return (
                          <span
                            key={pa.id}
                            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border ${
                              paProg.status === "completed"
                                ? "bg-emerald-50 border-emerald-200 text-emerald-700"
                                : "bg-slate-50 border-slate-200 text-slate-600"
                            }`}
                          >
                            {paProg.status === "completed" ? <CheckCircle className="h-3 w-3" /> : <Lock className="h-3 w-3" />}
                            {pa.title}
                          </span>
                        );
                      })}
                    </div>
                  </div>
                );
              })()}

              {/* Student actions */}
              {!isTeacher && selectedAtom && (
                <div className="flex gap-2.5">
                  <Button
                    onClick={() => updateProgress.mutate({ atomId: selectedAtom.id, status: "in_progress", progress: 50 }, { onSuccess: () => setSelectedAtom(null) })}
                    variant="outline"
                    className="rounded-xl gap-1.5"
                  >
                    <GraduationCap className="h-4 w-4" /> 标记学习中
                  </Button>
                  <Button
                    onClick={() => handleCompleteAtom(selectedAtom.id)}
                    className="rounded-xl gap-1.5 btn-shine"
                    style={{ background: "linear-gradient(135deg, #1a3c5a, #0d1b2a)" }}
                    disabled={completeAtom.isPending}
                  >
                    <CheckCircle className="h-4 w-4" />
                    {completeAtom.isPending ? "完成中..." : "标记已完成 (+XP)"}
                  </Button>
                </div>
              )}

              {/* Teacher: add animation */}
              {isTeacher && (
                <Button
                  variant="outline"
                  onClick={() => { setAnimForm({ atomId: selectedAtom?.id ?? 0, html: selectedAtom?.animationHtml || "" }); setShowAnimEditor(true); }}
                  className="rounded-xl gap-1.5 border-purple-200 text-purple-700 hover:bg-purple-50"
                >
                  <Film className="h-4 w-4" /> {selectedAtom?.animationHtml ? "编辑动画" : "添加动画"}
                </Button>
              )}
            </div>
          </ScrollArea>
        </DialogContent>
      </Dialog>

      {/* ── Prerequisite Manager Dialog ── */}
      <Dialog open={showPrereqManager} onOpenChange={setShowPrereqManager}>
        <DialogContent className="max-w-lg max-h-[80vh] rounded-2xl">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Settings2 className="h-5 w-5 text-purple-500" /> 管理前置关系
            </DialogTitle>
          </DialogHeader>
          <ScrollArea className="max-h-[60vh]">
            <div className="space-y-4 pt-2">
              <div>
                <label className="text-sm font-medium text-slate-700 mb-1.5 block">选择知识原子</label>
                <Select onValueChange={(v) => setPrereqForm({ ...prereqForm, atomId: Number(v), prereqIds: [] })}>
                  <SelectTrigger className="rounded-xl"><SelectValue placeholder="选择要设置前置关系的原子" /></SelectTrigger>
                  <SelectContent>
                    {atoms?.map((a) => <SelectItem key={a.id} value={String(a.id)}>{a.title}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              {prereqForm.atomId > 0 && (
                <div>
                  <label className="text-sm font-medium text-slate-700 mb-1.5 block">选择前置原子（完成这些才能解锁）</label>
                  <div className="border rounded-xl p-3 max-h-48 overflow-y-auto bg-slate-50/50">
                    {atoms?.filter((a) => a.id !== prereqForm.atomId).map((a) => (
                      <label key={a.id} className="flex items-center gap-2 py-1.5 text-sm cursor-pointer hover:bg-white rounded-lg px-2 transition-colors">
                        <input
                          type="checkbox"
                          checked={prereqForm.prereqIds.includes(a.id)}
                          onChange={(e) => {
                            if (e.target.checked) setPrereqForm({ ...prereqForm, prereqIds: [...prereqForm.prereqIds, a.id] });
                            else setPrereqForm({ ...prereqForm, prereqIds: prereqForm.prereqIds.filter((id) => id !== a.id) });
                          }}
                          className="rounded accent-purple-600"
                        />
                        <span className="truncate">{a.title}</span>
                        <span className={`text-[10px] ml-auto px-1.5 py-0.5 rounded ${diffConfig[a.difficulty || "medium"].bg} ${diffConfig[a.difficulty || "medium"].text}`}>
                          {diffConfig[a.difficulty || "medium"].label}
                        </span>
                      </label>
                    ))}
                  </div>
                </div>
              )}
              <div className="flex gap-2">
                <Button onClick={handleSavePrereqs} disabled={!prereqForm.atomId} className="rounded-xl btn-shine" style={{ background: "linear-gradient(135deg, #1a3c5a, #0d1b2a)" }}>
                  <Save className="h-4 w-4" /> 保存
                </Button>
                <Button variant="outline" onClick={() => setShowPrereqManager(false)} className="rounded-xl">取消</Button>
              </div>
            </div>
          </ScrollArea>
        </DialogContent>
      </Dialog>

      {/* ── Animation Editor Dialog ── */}
      <Dialog open={showAnimEditor} onOpenChange={setShowAnimEditor}>
        <DialogContent className="max-w-2xl max-h-[80vh] rounded-2xl">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Film className="h-5 w-5 text-purple-500" /> 编辑动画 — {atoms?.find((a) => a.id === animForm.atomId)?.title}
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4 pt-2">
            <div>
              <label className="text-sm font-medium text-slate-700 mb-1.5 block">
                HTML动画代码（自包含HTML文档，使用CSS动画）
              </label>
              <Textarea
                value={animForm.html}
                onChange={(e) => setAnimForm({ ...animForm, html: e.target.value })}
                rows={15}
                className="rounded-xl font-mono text-xs bg-slate-50 resize-none"
                placeholder={`<!DOCTYPE html>\n<html>\n<head>\n<style>\n  /* CSS animations here */\n</style>\n</head>\n<body>\n  <!-- Animation content -->\n  <script>\n    // Minimal JS\n  </script>\n</body>\n</html>`}
              />
            </div>
            {animForm.html && (
              <div className="rounded-xl overflow-hidden border border-slate-200 bg-[#0d1b2a] h-48">
                <iframe srcDoc={animForm.html} sandbox="allow-scripts" className="w-full h-full border-0" title="Animation preview" />
              </div>
            )}
            <div className="flex gap-2">
              <Button onClick={handleSaveAnimation} className="rounded-xl btn-shine" style={{ background: "linear-gradient(135deg, #1a3c5a, #0d1b2a)" }}>
                <Save className="h-4 w-4" /> 保存动画
              </Button>
              <Button variant="outline" onClick={() => setShowAnimEditor(false)} className="rounded-xl">取消</Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
