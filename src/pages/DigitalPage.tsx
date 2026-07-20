import { useState, useRef, useEffect, useCallback } from "react";
import { trpc } from "@/providers/trpc";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Badge } from "@/components/ui/badge";
import {
  Brain, Send, User, Bot, Plus, X, Activity, Trash2,
} from "lucide-react";
import type { inferRouterOutputs } from "@trpc/server";
import type { AppRouter } from "../../api/router";

type RouterOutputs = inferRouterOutputs<AppRouter>;
type ChatDetailData = NonNullable<RouterOutputs["digital"]["chatDetail"]>;

/** digitalChats.messages JSON 列中的单条消息 */
interface ChatMsg {
  role: string;
  content: string;
  timestamp?: string;
}

/* ────────────────────────────
   Types & Roles
   ──────────────────────────── */
interface Role {
  id: string;
  label: string;
  shortLabel: string;
  icon: React.ElementType;
  desc: string;
  detail: string;
  angle: number;
  color: string;
  glow: string;
}

// 各角色的破冰引导语
const ROLE_SUGGESTIONS: Record<string, string[]> = {
  pre_actor: ["带我预演一遍实验流程", "这个实验最容易踩哪些坑？", "帮我列一下自检检查点"],
  virtual_classmate: ["咱们聊聊今天学的内容吧", "我有个观点想听听你的看法", "这个地方我没太想明白"],
  layered_mentor: ["评估一下我现在的水平", "给我一点下一步的提示", "这道题卡住了，指点一下方向"],
  defense_judge: ["开始模拟答辩提问吧", "帮我审查这份漏洞报告", "我的证据链有什么漏洞？"],
  question_assistant: ["围绕栈溢出道几道题", "出一道中等难度的变式题", "帮我出一份单元测验"],
  range_officer: ["给我一个入门靶场挑战", "提高一点难度试试", "这关过不去，给个提示"],
};

const ROLES: Role[] = [
  { id: "pre_actor", label: "预演员", shortLabel: "预演", icon: Brain, desc: "课前实验排练与瓶颈预测", detail: "在正式实验前，数字人模拟完整实验流程，提前暴露潜在瓶颈与操作误区，帮助学生建立正确的实验预期。", angle: 270, color: "#00f0ff", glow: "rgba(0,240,255,0.4)" },
  { id: "virtual_classmate", label: "虚拟同学", shortLabel: "同伴", icon: User, desc: "课中陪伴分析与讨论", detail: "以同伴身份参与课堂讨论，提出质疑、补充视角，营造协作式学习氛围，激发深度思考。", angle: 330, color: "#4d9fff", glow: "rgba(77,159,255,0.4)" },
  { id: "layered_mentor", label: "分层导师", shortLabel: "导师", icon: Brain, desc: "基于技能水平的个性化分层提示", detail: "根据学生当前能力画像，动态调整提示深度：初学者获得框架引导，进阶者获得关键节点提醒。", angle: 30, color: "#a855f7", glow: "rgba(168,85,247,0.4)" },
  { id: "defense_judge", label: "答辩评委", shortLabel: "评委", icon: Brain, desc: "漏洞报告证据链质询", detail: "模拟真实答辩场景，对漏洞报告的证据链、逻辑闭环、复现可行性进行严格质询与评分。", angle: 90, color: "#f59e0b", glow: "rgba(245,158,11,0.4)" },
  { id: "question_assistant", label: "出题助手", shortLabel: "出题", icon: Brain, desc: "变式题目生成", detail: "基于核心知识点自动生成变式题目，覆盖不同难度梯度与考查角度，实现精准强化训练。", angle: 150, color: "#22c55e", glow: "rgba(34,197,94,0.4)" },
  { id: "range_officer", label: "靶场挑战官", shortLabel: "挑战", icon: Brain, desc: "靶场难度动态调控", detail: "实时监控靶场表现，动态调整漏洞复杂度、环境干扰项与解题时限，维持最佳挑战区间。", angle: 210, color: "#ef4444", glow: "rgba(239,68,68,0.4)" },
];

/* ────────────────────────────
   Electric Particle Background
   ──────────────────────────── */
