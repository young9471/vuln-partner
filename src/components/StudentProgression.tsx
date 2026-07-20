import { Card, CardContent } from "@/components/ui/card";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  Award, Star, TrendingUp, BookOpen, Target, Shield,
  Lock, ChevronRight, Trophy, Flame, Sparkles,
} from "lucide-react";

interface CategoryProgress { categoryId: number; name: string; total: number; completed: number; percentage: number }
interface Achievement { id: string; title: string; earned: boolean; icon: string }
export interface LevelInfo { level: number; xp: number; title: string; nextXp: number | null; progressToNext: number }
interface StudentProgressionProps {
  xp: number; level: LevelInfo; totalAtoms: number;
  completedCount: number; inProgressCount: number; lockedCount: number;
  categoryProgress: CategoryProgress[]; achievements: Achievement[];
}

const LEVELS = [
  { level: 1, xp: 0, title: "安全新手" }, { level: 2, xp: 100, title: "漏洞探索者" },
  { level: 3, xp: 250, title: "代码审计员" }, { level: 4, xp: 500, title: "逆向工程师" },
  { level: 5, xp: 800, title: "漏洞猎人" }, { level: 6, xp: 1200, title: "攻防专家" },
  { level: 7, xp: 1800, title: "安全架构师" }, { level: 8, xp: 2500, title: "漏洞研究员" },
  { level: 9, xp: 3500, title: "安全顾问" }, { level: 10, xp: 5000, title: "安全大师" },
];

const DOMAIN_COLORS: Record<string, string> = {
  基础知识: "#3b82f6",
  逆向工程: "#a855f7",
  漏洞利用: "#ef4444",
  安全防御: "#22c55e",
  实战应用: "#f97316",
};

const DOMAIN_ICONS: Record<string, typeof Shield> = {
  基础知识: BookOpen,
  逆向工程: Target,
  漏洞利用: Flame,
  安全防御: Shield,
  实战应用: Trophy,
};

function LevelTimeline({ currentLevel }: { currentLevel: number }) {
  return (
    <div className="flex items-center justify-between w-full mt-4 px-1">
      {LEVELS.map((l, i) => {
        const isCompleted = l.level < currentLevel;
        const isCurrent = l.level === currentLevel;
        return (
          <div key={l.level} className="flex items-center flex-1 last:flex-none">
            {/* Dot */}
            <div className="relative flex items-center justify-center">
              <div
                className={`rounded-full flex items-center justify-center transition-all ${
                  isCurrent
                    ? "w-5 h-5 ring-4 ring-amber-400/30 animate-pulse"
                    : isCompleted
                      ? "w-4 h-4"
                      : "w-4 h-4 border-2"
                }`}
                style={{
                  background: isCurrent
                    ? "linear-gradient(135deg, #e8963a, #d4802a)"
                    : isCompleted
                      ? "#22c55e"
                      : "transparent",
                  borderColor: isCompleted || isCurrent ? "transparent" : "#475569",
                }}
              >
                {isCompleted && (
                  <svg width="10" height="10" viewBox="0 0 10 10" fill="none">
                    <path d="M2 5l2.5 2.5L8 3" stroke="#fff" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                )}
                {isCurrent && <Star className="w-2.5 h-2.5 text-white fill-white" />}
              </div>
            </div>
            {/* Connector line */}
            {i < LEVELS.length - 1 && (
              <div className="flex-1 h-0.5 mx-1 rounded-full" style={{
                background: isCompleted ? "#22c55e" : "#334155",
              }} />
            )}
          </div>
        );
      })}
    </div>
  );
}

function StatItem({ icon: Icon, label, value, color }: { icon: typeof BookOpen; label: string; value: number; color: string }) {
  return (
    <div className="card-hover border-0 shadow-sm overflow-hidden relative bg-white rounded-2xl px-4 py-3 flex items-center gap-3">
      <div className="w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0" style={{ background: `${color}15` }}>
        <Icon className="w-4 h-4" style={{ color }} />
      </div>
      <div>
        <p className="text-[11px] text-slate-400 font-medium">{label}</p>
        <p className="text-lg font-bold text-slate-800 leading-tight">{value}</p>
      </div>
    </div>
  );
}

function DomainCard({ cat }: { cat: CategoryProgress }) {
  const color = DOMAIN_COLORS[cat.name] ?? "#64748b";
  const Icon = DOMAIN_ICONS[cat.name] ?? BookOpen;

  return (
    <Card className="border-0 shadow-sm rounded-2xl card-hover bg-white overflow-hidden relative">
      <CardContent className="pt-5 pb-5 px-5">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2.5">
            <div
              className="w-8 h-8 rounded-lg flex items-center justify-center"
              style={{ background: `${color}15` }}
            >
              <Icon className="w-4 h-4" style={{ color }} />
            </div>
            <span className="text-sm font-semibold text-slate-700">{cat.name}</span>
          </div>
          <span className="text-2xl font-extrabold" style={{ color }}>{cat.percentage}%</span>
        </div>

        <div className="h-2 rounded-full bg-slate-100 overflow-hidden mb-2">
          <div
            className="h-full rounded-full transition-all duration-700"
            style={{
              width: `${cat.percentage}%`,
              background: `linear-gradient(90deg, ${color}cc, ${color})`,
            }}
          />
        </div>

        <p className="text-xs text-slate-400">
          <span className="font-semibold text-slate-600">{cat.completed}</span> / {cat.total} 已完成
        </p>
      </CardContent>
    </Card>
  );
}

