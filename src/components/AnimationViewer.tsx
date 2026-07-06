import { useState, useEffect, useCallback, useRef } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import {
  Play, Pause, SkipBack, SkipForward, RotateCcw, Maximize2, Minimize2,
  StepForward, Clock, Film, ChevronRight, CheckCircle2
} from "lucide-react";

/* ── Types ─────────────────────────────────────────────────── */

interface AnimationStep {
  title: string;
  description: string;
  html: string;
}

interface StepAnimationData {
  title: string;
  steps: AnimationStep[];
  autoPlay?: boolean;
}

interface StepAnimationViewerProps {
  atomId: number;
  atomTitle: string;
  animationHtml: string;
}

/* ── Helpers ─────────────────────────────────────────────────── */

function parseAnimation(html: string): { type: "legacy" | "step"; data: string | StepAnimationData } {
  const trimmed = html.trim();
  if (trimmed.startsWith("{")) {
    try {
      const parsed = JSON.parse(trimmed) as StepAnimationData;
      if (parsed.steps && Array.isArray(parsed.steps)) {
        return { type: "step", data: parsed };
      }
    } catch {
      // fallback to legacy
    }
  }
  return { type: "legacy", data: html };
}

/* ── Legacy Mode ───────────────────────────────────────────── */

function LegacyAnimationViewer({
  atomTitle, animationHtml, onClose
}: {
  atomTitle: string;
  animationHtml: string;
  onClose: () => void;
}) {
  const [animKey, setAnimKey] = useState(0);

  return (
    <div className="flex flex-col h-full">
      <div className="flex items-center justify-between mb-3">
        <span className="text-sm font-semibold text-slate-700 flex items-center gap-2">
          <Film className="h-4 w-4 text-purple-500" />
          {atomTitle} — 动画演示
        </span>
        <div className="flex gap-1.5">
          <Button variant="ghost" size="sm" onClick={() => setAnimKey(k => k + 1)} className="rounded-lg h-8 w-8 p-0" title="重新播放">
            <RotateCcw className="h-4 w-4" />
          </Button>
        </div>
      </div>
      <div className="flex-1 rounded-xl overflow-hidden border border-slate-200 bg-[#0d1b2a]">
        <iframe
          key={animKey}
          srcDoc={animationHtml}
          sandbox="allow-scripts"
          className="w-full h-full border-0"
          title={`${atomTitle} animation`}
        />
      </div>
    </div>
  );
}

/* ── Step Mode ─────────────────────────────────────────────── */