function ElectricBackground() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let w = 0, h = 0;
    const resize = () => {
      const parent = canvas.parentElement;
      if (!parent) return;
      w = parent.clientWidth;
      h = parent.clientHeight;
      canvas.width = w * (window.devicePixelRatio || 1);
      canvas.height = h * (window.devicePixelRatio || 1);
      ctx.scale(window.devicePixelRatio || 1, window.devicePixelRatio || 1);
    };
    resize();
    window.addEventListener("resize", resize);

    interface P { x: number; y: number; vx: number; vy: number; size: number; alpha: number; color: string; pulse: number; }
    const particles: P[] = [];
    const colors = ["#00f0ff", "#4d9fff", "#a855f7", "#00f0ff88"];
    for (let i = 0; i < 90; i++) {
      particles.push({
        x: Math.random() * w,
        y: Math.random() * h,
        vx: (Math.random() - 0.5) * 0.7,
        vy: (Math.random() - 0.5) * 0.7,
        size: Math.random() * 2 + 0.5,
        alpha: Math.random() * 0.6 + 0.2,
        color: colors[Math.floor(Math.random() * colors.length)],
        pulse: Math.random() * Math.PI * 2,
      });
    }

    let anim = 0;
    const draw = () => {
      ctx.clearRect(0, 0, w, h);
      ctx.strokeStyle = "rgba(0,240,255,0.03)";
      ctx.lineWidth = 1;
      const gs = 60;
      for (let x = 0; x < w; x += gs) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, h); ctx.stroke(); }
      for (let y = 0; y < h; y += gs) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke(); }

      particles.forEach((p) => {
        p.x += p.vx; p.y += p.vy; p.pulse += 0.03;
        if (p.x < 0 || p.x > w) p.vx *= -1;
        if (p.y < 0 || p.y > h) p.vy *= -1;
        const a = p.alpha * (0.6 + 0.4 * Math.sin(p.pulse));
        ctx.save();
        ctx.globalAlpha = a;
        ctx.fillStyle = p.color.startsWith("#") ? p.color.slice(0, 7) : p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      });

      for (let i = 0; i < particles.length; i++) {
        for (let j = i + 1; j < particles.length; j++) {
          const dx = particles[i].x - particles[j].x;
          const dy = particles[i].y - particles[j].y;
          const dist = Math.sqrt(dx * dx + dy * dy);
          if (dist < 120) {
            ctx.save();
            ctx.globalAlpha = 0.04 * (1 - dist / 120);
            ctx.strokeStyle = "#00f0ff";
            ctx.lineWidth = 0.6;
            ctx.beginPath();
            ctx.moveTo(particles[i].x, particles[i].y);
            ctx.lineTo(particles[j].x, particles[j].y);
            ctx.stroke();
            ctx.restore();
          }
        }
      }

      anim = requestAnimationFrame(draw);
    };
    anim = requestAnimationFrame(draw);
    return () => { cancelAnimationFrame(anim); window.removeEventListener("resize", resize); };
  }, []);

  return <canvas ref={canvasRef} className="absolute inset-0 w-full h-full pointer-events-none" />;
}

/* ────────────────────────────
   Robot Avatar (Canvas 2D)
   ──────────────────────────── */