function AchievementBadge({ achievement }: { achievement: Achievement }) {
  const { earned, title } = achievement;
  return (
    <div className={`relative flex flex-col items-center justify-center gap-2 rounded-2xl p-4 transition-all duration-300 ${
      earned ? "card-hover bg-white shadow-sm border-0" : "bg-slate-50 border border-slate-100 opacity-60"
    }`}>
      <div className={`w-12 h-12 rounded-full flex items-center justify-center ${earned ? "" : "grayscale"}`}
        style={earned ? { background: "linear-gradient(135deg, #e8963a20, #e8963a08)", boxShadow: "0 0 16px rgba(232,150,58,0.2)" } : { background: "#e2e8f0" }}
      >
        {earned ? <Award className="w-6 h-6 text-amber-500" /> : <Lock className="w-5 h-5 text-slate-400" />}
      </div>
      <span className={`text-xs font-medium text-center leading-tight ${earned ? "text-slate-700" : "text-slate-400"}`}>{title}</span>
      {earned && <div className="absolute -top-1 -right-1"><Sparkles className="w-3.5 h-3.5 text-amber-400 animate-pulse" /></div>}
    </div>
  );
}

export default function StudentProgression({
  xp,
  level,
  totalAtoms,
  completedCount,
  inProgressCount,
  lockedCount,
  categoryProgress,
  achievements,
}: StudentProgressionProps) {
  return (
    <ScrollArea className="h-full">
      <div className="space-y-6 pb-8">
        {/* ============ HERO SECTION ============ */}
        <div
          className="rounded-2xl overflow-hidden relative"
          style={{
            background: "linear-gradient(135deg, #1a3c5a 0%, #0d1b2a 100%)",
          }}
        >
          {/* Subtle dot pattern */}
          <div
            className="absolute inset-0 opacity-[0.04]"
            style={{
              backgroundImage:
                "radial-gradient(circle at 1px 1px, rgba(255,255,255,0.8) 1px, transparent 0)",
              backgroundSize: "24px 24px",
            }}
          />

          <div className="relative px-8 py-7 flex flex-col md:flex-row items-center gap-8">
            {/* Level badge */}
            <div className="relative flex-shrink-0">
              <div className="absolute inset-0 rounded-full bg-amber-400/20 blur-xl scale-150" />
              <div
                className="relative w-[72px] h-[72px] rounded-full flex flex-col items-center justify-center ring-4 ring-amber-400/30"
                style={{
                  background: "linear-gradient(135deg, #e8963a, #d4802a)",
                }}
              >
                <span className="text-2xl font-extrabold text-white leading-none">{level.level}</span>
                <span className="text-[8px] text-white/70 uppercase tracking-widest">LV</span>
              </div>
            </div>

            {/* Info */}
            <div className="flex-1 min-w-0 text-center md:text-left">
              <div className="flex items-center justify-center md:justify-start gap-2 mb-1">
                <h2 className="text-xl font-bold text-white">{level.title}</h2>
                <ChevronRight className="w-4 h-4 text-white/30" />
                <span className="text-xs text-amber-400/80 font-medium">
                  {LEVELS[level.level]?.title ?? "满级"}
                </span>
              </div>

              {/* XP bar */}
              <div className="flex items-center gap-3 mt-3">
                <span className="text-xs text-white/50 w-14 text-right font-mono">{xp} XP</span>
                <div className="flex-1 h-2.5 rounded-full bg-white/10 overflow-hidden">
                  <div
                    className="h-full rounded-full transition-all duration-700"
                    style={{
                      width: `${level.progressToNext}%`,
                      background: "linear-gradient(90deg, #e8963a, #f0b060)",
                    }}
                  />
                </div>
                <span className="text-xs text-white/50 w-16 font-mono">
                  {level.nextXp !== null ? `${level.nextXp} XP` : "MAX"}
                </span>
              </div>

              {/* Level timeline */}
              <LevelTimeline currentLevel={level.level} />
            </div>
          </div>
        </div>

        {/* ============ STATS ROW ============ */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 animate-fade-in-up stagger-children">
          <StatItem icon={BookOpen} label="知识原子" value={totalAtoms} color="#3b82f6" />
          <StatItem icon={Target} label="已完成" value={completedCount} color="#22c55e" />
          <StatItem icon={Flame} label="进行中" value={inProgressCount} color="#f97316" />
          <StatItem icon={Lock} label="未解锁" value={lockedCount} color="#94a3b8" />
        </div>

        {/* ============ DOMAIN PROGRESS ============ */}
        <div>
          <div className="flex items-center gap-2 mb-4">
            <TrendingUp className="w-4 h-4 text-slate-400" />
            <h3 className="text-sm font-semibold text-slate-600 tracking-wide">领域进度</h3>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-4 animate-fade-in-up stagger-children">
            {categoryProgress.map((cat) => (
              <DomainCard key={cat.categoryId} cat={cat} />
            ))}
          </div>
        </div>

        {/* ============ ACHIEVEMENTS ============ */}
        <div>
          <div className="flex items-center gap-2 mb-4">
            <Trophy className="w-4 h-4 text-slate-400" />
            <h3 className="text-sm font-semibold text-slate-600 tracking-wide">学习成就</h3>
            <span className="text-xs text-slate-400 ml-1">
              {achievements.filter((a) => a.earned).length} / {achievements.length}
            </span>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3 animate-fade-in-up stagger-children">
            {achievements.map((ach) => (
              <AchievementBadge key={ach.id} achievement={ach} />
            ))}
          </div>
        </div>
      </div>
    </ScrollArea>
  );
}