function StepAnimationPlayer({
  data, atomTitle, onClose
}: {
  data: StepAnimationData;
  atomTitle: string;
  onClose: () => void;
}) {
  const [currentStep, setCurrentStep] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [speed, setSpeed] = useState(1);
  const [stepKey, setStepKey] = useState(0);
  const [completedSteps, setCompletedSteps] = useState<Set<number>>(new Set());

  const totalSteps = data.steps.length;
  const step = data.steps[currentStep];

  /* Auto-play */
  useEffect(() => {
    if (!isPlaying) return;
    const timer = setTimeout(() => {
      if (currentStep < totalSteps - 1) {
        setCurrentStep(s => s + 1);
        setStepKey(k => k + 1);
      } else {
        setIsPlaying(false);
      }
    }, 4000 / speed);
    return () => clearTimeout(timer);
  }, [isPlaying, currentStep, totalSteps, speed]);

  const goToStep = useCallback((idx: number) => {
    if (idx >= 0 && idx < totalSteps) {
      setCurrentStep(idx);
      setStepKey(k => k + 1);
      setCompletedSteps(prev => {
        const next = new Set(prev);
        for (let i = 0; i <= idx; i++) next.add(i);
        return next;
      });
    }
  }, [totalSteps]);

  const prevStep = () => {
    setIsPlaying(false);
    goToStep(currentStep - 1);
  };

  const nextStep = () => {
    setIsPlaying(false);
    goToStep(currentStep + 1);
  };

  const togglePlay = () => setIsPlaying(p => !p);

  const reset = () => {
    setIsPlaying(false);
    setCurrentStep(0);
    setStepKey(k => k + 1);
    setCompletedSteps(new Set());
  };

  const progress = ((currentStep + 1) / totalSteps) * 100;

  return (
    <div className="flex flex-col h-full gap-4">
      {/* Header */}
      <div className="flex items-center justify-between shrink-0">
        <div>
          <h3 className="text-sm font-semibold text-slate-800 flex items-center gap-2">
            <Film className="h-4 w-4 text-purple-500" />
            {data.title || atomTitle}
          </h3>
          <p className="text-xs text-slate-400 mt-0.5">
            步骤 {currentStep + 1} / {totalSteps} · {step?.title}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <div className="flex items-center gap-1 bg-slate-100 rounded-lg px-2 py-1">
            <Clock className="h-3 w-3 text-slate-400" />
            {[0.5, 1, 1.5, 2].map(s => (
              <button
                key={s}
                onClick={() => setSpeed(s)}
                className={`text-[10px] font-medium px-1.5 py-0.5 rounded transition-colors ${
                  speed === s ? "bg-purple-500 text-white" : "text-slate-500 hover:text-slate-700"
                }`}
              >
                {s}x
              </button>
            ))}
          </div>
          <Button variant="ghost" size="sm" onClick={reset} className="rounded-lg h-8 w-8 p-0" title="重新开始">
            <RotateCcw className="h-4 w-4" />
          </Button>
        </div>
      </div>

      {/* Main area */}
      <div className="flex-1 flex gap-4 min-h-0">
        {/* Left: Step info */}
        <div className="w-56 shrink-0 flex flex-col gap-2">
          <div className="bg-gradient-to-br from-purple-50 to-indigo-50 rounded-xl p-4 border border-purple-100">
            <h4 className="text-xs font-semibold text-purple-700 uppercase tracking-wider mb-1">当前步骤</h4>
            <p className="text-sm font-bold text-slate-800">{step?.title}</p>
            <p className="text-xs text-slate-500 mt-1.5 leading-relaxed">{step?.description}</p>
          </div>

          <div className="flex-1 overflow-y-auto rounded-xl border border-slate-100 bg-white p-2">
            <h4 className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider mb-2 px-2">步骤导航</h4>
            <div className="space-y-1">
              {data.steps.map((s, i) => {
                const isActive = i === currentStep;
                const isDone = completedSteps.has(i) || i < currentStep;
                return (
                  <button
                    key={i}
                    onClick={() => { setIsPlaying(false); goToStep(i); }}
                    className={`w-full text-left px-3 py-2 rounded-lg text-xs transition-all flex items-center gap-2 ${
                      isActive
                        ? "bg-purple-500 text-white shadow-sm"
                        : isDone
                          ? "bg-slate-50 text-slate-600 hover:bg-slate-100"
                          : "text-slate-400 hover:bg-slate-50"
                    }`}
                  >
                    {isDone ? (
                      <CheckCircle2 className={`h-3.5 w-3.5 ${isActive ? "text-white" : "text-emerald-500"}`} />
                    ) : (
                      <div className={`h-3.5 w-3.5 rounded-full border-2 flex-shrink-0 ${isActive ? "border-white bg-white/30" : "border-slate-300"}`} />
                    )}
                    <span className="truncate">{s.title}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Right: Animation viewport */}
        <div className="flex-1 rounded-xl overflow-hidden border border-slate-200 bg-[#0a1628] relative flex flex-col">
          <div className="flex-1 relative">
            <iframe
              key={`${currentStep}-${stepKey}`}
              srcDoc={`<!DOCTYPE html>
<html>
<head>
<meta charset="UTF-8">
<style>
* { margin:0; padding:0; box-sizing:border-box; }
body { width:100%; height:100vh; overflow:hidden; background:#0a1628; font-family:system-ui,-apple-system,sans-serif; }
</style>
</head>
<body>
${step?.html || ""}
</body>
</html>`}
              sandbox="allow-scripts"
              className="w-full h-full border-0"
              title={`Step ${currentStep + 1}`}
            />
          </div>

          {/* Bottom progress */}
          <div className="px-4 py-2 bg-[#0d1b2a] border-t border-[#1E3A5F]">
            <Progress value={progress} className="h-1 bg-[#1E3A5F]" />
          </div>
        </div>
      </div>

      {/* Controls */}
      <div className="shrink-0 flex items-center justify-center gap-3">
        <Button
          variant="outline"
          size="sm"
          onClick={prevStep}
          disabled={currentStep === 0}
          className="rounded-xl gap-1 h-9 px-4"
        >
          <SkipBack className="h-4 w-4" /> 上一步
        </Button>

        <Button
          onClick={togglePlay}
          className="rounded-xl gap-1.5 h-10 px-6 btn-shine"
          style={{ background: "linear-gradient(135deg, #7c3aed, #4f46e5)" }}
        >
          {isPlaying ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
          {isPlaying ? "暂停" : "播放"}
        </Button>

        <Button
          variant="outline"
          size="sm"
          onClick={nextStep}
          disabled={currentStep === totalSteps - 1}
          className="rounded-xl gap-1 h-9 px-4"
        >
          下一步 <SkipForward className="h-4 w-4" />
        </Button>
      </div>
    </div>
  );
}

/* ── Main Export ───────────────────────────────────────────── */

export default function StepAnimationViewer({
  atomTitle, animationHtml
}: StepAnimationViewerProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const contentRef = useRef<HTMLDivElement>(null);

  const parsed = parseAnimation(animationHtml);

  const handleOpen = () => setIsOpen(true);
  const handleClose = () => {
    setIsOpen(false);
    if (document.fullscreenElement) {
      document.exitFullscreen().catch(() => {});
    }
    setIsFullscreen(false);
  };

  const toggleFullscreen = async () => {
    if (!isFullscreen) {
      try {
        const el = contentRef.current;
        if (el && el.requestFullscreen) {
          await el.requestFullscreen();
          setIsFullscreen(true);
          return;
        }
      } catch {
        // 浏览器不支持或拒绝全屏
      }
      setIsFullscreen(true); // fallback 到 CSS 放大
    } else {
      if (document.fullscreenElement) {
        await document.exitFullscreen().catch(() => {});
      }
      setIsFullscreen(false);
    }
  };

  useEffect(() => {
    const handler = () => {
      setIsFullscreen(!!document.fullscreenElement);
    };
    document.addEventListener("fullscreenchange", handler);
    return () => document.removeEventListener("fullscreenchange", handler);
  }, []);

  return (
    <>
      <Button
        variant="outline"
        onClick={handleOpen}
        className="gap-2 rounded-xl border-purple-200 text-purple-700 hover:bg-purple-50 hover:border-purple-300"
      >
        <StepForward className="h-4 w-4" />
        分步动画演示
      </Button>

      <Dialog open={isOpen} onOpenChange={handleClose}>
        <DialogContent
          className={`rounded-2xl transition-all duration-300 flex flex-col overflow-hidden p-0 gap-0 ${
            isFullscreen || parsed.type === "step"
              ? "max-w-[95vw] w-[95vw] h-[92vh] sm:max-w-[95vw]"
              : "max-w-3xl h-[70vh] sm:max-w-3xl"
          }`}
        >
          <DialogHeader className="shrink-0 px-6 pt-6 pb-2">
            <DialogTitle className="flex items-center justify-between">
              <span className="flex items-center gap-2">
                <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-purple-500 to-purple-600 flex items-center justify-center">
                  <Film className="h-3.5 w-3.5 text-white" />
                </div>
                {atomTitle} — 动画演示
              </span>
              <Button
                variant="ghost"
                size="sm"
                onClick={toggleFullscreen}
                className="rounded-lg h-8 w-8 p-0"
              >
                {isFullscreen ? <Minimize2 className="h-4 w-4" /> : <Maximize2 className="h-4 w-4" />}
              </Button>
            </DialogTitle>
          </DialogHeader>

          <div ref={contentRef} className="flex-1 min-h-0 overflow-hidden px-6 pb-6">
            {parsed.type === "step" ? (
              <StepAnimationPlayer
                data={parsed.data as StepAnimationData}
                atomTitle={atomTitle}
                onClose={handleClose}
              />
            ) : (
              <LegacyAnimationViewer
                atomTitle={atomTitle}
                animationHtml={parsed.data as string}
                onClose={handleClose}
              />
            )}
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