function RobotAvatar({ activeRole }: { activeRole: string | null }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const role = ROLES.find((r) => r.id === activeRole);
  const accent = role?.color ?? "#00f0ff";

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const size = 200;
    const dpr = window.devicePixelRatio || 1;
    canvas.width = size * dpr;
    canvas.height = size * dpr;
    ctx.scale(dpr, dpr);

    let anim = 0;
    let time = 0;

    const draw = () => {
      ctx.clearRect(0, 0, size, size);
      time += 0.05;
      const cx = size / 2;
      const cy = size / 2;

      // Outer rotating ring
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(time * 0.3);
      ctx.beginPath();
      ctx.arc(0, 0, 95, 0, Math.PI * 2);
      ctx.strokeStyle = accent + "15";
      ctx.lineWidth = 1;
      ctx.stroke();
      // Ring segments
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2 + time * 0.5;
        ctx.beginPath();
        ctx.arc(0, 0, 95, a, a + 0.3);
        ctx.strokeStyle = accent + "30";
        ctx.lineWidth = 2;
        ctx.stroke();
      }
      ctx.restore();

      // Inner dashed ring (reverse)
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(-time * 0.2);
      ctx.beginPath();
      ctx.setLineDash([6, 12]);
      ctx.arc(0, 0, 80, 0, Math.PI * 2);
      ctx.strokeStyle = accent + "20";
      ctx.lineWidth = 1;
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();

      // Glow pulses
      const pulse1 = 0.5 + 0.5 * Math.sin(time * 2);
      const pulse2 = 0.5 + 0.5 * Math.sin(time * 1.5 + 1);
      ctx.save();
      ctx.globalAlpha = pulse1 * 0.15;
      ctx.beginPath();
      ctx.arc(cx, cy, 70, 0, Math.PI * 2);
      ctx.fillStyle = accent;
      ctx.fill();
      ctx.restore();

      ctx.save();
      ctx.globalAlpha = pulse2 * 0.1;
      ctx.beginPath();
      ctx.arc(cx, cy, 55, 0, Math.PI * 2);
      ctx.fillStyle = accent;
      ctx.fill();
      ctx.restore();

      // Robot head
      const headW = 56, headH = 48;
      const headX = cx - headW / 2, headY = cy - headH / 2 - 8;

      // Head glow
      ctx.save();
      ctx.shadowBlur = 20;
      ctx.shadowColor = accent + "60";
      ctx.fillStyle = "#0a1628";
      ctx.strokeStyle = accent;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(headX, headY, headW, headH, 8);
      ctx.fill();
      ctx.stroke();
      ctx.restore();

      // Head fill
      ctx.fillStyle = "#0a1628";
      ctx.strokeStyle = accent;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(headX, headY, headW, headH, 8);
      ctx.fill();
      ctx.stroke();

      // Eyes
      const eyeW = 14, eyeH = 8;
      const eyeY = headY + 18;
      const eyeLeftX = cx - 16;
      const eyeRightX = cx + 2;
      const eyeGlow = 0.7 + 0.3 * Math.sin(time * 3);

      // Left eye
      ctx.save();
      ctx.globalAlpha = eyeGlow;
      ctx.shadowBlur = 12;
      ctx.shadowColor = accent;
      ctx.fillStyle = accent;
      ctx.beginPath();
      ctx.roundRect(eyeLeftX, eyeY, eyeW, eyeH, 3);
      ctx.fill();
      ctx.restore();

      // Right eye
      ctx.save();
      ctx.globalAlpha = eyeGlow;
      ctx.shadowBlur = 12;
      ctx.shadowColor = accent;
      ctx.fillStyle = accent;
      ctx.beginPath();
      ctx.roundRect(eyeRightX, eyeY, eyeW, eyeH, 3);
      ctx.fill();
      ctx.restore();

      // Mouth (thin line)
      ctx.strokeStyle = accent + "80";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(cx - 8, headY + 34);
      ctx.lineTo(cx + 8, headY + 34);
      ctx.stroke();

      // Antenna
      ctx.strokeStyle = accent + "60";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(cx, headY);
      ctx.lineTo(cx, headY - 12);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(cx, headY - 14, 3, 0, Math.PI * 2);
      ctx.fillStyle = accent;
      ctx.fill();
      // Antenna blink
      ctx.save();
      ctx.globalAlpha = 0.5 + 0.5 * Math.sin(time * 4);
      ctx.beginPath();
      ctx.arc(cx, headY - 14, 5, 0, Math.PI * 2);
      ctx.fillStyle = accent + "40";
      ctx.fill();
      ctx.restore();

      // Body / neck
      ctx.strokeStyle = accent + "40";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(cx - 12, headY + headH);
      ctx.lineTo(cx - 16, headY + headH + 18);
      ctx.lineTo(cx + 16, headY + headH + 18);
      ctx.lineTo(cx + 12, headY + headH);
      ctx.closePath();
      ctx.stroke();
      ctx.fillStyle = accent + "08";
      ctx.fill();

      // Chest circuit
      for (let i = 0; i < 3; i++) {
        const cy_circuit = headY + headH + 22 + i * 5;
        ctx.strokeStyle = accent + (30 + i * 10).toString(16);
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(cx - 10, cy_circuit);
        ctx.lineTo(cx + 10, cy_circuit);
        ctx.stroke();
      }

      // Orbiting sparks
      const sparkAngle1 = time * 2;
      const sparkAngle2 = -time * 1.5 + Math.PI;
      ctx.save();
      ctx.globalAlpha = 0.8;
      ctx.fillStyle = accent;
      ctx.beginPath();
      ctx.arc(cx + Math.cos(sparkAngle1) * 95, cy + Math.sin(sparkAngle1) * 95, 2, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      ctx.save();
      ctx.globalAlpha = 0.6;
      ctx.fillStyle = accent;
      ctx.beginPath();
      ctx.arc(cx + Math.cos(sparkAngle2) * 85, cy + Math.sin(sparkAngle2) * 85, 1.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // Status text
      if (activeRole) {
        ctx.font = "bold 11px monospace";
        ctx.textAlign = "center";
        ctx.fillStyle = accent + "cc";
        ctx.fillText(`SYSTEM ONLINE // ${role?.shortLabel.toUpperCase()}`, cx, size - 12);
      } else {
        ctx.font = "11px monospace";
        ctx.textAlign = "center";
        ctx.fillStyle = accent + "80";
        ctx.fillText("SELECT A DIGITAL HUMAN", cx, size - 12);
      }

      anim = requestAnimationFrame(draw);
    };
    anim = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(anim);
  }, [activeRole, accent, role?.shortLabel]);

  return <canvas ref={canvasRef} style={{ width: 200, height: 200 }} />;
}

/* ────────────────────────────
   Electric Connection Lines (Canvas)
   ──────────────────────────── */
function ElectricConnections({ activeRoleId }: { activeRoleId: string | null }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const resize = () => {
      const dpr = window.devicePixelRatio || 1;
      canvas.width = container.offsetWidth * dpr;
      canvas.height = container.offsetHeight * dpr;
      ctx.scale(dpr, dpr);
    };
    resize();
    window.addEventListener("resize", resize);

    const centerX = container.offsetWidth / 2;
    const centerY = container.offsetHeight / 2;
    const radius = 260;

    let time = 0;
    let anim = 0;

    const draw = () => {
      const w = container.offsetWidth;
      const h = container.offsetHeight;
      ctx.clearRect(0, 0, w, h);
      time += 0.05;

      ROLES.forEach((role) => {
        const angle = (role.angle * Math.PI) / 180;
        const x1 = centerX + Math.cos(angle) * radius;
        const y1 = centerY + Math.sin(angle) * radius;
        const isActive = activeRoleId === role.id;

        // Electric line with jagged segments
        const segments = 12;
        const dx = (centerX - x1) / segments;
        const dy = (centerY - y1) / segments;

        ctx.beginPath();
        ctx.moveTo(x1, y1);
        for (let i = 1; i < segments; i++) {
          const px = x1 + dx * i;
          const py = y1 + dy * i;
          const jitter = isActive ? 4 : 1.5;
          const jx = px + (Math.random() - 0.5) * jitter * (1 - i / segments);
          const jy = py + (Math.random() - 0.5) * jitter * (1 - i / segments);
          ctx.lineTo(jx, jy);
        }
        ctx.lineTo(centerX, centerY);

        ctx.strokeStyle = role.color;
        ctx.lineWidth = isActive ? 2 : 1;
        ctx.globalAlpha = isActive ? 0.6 + 0.2 * Math.sin(time * 3) : 0.08;
        ctx.setLineDash(isActive ? [4, 4] : [2, 8]);
        ctx.lineDashOffset = isActive ? -time * 8 : -time * 2;
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.globalAlpha = 1;

        // Flowing particles on active line
        if (isActive) {
          const particleCount = 5;
          for (let i = 0; i < particleCount; i++) {
            const t = ((time * 0.5 + i / particleCount) % 1);
            const px = x1 + (centerX - x1) * t;
            const py = y1 + (centerY - y1) * t;
            ctx.beginPath();
            ctx.arc(px, py, 2 + Math.sin(time * 5 + i) * 1, 0, Math.PI * 2);
            ctx.fillStyle = role.color;
            ctx.globalAlpha = 0.8 - t * 0.4;
            ctx.fill();
            ctx.globalAlpha = 1;
          }
        }
      });

      anim = requestAnimationFrame(draw);
    };
    anim = requestAnimationFrame(draw);
    return () => { cancelAnimationFrame(anim); window.removeEventListener("resize", resize); };
  }, [activeRoleId]);

  return (
    <div ref={containerRef} className="absolute inset-0 pointer-events-none">
      <canvas ref={canvasRef} className="absolute inset-0 w-full h-full" />
    </div>
  );
}

/* ────────────────────────────
   Orbital Role Button
   ──────────────────────────── */
function OrbitalButton({ role, onClick, isActive }: { role: Role; onClick: () => void; isActive: boolean }) {
  const radius = 260;
  const angleRad = (role.angle * Math.PI) / 180;
  const x = Math.cos(angleRad) * radius;
  const y = Math.sin(angleRad) * radius;

  return (
    <button
      onClick={onClick}
      className="absolute top-1/2 left-1/2 group transition-all duration-500 ease-out"
      style={{
        transform: `translate(calc(-50% + ${x}px), calc(-50% + ${y}px))`,
        zIndex: isActive ? 30 : 20,
      }}
    >
      <div className={`relative flex flex-col items-center gap-2 transition-all duration-300 ${isActive ? "scale-110" : "scale-100 group-hover:scale-105"}`}>
        <div className="absolute inset-0 rounded-2xl blur-xl transition-opacity duration-500" style={{ background: role.glow, opacity: isActive ? 0.6 : 0 }} />
        <div
          className={`relative w-16 h-16 rounded-2xl flex items-center justify-center border transition-all duration-300 ${
            isActive ? "border-opacity-100 shadow-lg" : "border-opacity-40 group-hover:border-opacity-80 group-hover:shadow-md"
          }`}
          style={{
            background: isActive ? `${role.color}15` : "rgba(10,15,26,0.85)",
            borderColor: role.color,
            boxShadow: isActive ? `0 0 20px ${role.glow}, 0 0 40px ${role.glow}` : undefined,
            backdropFilter: "blur(12px)",
          }}
        >
          <role.icon className="w-7 h-7 transition-colors duration-300" style={{ color: isActive ? role.color : `${role.color}aa` }} />
          <div className="absolute top-0 left-0 w-2 h-2 border-t border-l rounded-tl-lg" style={{ borderColor: role.color }} />
          <div className="absolute bottom-0 right-0 w-2 h-2 border-b border-r rounded-br-lg" style={{ borderColor: role.color }} />
          {isActive && <div className="absolute inset-0 rounded-2xl border border-white/20 animate-ping" />}
        </div>
        <span className="text-xs font-medium tracking-wide whitespace-nowrap transition-colors duration-300" style={{ color: isActive ? role.color : "#8899aa" }}>
          {role.label}
        </span>
      </div>
    </button>
  );
}

/* ────────────────────────────
   Chat Interface
   ──────────────────────────── */
function ChatInterface({ role, onBack }: { role: Role; onBack: () => void }) {
  const utils = trpc.useUtils();
  const { data: myChats, refetch: refetchChats } = trpc.digital.myChats.useQuery();
  const createChat = trpc.digital.createChat.useMutation({ onSuccess: () => refetchChats() });
  const sendMessage = trpc.digital.sendMessage.useMutation();
  const deleteChat = trpc.digital.deleteChat.useMutation({
    onSuccess: () => {
      refetchChats();
    },
  });

  const [activeChat, setActiveChat] = useState<ChatDetailData | null>(null);
  const [messageInput, setMessageInput] = useState("");
  const [isAiTyping, setIsAiTyping] = useState(false);
  // 两步删除确认（不用 window.confirm，iframe 沙箱环境下会被静默拦截）
  const [confirmDeleteId, setConfirmDeleteId] = useState<number | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = useCallback(() => messagesEndRef.current?.scrollIntoView({ behavior: "smooth" }), []);
  useEffect(() => { scrollToBottom(); }, [activeChat?.messages, isAiTyping, scrollToBottom]);

  // 确认态 3 秒未操作自动复位
  useEffect(() => {
    if (confirmDeleteId === null) return;
    const t = setTimeout(() => setConfirmDeleteId(null), 3000);
    return () => clearTimeout(t);
  }, [confirmDeleteId]);

  // 进入角色：优先打开该角色最近的会话，没有才新建（避免每次进入都产生空会话）
  useEffect(() => {
    if (activeChat || myChats === undefined) return;
    const existing = myChats.filter((c) => c.sessionType === role.id);
    if (existing.length > 0) {
      utils.digital.chatDetail.fetch({ id: existing[0].id }).then((detail) => {
        if (detail) setActiveChat(detail);
      });
    } else {
      handleNewChat();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [role.id, myChats]);

  const handleSend = async () => {
    if (!messageInput.trim() || !activeChat) return;
    const chatId = activeChat.id;
    const userMsg = messageInput;
    setMessageInput("");
    setIsAiTyping(true);
    const updatedMessages = [...(activeChat.messages as ChatMsg[]), { role: "user", content: userMsg, timestamp: new Date().toISOString() }];
    setActiveChat({ ...activeChat, messages: updatedMessages });
    try {
      await sendMessage.mutateAsync({ chatId, message: userMsg });
      const detail = await utils.digital.chatDetail.fetch({ id: chatId });
      if (detail) setActiveChat(detail);
    } finally { setIsAiTyping(false); }
  };

  const handleNewChat = async () => {
    const result = await createChat.mutateAsync({ sessionType: role.id as "pre_actor" | "virtual_classmate" | "layered_mentor" | "defense_judge" | "question_assistant" | "range_officer", title: role.label });
    if (result.id) {
      const detail = await utils.digital.chatDetail.fetch({ id: result.id });
      if (detail) setActiveChat(detail);
      refetchChats();
    }
  };

  const handleDeleteChat = async (chatId: number) => {
    // 第一次点击进入确认态，3 秒内再次点击才真正删除
    if (confirmDeleteId !== chatId) {
      setConfirmDeleteId(chatId);
      return;
    }
    setConfirmDeleteId(null);
    await deleteChat.mutateAsync({ id: chatId });
    if (activeChat?.id === chatId) {
      setActiveChat(null);
    }
  };

  const roleChats = myChats?.filter((c) => c.sessionType === role.id) ?? [];

  return (
    <div className="absolute inset-0 z-40 flex flex-col animate-fade-in-up">
      <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={onBack} />
      <div className="relative flex-1 flex m-4 rounded-2xl border overflow-hidden" style={{ borderColor: `${role.color}30`, background: "rgba(10,15,26,0.97)" }}>
        {/* Chat sidebar */}
        <div className="w-64 border-r flex flex-col" style={{ borderColor: `${role.color}15` }}>
          <div className="p-4 border-b flex items-center justify-between" style={{ borderColor: `${role.color}15` }}>
            <span className="text-xs font-mono tracking-wider" style={{ color: `${role.color}aa` }}>{role.label.toUpperCase()}</span>
            <button onClick={onBack} className="text-slate-500 hover:text-white"><X className="w-4 h-4" /></button>
          </div>
          <div className="p-3">
            <Button onClick={handleNewChat} className="w-full h-9 gap-1 text-xs" style={{ background: `${role.color}20`, color: role.color, borderColor: `${role.color}40` }} variant="outline">
              <Plus className="w-3.5 h-3.5" /> 新会话
            </Button>
          </div>
          <ScrollArea className="flex-1">
            <div className="p-2 space-y-1">
              {roleChats.map((chat) => {
                const msgs = (chat.messages as ChatMsg[]) || [];
                const lastMsg = msgs.length > 0 ? msgs[msgs.length - 1] : null;
                const isActive = activeChat?.id === chat.id;
                return (
                  <div key={chat.id} className={`group flex items-center gap-1 p-2.5 rounded-xl text-xs transition-all border ${isActive ? "border-opacity-100" : "border-transparent hover:border-slate-700"}`} style={isActive ? { borderColor: `${role.color}40`, background: `${role.color}08` } : {}}>
                    <button onClick={() => setActiveChat(chat)} className="flex-1 text-left min-w-0">
                      <div className="font-medium text-slate-300 truncate">{chat.title}</div>
                      <div className="text-[10px] text-slate-500 mt-1 truncate">{lastMsg ? lastMsg.content.slice(0, 30) + "..." : "新会话"}</div>
                    </button>
                    <button
                      onClick={(e) => { e.stopPropagation(); handleDeleteChat(chat.id); }}
                      className={`p-1 rounded-md flex-shrink-0 transition-colors ${confirmDeleteId === chat.id ? "bg-red-500/25 text-red-300" : "hover:bg-red-500/20 hover:text-red-400 text-slate-500"}`}
                      title={confirmDeleteId === chat.id ? "再次点击确认删除" : "删除会话"}
                    >
                      {confirmDeleteId === chat.id
                        ? <span className="block text-[10px] font-medium px-0.5 leading-4">确认</span>
                        : <Trash2 className="w-3.5 h-3.5" />}
                    </button>
                  </div>
                );
              })}
              {roleChats.length === 0 && <div className="text-center text-slate-600 text-xs py-8">暂无会话</div>}
            </div>
          </ScrollArea>
        </div>

        {/* Chat main */}
        <div className="flex-1 flex flex-col">
          {activeChat ? (
            <>
              <div className="p-4 border-b flex items-center gap-3" style={{ borderColor: `${role.color}15` }}>
                <div className="w-8 h-8 rounded-lg flex items-center justify-center" style={{ background: `${role.color}15`, border: `1px solid ${role.color}40` }}>
                  <role.icon className="w-4 h-4" style={{ color: role.color }} />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="text-sm font-medium text-white">{activeChat.title}</div>
                  <Badge className="text-[10px] border-0 mt-0.5" style={{ background: `${role.color}20`, color: role.color }}>{role.label}</Badge>
                </div>
                <button
                  onClick={() => handleDeleteChat(activeChat.id)}
                  className={`p-1.5 rounded-md flex-shrink-0 transition-colors ${confirmDeleteId === activeChat.id ? "bg-red-500/25 text-red-300" : "hover:bg-red-500/20 hover:text-red-400 text-slate-500"}`}
                  title={confirmDeleteId === activeChat.id ? "再次点击确认删除" : "删除当前会话"}
                >
                  {confirmDeleteId === activeChat.id
                    ? <span className="block text-[10px] font-medium px-0.5 leading-4">确认</span>
                    : <Trash2 className="w-4 h-4" />}
                </button>
              </div>
              <div className="flex-1 overflow-y-auto p-4 min-h-0">
                {/* min-h-full + justify-end：短对话锚定在输入框上方（聊天应用惯例），长对话正常滚动 */}
                <div className="min-h-full flex flex-col justify-end">
                <div className="space-y-3">
                  {((activeChat.messages as ChatMsg[]) ?? []).length === 0 && (
                    <div className="flex flex-col items-center justify-center py-10 gap-4">
                      <div className="w-14 h-14 rounded-2xl flex items-center justify-center border" style={{ borderColor: `${role.color}40`, background: `${role.color}10`, boxShadow: `0 0 24px ${role.color}20` }}>
                        <role.icon className="w-7 h-7" style={{ color: role.color }} />
                      </div>
                      <div className="text-center max-w-sm">
                        <p className="text-sm text-slate-300 font-medium">你好，我是{role.label}</p>
                        <p className="text-xs text-slate-500 mt-1.5 leading-relaxed">{role.desc}，随时开始。
                        </p>
                      </div>
                      <div className="flex flex-wrap justify-center gap-2 max-w-md">
                        {(ROLE_SUGGESTIONS[role.id] || ["帮我梳理今天的学习目标", "讲解一个核心概念", "出一道练习题考考我"]).map((s: string) => (
                          <button
                            key={s}
                            onClick={() => setMessageInput(s)}
                            className="px-3 py-1.5 rounded-full text-xs border transition-colors hover:bg-white/10"
                            style={{ borderColor: `${role.color}35`, color: `${role.color}CC`, background: `${role.color}0A` }}
                          >
                            {s}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                  {(activeChat.messages as ChatMsg[])?.map((msg, i: number) => (
                    <div key={i} className={`flex gap-2.5 ${msg.role === "user" ? "justify-end" : "justify-start"}`}>
                      {msg.role === "assistant" && (
                        <div className="w-7 h-7 rounded-full flex items-center justify-center flex-shrink-0" style={{ background: `${role.color}15`, border: `1px solid ${role.color}30` }}>
                          <Bot className="w-3.5 h-3.5" style={{ color: role.color }} />
                        </div>
                      )}
                      <div className={`max-w-[70%] rounded-xl px-3.5 py-2.5 text-sm leading-relaxed ${msg.role === "user" ? "text-white" : "text-slate-300 border"}`} style={msg.role === "user" ? { background: `linear-gradient(135deg, ${role.color}30, ${role.color}10)` } : { background: "rgba(30,35,50,0.6)", borderColor: "rgba(100,110,130,0.2)" }}>
                        <p className="whitespace-pre-wrap">{msg.content}</p>
                        <p className={`text-[10px] mt-1 ${msg.role === "user" ? "text-white/40" : "text-slate-500"}`}>{msg.timestamp ? new Date(msg.timestamp).toLocaleTimeString("zh-CN") : ""}</p>
                      </div>
                      {msg.role === "user" && (
                        <div className="w-7 h-7 rounded-full bg-gradient-to-br from-amber-400 to-amber-500 flex items-center justify-center flex-shrink-0">
                          <User className="w-3.5 h-3.5 text-white" />
                        </div>
                      )}
                    </div>
                  ))}
                  {isAiTyping && (
                    <div className="flex gap-2.5">
                      <div className="w-7 h-7 rounded-full flex items-center justify-center" style={{ background: `${role.color}15`, border: `1px solid ${role.color}30` }}>
                        <Bot className="w-3.5 h-3.5 animate-pulse" style={{ color: role.color }} />
                      </div>
                      <div className="rounded-xl px-3.5 py-2.5 border" style={{ background: "rgba(30,35,50,0.6)", borderColor: "rgba(100,110,130,0.2)" }}>
                        <div className="flex gap-1">
                          <div className="w-1.5 h-1.5 rounded-full bg-slate-500 animate-bounce" />
                          <div className="w-1.5 h-1.5 rounded-full bg-slate-500 animate-bounce" style={{ animationDelay: "0.15s" }} />
                          <div className="w-1.5 h-1.5 rounded-full bg-slate-500 animate-bounce" style={{ animationDelay: "0.3s" }} />
                        </div>
                      </div>
                    </div>
                  )}
                  <div ref={messagesEndRef} />
                </div>
                </div>
              </div>
              <div className="p-3 border-t flex gap-2" style={{ borderColor: `${role.color}15` }}>
                <Input placeholder={`与 ${role.label} 对话...`} value={messageInput} onChange={(e) => setMessageInput(e.target.value)} onKeyDown={(e) => e.key === "Enter" && handleSend()} className="flex-1 rounded-lg h-10 bg-white/5 border-slate-700 text-white placeholder:text-slate-500 focus-visible:ring-0 focus-visible:ring-offset-0" />
                <Button onClick={handleSend} disabled={!messageInput.trim() || isAiTyping} className="rounded-lg h-10 w-10 p-0" style={{ background: `${role.color}25`, color: role.color }}>
                  <Send className="w-4 h-4" />
                </Button>
              </div>
            </>
          ) : (
            <div className="flex-1 flex flex-col items-center justify-center gap-4 text-slate-500">
              <div className="w-16 h-16 rounded-2xl flex items-center justify-center border" style={{ borderColor: `${role.color}30`, background: `${role.color}08` }}>
                <role.icon className="w-8 h-8" style={{ color: `${role.color}60` }} />
              </div>
              <div className="text-center">
                <p className="text-sm text-slate-400">正在创建新会话...</p>
                <p className="text-xs text-slate-600 mt-1">{role.label} 将陪伴你的学习之旅</p>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

/* ────────────────────────────
   Main Page
   ──────────────────────────── */
export default function DigitalPage() {
  const [activeRoleId, setActiveRoleId] = useState<string | null>(null);
  const [chatRoleId, setChatRoleId] = useState<string | null>(null);

  const chatRole = ROLES.find((r) => r.id === chatRoleId) || null;

  // Click role → directly open chat
  const handleRoleClick = (roleId: string) => {
    setActiveRoleId(roleId);
    setChatRoleId(roleId);
  };

  return (
    <div className="relative min-h-[calc(100vh-68px)] overflow-hidden" style={{ background: "#0a0f1a" }}>
      <ElectricBackground />
      <div className="absolute inset-0 pointer-events-none" style={{ background: "radial-gradient(ellipse at center, transparent 0%, #0a0f1a 80%)" }} />

      <div className="relative z-10 flex flex-col items-center py-8 px-4">
        {/* Header */}
        <div className="relative text-center mb-6">
          <div className="flex items-center justify-center gap-3 mb-2">
            <div className="w-10 h-10 rounded-xl flex items-center justify-center border border-cyan-400/30 bg-cyan-400/10 animate-pulse">
              <Brain className="w-5 h-5 text-cyan-400" />
            </div>
            <h1 className="text-2xl font-bold text-white tracking-wider relative">
              漏洞伴学数字人
              <span className="absolute -inset-1 text-cyan-400/20 animate-pulse blur-sm">漏洞伴学数字人</span>
            </h1>
          </div>
          <p className="text-xs font-mono text-slate-500 tracking-widest">VULN COMPANION DIGITAL HUMAN // AI-POWERED CYBERSECURITY TUTORING</p>
          <div className="absolute left-1/2 -translate-x-1/2 top-full mt-2 w-64 h-px bg-gradient-to-r from-transparent via-cyan-400/30 to-transparent" />
        </div>

        {/* Central orbital system */}
        <div className="relative w-[700px] h-[580px] mt-4 flex-shrink-0">
          {/* Orbital rings */}
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[520px] h-[520px] rounded-full border border-cyan-400/5" />
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[420px] h-[420px] rounded-full border border-cyan-400/8 animate-[spin_30s_linear_infinite]" style={{ borderStyle: "dashed" }} />

          {/* Electric connections */}
          <ElectricConnections activeRoleId={activeRoleId} />

          {/* Center robot avatar */}
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 z-10">
            <RobotAvatar activeRole={activeRoleId} />
          </div>

          {/* Orbital buttons */}
          {ROLES.map((role) => (
            <OrbitalButton
              key={role.id}
              role={role}
              isActive={activeRoleId === role.id}
              onClick={() => handleRoleClick(role.id)}
            />
          ))}
        </div>

        {/* Bottom status bar */}
        <div className="mt-4 flex items-center gap-6 text-[11px] font-mono text-slate-600">
          <span className="flex items-center gap-1.5">
            <span className="relative flex h-1.5 w-1.5">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
              <span className="relative inline-flex rounded-full h-1.5 w-1.5 bg-emerald-500" />
            </span>
            SYSTEM ONLINE
          </span>
          <span className="flex items-center gap-1.5">
            <Activity className="w-3 h-3 text-cyan-400/60" />
            6 AI ROLES ACTIVE
          </span>
          <span>NEURAL ENGINE v2.4.1</span>
        </div>
      </div>

      {/* Chat interface overlay */}
      {chatRole && (
        <ChatInterface
          role={chatRole}
          onBack={() => {
            setChatRoleId(null);
            setActiveRoleId(null);
          }}
        />
      )}
    </div>
  );
}
