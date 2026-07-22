import { useRef, useEffect, useState, useCallback, useMemo } from "react";
import { Sparkles, X, ZoomIn, ZoomOut, RotateCcw, Target, Compass, Route, Layers } from "lucide-react";
import { trpc } from "@/providers/trpc";
import { DOMAINS, domainOf } from "@/lib/domains";

/* ── Types ──────────────────────────────────────────────────────── */

export interface GraphAtom {
  id: number;
  categoryId: number;
  title: string;
  content?: string;
  difficulty: "easy" | "medium" | "hard";
  tags: string[] | null;
  isLocked: boolean;
  status: "not_started" | "in_progress" | "completed";
  progress: number;
  prerequisites: number[];
  animationHtml?: string | null;
  promptTemplate?: string | null;
  estimatedTime?: number;
}
export interface GraphCategory {
  id: number;
  name: string;
  parentId: number | null;
  order: number;
}
interface GraphEdge {
  from: number;
  to: number;
}
interface KnowledgeGraphProps {
  atoms: GraphAtom[];
  categories: GraphCategory[];
  edges: GraphEdge[];
  onAtomClick: (atom: GraphAtom) => void;
  /** 深链初始选中（如 ?atom=45），仅挂载时生效 */
  initialSelectedId?: number | null;
  /** 深链初始视图模式（如 ?mode=path），仅挂载时生效 */
  initialViewMode?: ViewMode;
}

/** 图谱视图模式：自由探索（力导向）/ 学习路径 / 层级视图 */
type ViewMode = "explore" | "path" | "layer";

const VIEW_MODES: { key: ViewMode; label: string; icon: typeof Compass }[] = [
  { key: "explore", label: "自由探索", icon: Compass },
  { key: "path", label: "学习路径", icon: Route },
  { key: "layer", label: "层级视图", icon: Layers },
];

/* ── Constants ──────────────────────────────────────────────────── */

const DIFF_SIZE: Record<string, number> = { easy: 22, medium: 18, hard: 14 };
const ROOT_SIZE_BONUS = 6; // Root atoms (no prereqs) are larger
const DIFF_LABEL: Record<string, string> = { easy: "入门", medium: "进阶", hard: "挑战" };
const DIFF_RANK: Record<string, number> = { easy: 0, medium: 1, hard: 2 };

/* ── Helpers ────────────────────────────────────────────────────── */

function hexToRgba(hex: string, a: number) {
  const r = parseInt(hex.slice(1, 3), 16);
  const g = parseInt(hex.slice(3, 5), 16);
  const b = parseInt(hex.slice(5, 7), 16);
  return `rgba(${r}, ${g}, ${b}, ${a})`;
}

function getNodeColor(atom: GraphAtom) {
  if (atom.status === "completed") return "#00C9A7";
  if (atom.status === "in_progress") return "#FFB300";
  const dom = domainOf(atom.categoryId);
  const baseColor = dom?.color || "#00E5FF";
  if (atom.isLocked) return hexToRgba(baseColor, 0.25);
  return baseColor;
}

function getNodeGlowColor(atom: GraphAtom) {
  if (atom.status === "completed") return "rgba(0, 201, 167, 0.6)";
  if (atom.status === "in_progress") return "rgba(255, 179, 0, 0.6)";
  const dom = domainOf(atom.categoryId);
  const baseColor = dom?.color || "#00E5FF";
  if (atom.isLocked) return "rgba(74, 85, 104, 0.3)";
  return baseColor + "99";
}

function getNodeCategory(atom: GraphAtom) {
  const dom = domainOf(atom.categoryId);
  return dom?.label || "其他";
}

/* ── Force Layout Engine ─────────────────────────────────────────── */

interface NodePos {
  id: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
}

/** 层级视图的层信息（深度 → 层中心 y 坐标），供绘制分隔线与层标签 */
interface LayerInfo {
  depth: number;
  y: number;
}

function nodeRadius(a: GraphAtom) {
  return (DIFF_SIZE[a.difficulty] || 20) + (a.prerequisites.length === 0 ? ROOT_SIZE_BONUS : 0);
}

function buildLayout(atoms: GraphAtom[], edges: GraphEdge[], width: number, height: number) {
  const nodes = atoms.map((a) => ({
    id: a.id,
    x: Math.random() * width * 0.6 + width * 0.2,
    y: Math.random() * height * 0.6 + height * 0.2,
    vx: 0,
    vy: 0,
    radius: nodeRadius(a),
  }));

  const nodeMap = new Map(nodes.map((n) => [n.id, n]));

  // Group by domain for initial positioning
  const domainNodes = DOMAINS.map((d) => ({
    domain: d,
    nodes: nodes.filter((n) => {
      const atom = atoms.find((a) => a.id === n.id);
      return atom && domainOf(atom.categoryId)?.label === d.label;
    }),
  }));

  // Initial placement: arrange domains in a horizontal flow with clusters
  domainNodes.forEach((dn, i) => {
    const cx = (width / (DOMAINS.length + 1)) * (i + 1);
    const cy = height / 2;
    dn.nodes.forEach((n, j) => {
      const angle = (j / Math.max(dn.nodes.length, 1)) * Math.PI * 2;
      const radius = Math.min(100, dn.nodes.length * 12);
      n.x = cx + Math.cos(angle) * radius;
      n.y = cy + Math.sin(angle) * radius;
      n.vx = 0;
      n.vy = 0;
    });
  });

  // Force simulation
  for (let iter = 0; iter < 300; iter++) {
    // Repulsion between all nodes
    for (let i = 0; i < nodes.length; i++) {
      for (let j = i + 1; j < nodes.length; j++) {
        const dx = nodes[j].x - nodes[i].x;
        const dy = nodes[j].y - nodes[i].y;
        const dist = Math.sqrt(dx * dx + dy * dy) || 1;
        const minDist = nodes[i].radius + nodes[j].radius + 30;

        // Strong repulsion when overlapping
        if (dist < minDist) {
          const force = ((minDist - dist) / minDist) * 2;
          const fx = (dx / dist) * force;
          const fy = (dy / dist) * force;
          nodes[i].vx -= fx;
          nodes[i].vy -= fy;
          nodes[j].vx += fx;
          nodes[j].vy += fy;
        }

        // General repulsion
        const repForce = 800 / (dist * dist);
        nodes[i].vx -= (dx / dist) * repForce;
        nodes[i].vy -= (dy / dist) * repForce;
        nodes[j].vx += (dx / dist) * repForce;
        nodes[j].vy += (dy / dist) * repForce;
      }
    }

    // Attraction (edges) - pull connected nodes together
    edges.forEach((e) => {
      const from = nodeMap.get(e.from);
      const to = nodeMap.get(e.to);
      if (!from || !to) return;
      const dx = to.x - from.x;
      const dy = to.y - from.y;
      const dist = Math.sqrt(dx * dx + dy * dy) || 1;
      const force = (dist - 120) * 0.003;
      const fx = (dx / dist) * force;
      const fy = (dy / dist) * force;
      from.vx += fx;
      from.vy += fy;
      to.vx -= fx;
      to.vy -= fy;
    });

    // Center gravity
    nodes.forEach((n) => {
      const dx = width / 2 - n.x;
      const dy = height / 2 - n.y;
      n.vx += dx * 0.0003;
      n.vy += dy * 0.0003;
    });

    // Apply velocity with damping
    nodes.forEach((n) => {
      n.vx *= 0.85;
      n.vy *= 0.85;
      n.x += n.vx;
      n.y += n.vy;
      // Keep within bounds
      n.x = Math.max(n.radius + 10, Math.min(width - n.radius - 10, n.x));
      n.y = Math.max(n.radius + 10, Math.min(height - n.radius - 10, n.y));
    });
  }

  return nodes;
}

/** 层级视图布局：按前置深度分层，L0 在顶部，同层节点均匀水平分布 */
function buildLayerLayout(
  atoms: GraphAtom[],
  depthMap: Map<number, number>,
  width: number,
  height: number,
): { nodes: NodePos[]; layers: LayerInfo[] } {
  const maxDepth = Math.max(0, ...atoms.map((a) => depthMap.get(a.id) ?? 0));
  const layerGap = Math.max(120, Math.min(170, (height - 180) / Math.max(maxDepth, 1)));
  const topY = 80;
  const padX = 70;

  const layers: LayerInfo[] = [];
  for (let d = 0; d <= maxDepth; d++) {
    layers.push({ depth: d, y: topY + d * layerGap });
  }

  // 同层内按难度 → 标题排序，保证阅读顺序稳定
  const byLayer = new Map<number, GraphAtom[]>();
  atoms.forEach((a) => {
    const d = depthMap.get(a.id) ?? 0;
    if (!byLayer.has(d)) byLayer.set(d, []);
    byLayer.get(d)!.push(a);
  });

  const nodes: NodePos[] = [];
  byLayer.forEach((list, d) => {
    list.sort((a, b) => {
      const dr = (DIFF_RANK[a.difficulty] ?? 1) - (DIFF_RANK[b.difficulty] ?? 1);
      return dr !== 0 ? dr : a.title.localeCompare(b.title, "zh");
    });
    const y = topY + d * layerGap;
    list.forEach((a, i) => {
      const x = padX + ((width - padX * 2) * (i + 1)) / (list.length + 1);
      nodes.push({ id: a.id, x, y, vx: 0, vy: 0, radius: nodeRadius(a) });
    });
  });

  return { nodes, layers };
}

/* ── Main Component ─────────────────────────────────────────────── */

export default function KnowledgeGraph({
  atoms, edges, onAtomClick, initialSelectedId = null, initialViewMode,
}: KnowledgeGraphProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const nodesRef = useRef<NodePos[]>([]);
  const layersRef = useRef<LayerInfo[]>([]);
  const animRef = useRef<number>(0);
  const hoverRef = useRef<number | null>(null);
  const dragRef = useRef<number | null>(null);
  const offsetRef = useRef({ x: 0, y: 0, zoom: 1 });
  const panRef = useRef({ dragging: false, lastX: 0, lastY: 0, hasMoved: false });
  const [selectedNode, setSelectedNode] = useState<number | null>(
    initialSelectedId != null && atoms.some((a) => a.id === initialSelectedId) ? initialSelectedId : null
  );
  const [viewMode, setViewMode] = useState<ViewMode>(initialViewMode ?? "explore");
  const [tooltip, setTooltip] = useState<{ x: number; y: number; node: GraphAtom } | null>(null);
  const [zoomDisplay, setZoomDisplay] = useState(100);

  // 推荐下一步（面板顶部区块）
  const { data: recommended } = trpc.knowledge.learningPath.useQuery({ limit: 3 });

  const atomMap = useMemo(() => {
    const m = new Map<number, GraphAtom>();
    atoms.forEach((a) => m.set(a.id, a));
    return m;
  }, [atoms]);

  // 每个节点的前置深度（到根的最长路径），带环防御
  const depthMap = useMemo(() => {
    const cache = new Map<number, number>();
    const visiting = new Set<number>();
    const dfs = (id: number): number => {
      const cached = cache.get(id);
      if (cached !== undefined) return cached;
      if (visiting.has(id)) return 0; // 前置关系成环时截断，避免死循环
      visiting.add(id);
      const atom = atomMap.get(id);
      let d = 0;
      if (atom) {
        for (const p of atom.prerequisites) {
          if (atomMap.has(p)) d = Math.max(d, dfs(p) + 1);
        }
      }
      visiting.delete(id);
      cache.set(id, d);
      return d;
    };
    atoms.forEach((a) => dfs(a.id));
    return cache;
  }, [atoms, atomMap]);

  // 选中节点的完整祖先链（学习路径）+ 后继链（学会后能解锁什么）
  const pathInfo = useMemo(() => {
    if (!selectedNode) return null;

    // 递归回溯全部前置祖先
    const ancestors = new Set<number>();
    const visit = (id: number) => {
      if (ancestors.has(id)) return;
      ancestors.add(id);
      const atom = atomMap.get(id);
      atom?.prerequisites.forEach((p) => {
        if (atomMap.has(p)) visit(p);
      });
    };
    visit(selectedNode);

    // 学习顺序：深度升序（根在前），同层按难度 easy < medium < hard
    const order = [...ancestors].sort((a, b) => {
      const dd = (depthMap.get(a) ?? 0) - (depthMap.get(b) ?? 0);
      if (dd !== 0) return dd;
      const dr = (DIFF_RANK[atomMap.get(a)?.difficulty ?? "medium"] ?? 1)
        - (DIFF_RANK[atomMap.get(b)?.difficulty ?? "medium"] ?? 1);
      return dr !== 0 ? dr : a - b;
    });

    // 后继链：从选中节点沿边向下可达的全部节点
    const childMap = new Map<number, number[]>();
    edges.forEach((e) => {
      if (!childMap.has(e.from)) childMap.set(e.from, []);
      childMap.get(e.from)!.push(e.to);
    });
    const successors = new Set<number>();
    const walk = (id: number) => {
      for (const c of childMap.get(id) ?? []) {
        if (ancestors.has(c) || successors.has(c)) continue;
        successors.add(c);
        walk(c);
      }
    };
    walk(selectedNode);

    // 路径边 / 后继边集合（"from-to" 字符串 key）
    const edgeSet = new Set<string>();
    const succEdgeSet = new Set<string>();
    edges.forEach((e) => {
      if (ancestors.has(e.from) && ancestors.has(e.to)) {
        edgeSet.add(`${e.from}-${e.to}`);
      } else {
        const inSuccChain = (id: number) => id === selectedNode || successors.has(id);
        if (inSuccChain(e.from) && inSuccChain(e.to)) {
          succEdgeSet.add(`${e.from}-${e.to}`);
        }
      }
    });

    return { order, ancestors, successors, edgeSet, succEdgeSet };
  }, [selectedNode, atomMap, edges, depthMap]);

  // Stats by domain (not by lock status)
  const stats = useMemo(() => {
    const done = atoms.filter((a) => a.status === "completed").length;
    const active = atoms.filter((a) => a.status === "in_progress").length;
    const domainStats = DOMAINS.map((d) => ({
      label: d.label,
      color: d.color,
      total: atoms.filter((a) => a.categoryId >= d.range[0] && a.categoryId <= d.range[1]).length,
      done: atoms.filter((a) => a.categoryId >= d.range[0] && a.categoryId <= d.range[1] && a.status === "completed").length,
    }));
    return { total: atoms.length, done, active, domainStats, pct: atoms.length ? Math.round((done / atoms.length) * 100) : 0 };
  }, [atoms]);

  // Initialize layout（层级视图用静态分层布局，其余模式用力导向布局）
  const initGraph = useCallback(() => {
    const container = containerRef.current;
    if (!container) return;
    const w = container.offsetWidth;
    const h = container.offsetHeight;
    if (w > 0 && h > 0) {
      if (viewMode === "layer") {
        const { nodes, layers } = buildLayerLayout(atoms, depthMap, w, h);
        nodesRef.current = nodes;
        layersRef.current = layers;
      } else {
        nodesRef.current = buildLayout(atoms, edges, w, h);
        layersRef.current = [];
      }
    }
  }, [atoms, edges, viewMode, depthMap]);

  // Get mouse position in canvas coordinates
  const getMousePos = useCallback((e: React.MouseEvent | MouseEvent) => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();
    const zoom = offsetRef.current.zoom;
    return {
      x: (e.clientX - rect.left - offsetRef.current.x) / zoom,
      y: (e.clientY - rect.top - offsetRef.current.y) / zoom,
    };
  }, []);

  // Physics simulation（层级视图下不调用，保持静态）
  const simulate = useCallback(() => {
    const nodes = nodesRef.current;
    const container = containerRef.current;
    if (!container) return;
    const w = container.offsetWidth;
    const h = container.offsetHeight;

    // Repulsion
    for (let i = 0; i < nodes.length; i++) {
      for (let j = i + 1; j < nodes.length; j++) {
        const dx = nodes[j].x - nodes[i].x;
        const dy = nodes[j].y - nodes[i].y;
        const dist = Math.sqrt(dx * dx + dy * dy) || 1;
        const minDist = nodes[i].radius + nodes[j].radius + 30;
        if (dist < minDist) {
          const force = ((minDist - dist) / minDist) * 2;
          nodes[i].vx -= (dx / dist) * force;
          nodes[i].vy -= (dy / dist) * force;
          nodes[j].vx += (dx / dist) * force;
          nodes[j].vy += (dy / dist) * force;
        }
        const repForce = 800 / (dist * dist);
        nodes[i].vx -= (dx / dist) * repForce;
        nodes[i].vy -= (dy / dist) * repForce;
        nodes[j].vx += (dx / dist) * repForce;
        nodes[j].vy += (dy / dist) * repForce;
      }
    }

    // Attraction (edges)
    edges.forEach((e) => {
      const from = nodes.find((n) => n.id === e.from);
      const to = nodes.find((n) => n.id === e.to);
      if (!from || !to) return;
      const dx = to.x - from.x;
      const dy = to.y - from.y;
      const dist = Math.sqrt(dx * dx + dy * dy) || 1;
      const force = (dist - 120) * 0.003;
      from.vx += (dx / dist) * force;
      from.vy += (dy / dist) * force;
      to.vx -= (dx / dist) * force;
      to.vy -= (dy / dist) * force;
    });

    // Center gravity
    nodes.forEach((n) => {
      n.vx += (w / 2 - n.x) * 0.0003;
      n.vy += (h / 2 - n.y) * 0.0003;
      n.vx *= 0.85;
      n.vy *= 0.85;
      if (!dragRef.current || dragRef.current !== n.id) {
        n.x += n.vx;
        n.y += n.vy;
      }
      n.x = Math.max(n.radius, Math.min(w - n.radius, n.x));
      n.y = Math.max(n.radius, Math.min(h - n.radius, n.y));
    });
  }, [edges]);

  // 始终持有最新的 draw，供 rAF 自循环调用（避免在 draw 自身初始化中引用 draw）
  const drawRef = useRef<() => void>(() => {});

  // Draw function
  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const dpr = window.devicePixelRatio || 1;
    const w = container.offsetWidth;
    const h = container.offsetHeight;

    // Always reset canvas size and transform to ensure consistency
    canvas.width = w * dpr;
    canvas.height = h * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    ctx.clearRect(0, 0, w, h);

    // Background gradient
    const bgGradient = ctx.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, Math.max(w, h) / 2);
    bgGradient.addColorStop(0, "rgba(0, 229, 255, 0.03)");
    bgGradient.addColorStop(1, "transparent");
    ctx.fillStyle = bgGradient;
    ctx.fillRect(0, 0, w, h);

    // Apply pan and zoom
    ctx.translate(offsetRef.current.x, offsetRef.current.y);
    ctx.scale(offsetRef.current.zoom, offsetRef.current.zoom);

    const nodes = nodesRef.current;
    const selected = selectedNode;
    const hovered = hoverRef.current;

    // ── 领域底纹：按节点簇边界画淡色圆角矩形 + 领域名水印 ──
    if (viewMode !== "path") {
      DOMAINS.forEach((d) => {
        const dn = nodes.filter((n) => {
          const atom = atomMap.get(n.id);
          return atom && domainOf(atom.categoryId)?.label === d.label;
        });
        if (dn.length === 0) return;
        const pad = 50;
        const minX = Math.min(...dn.map((n) => n.x - n.radius)) - pad;
        const maxX = Math.max(...dn.map((n) => n.x + n.radius)) + pad;
        const minY = Math.min(...dn.map((n) => n.y - n.radius)) - pad;
        const maxY = Math.max(...dn.map((n) => n.y + n.radius)) + pad;
        ctx.beginPath();
        ctx.roundRect(minX, minY, maxX - minX, maxY - minY, 24);
        ctx.fillStyle = hexToRgba(d.color, 0.05);
        ctx.fill();
        // 领域名水印（左上角）
        ctx.font = "bold 15px sans-serif";
        ctx.textAlign = "left";
        ctx.textBaseline = "top";
        ctx.fillStyle = hexToRgba(d.color, 0.3);
        ctx.fillText(d.label, minX + 14, minY + 10);
      });
    }

    // ── 层级视图：层分隔线与层标签 ──
    if (viewMode === "layer" && layersRef.current.length > 0) {
      const layers = layersRef.current;
      ctx.font = "bold 13px sans-serif";
      ctx.textAlign = "left";
      ctx.textBaseline = "middle";
      layers.forEach((l, i) => {
        // 层与层之间的淡分隔线
        if (i > 0) {
          const sepY = (layers[i - 1].y + l.y) / 2;
          ctx.beginPath();
          ctx.moveTo(20, sepY);
          ctx.lineTo(w - 20, sepY);
          ctx.strokeStyle = "rgba(30, 58, 95, 0.4)";
          ctx.lineWidth = 1;
          ctx.setLineDash([4, 6]);
          ctx.stroke();
          ctx.setLineDash([]);
        }
        ctx.fillStyle = "rgba(122, 139, 165, 0.7)";
        ctx.fillText(l.depth === 0 ? "L0 基础" : `L${l.depth}`, 22, l.y);
      });
    }

    // Draw edges first (behind nodes)
    edges.forEach((e) => {
      const from = nodes.find((n) => n.id === e.from);
      const to = nodes.find((n) => n.id === e.to);
      if (!from || !to) return;

      const target = atomMap.get(e.to);
      if (!target) return;

      const isPathEdge = pathInfo?.edgeSet.has(`${e.from}-${e.to}`) ?? false;
      const isSuccEdge = pathInfo?.succEdgeSet.has(`${e.from}-${e.to}`) ?? false;
      const isDimmed = !!pathInfo && !isPathEdge && !isSuccEdge;

      ctx.beginPath();
      if (viewMode === "layer") {
        // 层级视图：自上而下的平滑贝塞尔曲线
        const midY = (from.y + to.y) / 2;
        ctx.moveTo(from.x, from.y);
        ctx.bezierCurveTo(from.x, midY, to.x, midY, to.x, to.y);
      } else {
        ctx.moveTo(from.x, from.y);
        ctx.lineTo(to.x, to.y);
      }

      if (isPathEdge) {
        // 路径边：发光加粗 + 流动粒子
        ctx.save();
        ctx.setLineDash([]);
        ctx.shadowBlur = 12;
        ctx.shadowColor = "rgba(0,229,255,0.8)";
        ctx.strokeStyle = "rgba(0,229,255,0.9)";
        ctx.lineWidth = 3;
        ctx.stroke();
        ctx.restore();

        // 沿边流动的高亮粒子
        const t = (Date.now() % 1800) / 1800;
        for (let k = 0; k < 2; k++) {
          const p = (t + k / 2) % 1;
          const px = from.x + (to.x - from.x) * p;
          const py = from.y + (to.y - from.y) * p;
          ctx.save();
          ctx.shadowBlur = 8;
          ctx.shadowColor = "#00E5FF";
          ctx.beginPath();
          ctx.arc(px, py, 2.5, 0, Math.PI * 2);
          ctx.fillStyle = "#A5F3FC";
          ctx.fill();
          ctx.restore();
        }
        return;
      }

      if (isSuccEdge) {
        // 后继链边：较淡的虚线高亮（学会后可解锁的方向）
        ctx.setLineDash([6, 5]);
        ctx.strokeStyle = "rgba(0,229,255,0.45)";
        ctx.lineWidth = 1.8;
        ctx.globalAlpha = 0.7;
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.globalAlpha = 1;
        return;
      }

      if (target.isLocked) {
        ctx.setLineDash([8, 4]);
        ctx.lineDashOffset = -(Date.now() * 0.05) % 24;
        ctx.strokeStyle = selected && !isDimmed ? "rgba(0,229,255,0.5)" : "#1E3A5F";
        ctx.lineWidth = 1.5;
      } else if (target.status === "completed") {
        ctx.setLineDash([]);
        ctx.strokeStyle = "rgba(0,229,255,0.25)";
        ctx.lineWidth = 1.5;
      } else {
        ctx.setLineDash([]);
        ctx.strokeStyle = "rgba(30,58,95,0.35)";
        ctx.lineWidth = 1;
      }

      ctx.globalAlpha = isDimmed ? 0.1 : 1;
      ctx.stroke();
      ctx.setLineDash([]);
    });

    ctx.globalAlpha = 1;

    // Draw nodes
    nodes.forEach((node) => {
      const atom = atomMap.get(node.id);
      if (!atom) return;

      const color = getNodeColor(atom);
      const glowColor = getNodeGlowColor(atom);
      const isSelected = selected === node.id;
      const isHovered = hovered === node.id;
      const isOnPath = pathInfo?.ancestors.has(node.id) ?? false;
      const isSuccessor = pathInfo?.successors.has(node.id) ?? false;
      // 有选中节点时：路径节点全亮，后继链节点较淡高亮，其余压暗到 ~10%
      const isDimmed = !!pathInfo && !isOnPath && !isSuccessor;

      ctx.globalAlpha = isDimmed ? 0.1 : isSuccessor ? 0.6 : 1;
      const r = node.radius * (isHovered || isSelected ? 1.2 : 1);

      // Glow effect - root atoms get stronger glow
      if (isSelected || isHovered || isOnPath || !atom.isLocked) {
        ctx.save();
        const isRoot = atom.prerequisites.length === 0;
        ctx.shadowBlur = isOnPath ? 30 : isRoot ? 35 : atom.isLocked ? 10 : 25;
        ctx.shadowColor = isOnPath ? "rgba(0,229,255,0.7)" : glowColor;
        ctx.beginPath();
        ctx.arc(node.x, node.y, r + (isRoot ? 8 : 5), 0, Math.PI * 2);
        ctx.fillStyle = isOnPath ? "rgba(0,229,255,0.25)" : glowColor;
        ctx.fill();
        ctx.restore();
      }

      // Node body - root atoms get solid fill for emphasis
      ctx.beginPath();
      ctx.arc(node.x, node.y, r, 0, Math.PI * 2);
      const isRoot = atom.prerequisites.length === 0;
      if (atom.status === "completed") {
        ctx.fillStyle = "rgba(0, 201, 167, 0.35)";
      } else if (atom.status === "in_progress") {
        ctx.fillStyle = "rgba(255, 179, 0, 0.35)";
      } else if (isRoot) {
        ctx.fillStyle = color + "50"; // stronger fill for root atoms
      } else {
        ctx.fillStyle = atom.isLocked ? color : color + "25";
      }
      ctx.fill();
      ctx.strokeStyle = isOnPath ? "#00E5FF" : color;
      ctx.lineWidth = isSelected || isHovered || isOnPath ? 3 : isRoot ? 2 : 1.5;
      if (isSuccessor) ctx.setLineDash([4, 4]); // 后继链节点用虚线描边区分
      ctx.stroke();
      ctx.setLineDash([]);

      // Progress inner for completed/in-progress
      if (atom.status === "completed" || atom.status === "in_progress") {
        ctx.beginPath();
        ctx.arc(node.x, node.y, r - 3, 0, Math.PI * 2);
        ctx.fillStyle = atom.isLocked ? color : color + "40";
        ctx.fill();
      }

      // Progress ring for in-progress
      if (atom.status === "in_progress" && atom.progress > 0) {
        ctx.beginPath();
        ctx.arc(node.x, node.y, r - 1, -Math.PI / 2, -Math.PI / 2 + (atom.progress / 100) * Math.PI * 2);
        ctx.strokeStyle = color;
        ctx.lineWidth = 2;
        ctx.stroke();
      }

      // Icon/Status indicator
      ctx.fillStyle = isDimmed ? "#4A5568" : "#E0E8F0";
      ctx.font = "12px sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";

      if (atom.status === "completed") {
        ctx.fillStyle = "#00C9A7";
        ctx.font = "14px sans-serif";
        ctx.fillText("✓", node.x, node.y);
      } else if (atom.status === "in_progress") {
        ctx.fillStyle = "#FFB300";
        ctx.fillText("⚡", node.x, node.y);
      } else if (atom.isLocked) {
        // 未解锁节点中心画小锁图标
        const s = Math.max(6, r * 0.42);
        ctx.strokeStyle = "rgba(122,139,165,0.9)";
        ctx.fillStyle = "rgba(122,139,165,0.9)";
        ctx.lineWidth = 1.5;
        // 锁梁
        ctx.beginPath();
        ctx.arc(node.x, node.y - s * 0.15, s * 0.42, Math.PI, 0);
        ctx.stroke();
        // 锁体
        ctx.beginPath();
        ctx.roundRect(node.x - s * 0.5, node.y - s * 0.15, s, s * 0.75, 2);
        ctx.fill();
      }

      // 路径序号徽章（自由探索 / 学习路径模式下显示学习顺序）
      if (isOnPath && pathInfo && viewMode !== "layer") {
        const idx = pathInfo.order.indexOf(node.id) + 1;
        const bx = node.x;
        const by = node.y - r - 12;
        ctx.save();
        ctx.shadowBlur = 8;
        ctx.shadowColor = "rgba(0,229,255,0.8)";
        ctx.beginPath();
        ctx.arc(bx, by, 9, 0, Math.PI * 2);
        ctx.fillStyle = isSelected ? "#00E5FF" : "rgba(0,229,255,0.85)";
        ctx.fill();
        ctx.restore();
        ctx.fillStyle = "#050505";
        ctx.font = "bold 11px sans-serif";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(String(idx), bx, by + 0.5);
      }

      // Label - 分层显示策略，避免密集节点下标签互相重叠
      if (!isDimmed) {
        const isRootNode = atom.prerequisites.length === 0;
        const zoom = offsetRef.current.zoom;
        const hasProgress = atom.status === "completed" || atom.status === "in_progress";
        // 层级视图节点分布均匀，标签常显；其余模式沿用分层显示策略
        const showLabel =
          viewMode === "layer" ||
          isHovered || isSelected || isOnPath ||
          (hasProgress && zoom >= 0.7) ||
          (isRootNode && zoom >= 1.35) ||
          zoom >= 1.8;

        if (showLabel) {
          const emphasized = isHovered || isSelected || isOnPath;
          // 按可用宽度截断过长标题，防止相邻标签连成一片
          const maxWidth = emphasized ? 140 : 88;
          let title = atom.title;
          if (ctx.measureText(title).width > maxWidth) {
            while (title.length > 1 && ctx.measureText(title + "…").width > maxWidth) {
              title = title.slice(0, -1);
            }
            title += "…";
          }

          ctx.font = emphasized ? "bold 13px sans-serif" : isRootNode ? "bold 12px sans-serif" : "11px sans-serif";
          ctx.textAlign = "center";
          ctx.textBaseline = "top";
          const labelY = node.y + r + 8;

          if (emphasized) {
            // 悬停/选中/路径节点：加暗色底衬，保证在密集区域也可读
            const tw = ctx.measureText(title).width;
            ctx.fillStyle = "rgba(10, 15, 26, 0.82)";
            ctx.beginPath();
            ctx.roundRect(node.x - tw / 2 - 6, labelY - 3, tw + 12, 18, 5);
            ctx.fill();
            ctx.fillStyle = "#E0E8F0";
          } else {
            ctx.fillStyle = isRootNode ? "#FFFFFF" : "#7A8BA5";
          }
          ctx.fillText(title, node.x, labelY);

          // Category badge on hover
          if (isHovered) {
            const category = getNodeCategory(atom);
            const diffText = DIFF_LABEL[atom.difficulty] || "";
            const badgeText = `${category} · ${diffText}`;
            ctx.font = "10px sans-serif";
            const badgeWidth = ctx.measureText(badgeText).width + 12;

            ctx.fillStyle = color + "30";
            ctx.beginPath();
            ctx.roundRect(node.x - badgeWidth / 2, node.y + r + 30, badgeWidth, 18, 4);
            ctx.fill();

            ctx.fillStyle = color;
            ctx.textAlign = "center";
            ctx.textBaseline = "middle";
            ctx.fillText(badgeText, node.x, node.y + r + 39);
          }
        }
      }

      ctx.globalAlpha = 1;
    });

    // 层级视图为静态布局，不跑物理模拟
    if (viewMode !== "layer") {
      simulate();
    }
    // 通过 ref 引用最新的 draw，避免在自身初始化中直接引用 draw（TDZ）
    animRef.current = requestAnimationFrame(() => drawRef.current());
  }, [edges, atomMap, selectedNode, simulate, viewMode, pathInfo]);

  // 同步最新 draw 到 ref
  useEffect(() => {
    drawRef.current = draw;
  }, [draw]);

  // Initialize and start animation（模式切换时重新布局）
  useEffect(() => {
    initGraph();
    animRef.current = requestAnimationFrame(draw);

    const handleResize = () => {
      initGraph();
    };
    window.addEventListener("resize", handleResize);

    return () => {
      cancelAnimationFrame(animRef.current);
      window.removeEventListener("resize", handleResize);
    };
  }, [initGraph, draw]);

  // Mouse handlers
  const handleMouseMove = useCallback((e: React.MouseEvent) => {
    const pos = getMousePos(e);
    const canvas = canvasRef.current;
    if (panRef.current.dragging) {
      const dx = e.clientX - panRef.current.lastX;
      const dy = e.clientY - panRef.current.lastY;
      if (Math.abs(dx) > 2 || Math.abs(dy) > 2) {
        panRef.current.hasMoved = true;
      }
      offsetRef.current.x += dx;
      offsetRef.current.y += dy;
      panRef.current.lastX = e.clientX;
      panRef.current.lastY = e.clientY;
      return;
    }

    if (dragRef.current !== null) {
      const node = nodesRef.current.find((n) => n.id === dragRef.current);
      if (node) {
        node.x = pos.x;
        node.y = pos.y;
        node.vx = 0;
        node.vy = 0;
      }
      return;
    }

    const node = nodesRef.current.find((n) => {
      const dx = pos.x - n.x;
      const dy = pos.y - n.y;
      return Math.sqrt(dx * dx + dy * dy) < n.radius + 4;
    });

    if (canvas) {
      canvas.style.cursor = node ? 'pointer' : 'crosshair';
    }

    if (node) {
      hoverRef.current = node.id;
      const atom = atomMap.get(node.id);
      if (atom) {
        if (canvas) {
          const rect = canvas.getBoundingClientRect();
          setTooltip({
            x: e.clientX - rect.left + 16,
            y: e.clientY - rect.top - 10,
            node: atom,
          });
        }
      }
    } else {
      hoverRef.current = null;
      setTooltip(null);
    }
  }, [getMousePos, atomMap]);

  const handleClick = useCallback((e: React.MouseEvent) => {
    if (panRef.current.hasMoved) {
      panRef.current.hasMoved = false;
      return;
    }
    const pos = getMousePos(e);
    const node = nodesRef.current.find((n) => {
      const dx = pos.x - n.x;
      const dy = pos.y - n.y;
      return Math.sqrt(dx * dx + dy * dy) < n.radius + 4;
    });

    if (node) {
      setSelectedNode(node.id);
      const atom = atomMap.get(node.id);
      if (atom) {
        onAtomClick(atom);
      }
    } else {
      setSelectedNode(null);
    }
  }, [getMousePos, atomMap, onAtomClick]);

  const handleMouseDown = useCallback((e: React.MouseEvent) => {
    const pos = getMousePos(e);
    const node = nodesRef.current.find((n) => {
      const dx = pos.x - n.x;
      const dy = pos.y - n.y;
      return Math.sqrt(dx * dx + dy * dy) < n.radius + 4;
    });

    if (node && viewMode !== "layer") {
      // 层级视图为静态布局，禁用节点拖拽
      dragRef.current = node.id;
      const canvas = canvasRef.current;
      if (canvas) canvas.style.cursor = 'grabbing';
    } else {
      // 空白处直接启动 pan，不再需要 Shift 或右键
      panRef.current = { dragging: true, lastX: e.clientX, lastY: e.clientY, hasMoved: false };
      const canvas = canvasRef.current;
      if (canvas) canvas.style.cursor = 'grabbing';
    }
  }, [getMousePos, viewMode]);

  const handleMouseUp = useCallback(() => {
    dragRef.current = null;
    if (panRef.current.dragging) {
      panRef.current.dragging = false;
    }
    const canvas = canvasRef.current;
    if (canvas) canvas.style.cursor = 'crosshair';
  }, []);

  const handleWheel = useCallback((e: React.WheelEvent) => {
    e.preventDefault();
    const delta = e.deltaY > 0 ? 0.9 : 1.1;
    const newZoom = Math.max(0.5, Math.min(2, offsetRef.current.zoom * delta));
    offsetRef.current.zoom = newZoom;
    setZoomDisplay(Math.round(newZoom * 100));
  }, []);

  const handleZoomIn = () => {
    const newZoom = Math.min(2, offsetRef.current.zoom * 1.2);
    offsetRef.current.zoom = newZoom;
    setZoomDisplay(Math.round(newZoom * 100));
  };
  const handleZoomOut = () => {
    const newZoom = Math.max(0.5, offsetRef.current.zoom / 1.2);
    offsetRef.current.zoom = newZoom;
    setZoomDisplay(Math.round(newZoom * 100));
  };
  const handleReset = () => {
    offsetRef.current = { x: 0, y: 0, zoom: 1 };
    setZoomDisplay(100);
    setSelectedNode(null);
  };

  // 清单/推荐项点击：与图谱点击行为一致（选中 + 触发详情）
  const handlePickAtom = (atom: GraphAtom) => {
    setSelectedNode(atom.id);
    onAtomClick(atom);
  };

  const selectedAtom = selectedNode ? atomMap.get(selectedNode) : null;

  // 学习清单状态图标
  const statusIcon = (a: GraphAtom) => {
    if (a.status === "completed") return { icon: "✓", color: "#00C9A7", label: "已完成" };
    if (a.status === "in_progress") return { icon: "◐", color: "#FFB300", label: "学习中" };
    if (a.isLocked) return { icon: "🔒", color: "#4A5568", label: "未解锁" };
    return { icon: "○", color: "#7A8BA5", label: "未开始" };
  };

  return (
    <div className="flex flex-col overflow-hidden rounded-xl border border-[#1E3A5F] bg-[#0a1628]" style={{ height: "calc(100vh - 200px)", minHeight: "600px" }}>
      {/* Header */}
      <div className="shrink-0 px-6 py-4 border-b border-[#1E3A5F]">
        <div className="flex items-center justify-between">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <Sparkles size={18} className="text-[#00E5FF]" />
              <h2 className="text-xl font-bold text-[#E0E8F0]">知识图谱</h2>
            </div>
            <p className="text-[#7A8BA5] text-sm">探索软件逆向与漏洞分析的知识宇宙，追踪你的学习足迹</p>
          </div>
          <div className="flex items-center gap-4">
            {/* 视图模式切换 */}
            <div className="flex items-center gap-1 p-1 rounded-lg bg-[rgba(10,22,40,0.9)] border border-[#1E3A5F]">
              {VIEW_MODES.map((m) => {
                const Icon = m.icon;
                const active = viewMode === m.key;
                return (
                  <button
                    key={m.key}
                    onClick={() => setViewMode(m.key)}
                    className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium transition-all ${
                      active
                        ? "bg-[#00E5FF]/15 text-[#00E5FF] border border-[#00E5FF]/40"
                        : "text-[#7A8BA5] border border-transparent hover:text-[#E0E8F0]"
                    }`}
                  >
                    <Icon size={13} />
                    {m.label}
                  </button>
                );
              })}
            </div>
            {/* Domain legend */}
            <div className="flex items-center gap-3">
              {DOMAINS.map((d) => (
                <div key={d.label} className="flex items-center gap-1.5">
                  <div className="w-2.5 h-2.5 rounded-full" style={{ background: d.color, boxShadow: `0 0 6px ${d.color}66` }} />
                  <span className="text-[#7A8BA5] text-xs">{d.label}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Main canvas area */}
      <div className="flex-1 relative overflow-hidden">
        <div ref={containerRef} className="absolute inset-0 cursor-crosshair">
          {/* Background effects */}
          <div className="absolute inset-0 opacity-40 pointer-events-none"
            style={{ background: "radial-gradient(circle at center, rgba(0,229,255,0.03) 0%, transparent 50%)" }}
          />

          <canvas
            ref={canvasRef}
            className="absolute inset-0 w-full h-full"
            onMouseMove={handleMouseMove}
            onClick={handleClick}
            onMouseDown={handleMouseDown}
            onMouseUp={handleMouseUp}
            onMouseLeave={handleMouseUp}
            onWheel={handleWheel}
            onContextMenu={(e) => e.preventDefault()}
          />

          {/* Zoom controls */}
          <div className="absolute top-4 right-4 z-20 flex flex-col gap-1">
            <button onClick={handleZoomIn} className="p-2 rounded-lg bg-[rgba(10,22,40,0.9)] backdrop-blur-xl border border-[#1E3A5F] text-[#7A8BA5] hover:text-[#E0E8F0] hover:border-[#00E5FF] transition-all" title="放大">
              <ZoomIn size={16} />
            </button>
            <div className="py-1 px-2 rounded-lg bg-[rgba(10,22,40,0.9)] backdrop-blur-xl border border-[#1E3A5F] text-[#7A8BA5] text-xs text-center">
              {zoomDisplay}%
            </div>
            <button onClick={handleZoomOut} className="p-2 rounded-lg bg-[rgba(10,22,40,0.9)] backdrop-blur-xl border border-[#1E3A5F] text-[#7A8BA5] hover:text-[#E0E8F0] hover:border-[#00E5FF] transition-all" title="缩小">
              <ZoomOut size={16} />
            </button>
            <button onClick={handleReset} className="p-2 rounded-lg bg-[rgba(10,22,40,0.9)] backdrop-blur-xl border border-[#1E3A5F] text-[#7A8BA5] hover:text-[#E0E8F0] hover:border-[#00E5FF] transition-all" title="重置视图">
              <RotateCcw size={16} />
            </button>
          </div>

          {/* Stats panel - top left */}
          <div className="absolute top-4 left-4 z-20">
            <div className="bg-[rgba(10,22,40,0.9)] backdrop-blur-xl border border-[#1E3A5F] rounded-xl p-4 min-w-[180px]">
              <h4 className="text-[#E0E8F0] text-sm font-medium mb-3">知识统计</h4>
              <div className="space-y-2">
                {[
                  { label: "总节点", value: stats.total, color: "#E0E8F0", icon: "◉" },
                  { label: "已掌握", value: stats.done, color: "#00C9A7", icon: "✓" },
                  { label: "学习中", value: stats.active, color: "#FFB300", icon: "◎" },
                ].map((s) => (
                  <div key={s.label} className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span className="text-[#7A8BA5] text-xs font-mono w-3">{s.icon}</span>
                      <span className="text-[#7A8BA5] text-xs">{s.label}</span>
                    </div>
                    <span className="text-[#E0E8F0] text-xs font-medium">{s.value}</span>
                  </div>
                ))}
              </div>
              <div className="mt-3 pt-3 border-t border-[#1E3A5F]">
                <div className="text-[#7A8BA5] text-xs mb-2">领域分布</div>
                <div className="space-y-1.5">
                  {stats.domainStats.map((d) => (
                    <div key={d.label} className="flex items-center gap-2">
                      <div className="w-2 h-2 rounded-full" style={{ background: d.color }} />
                      <span className="text-[#7A8BA5] text-xs flex-1">{d.label}</span>
                      <span className="text-[#E0E8F0] text-xs font-medium">{d.done}/{d.total}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* 学习清单面板 - 右侧（选中任意节点后显示，含推荐下一步） */}
          {selectedAtom && pathInfo && (
            <div className="absolute top-4 right-16 bottom-4 z-20 w-64 flex flex-col">
              <div className="bg-[rgba(10,22,40,0.95)] backdrop-blur-xl border border-[#1E3A5F] rounded-xl flex flex-col min-h-0 shadow-2xl">
                {/* 推荐下一步 */}
                {recommended && recommended.length > 0 && (
                  <div className="p-3 border-b border-[#1E3A5F]">
                    <h4 className="text-[#00E5FF] text-xs font-semibold mb-2 flex items-center gap-1.5">
                      <Sparkles size={12} /> 推荐下一步
                    </h4>
                    <div className="space-y-1">
                      {recommended.map((ra) => {
                        const ga = atomMap.get(ra.id);
                        if (!ga) return null;
                        return (
                          <button
                            key={ra.id}
                            onClick={() => handlePickAtom(ga)}
                            className="w-full flex items-center gap-2 px-2 py-1.5 rounded-lg text-left hover:bg-[#1E3A5F]/60 transition-colors"
                          >
                            <span className="text-[#7A8BA5] text-xs">{ra.isInProgress ? "◐" : "○"}</span>
                            <span className="text-[#E0E8F0] text-xs flex-1 truncate">{ra.title}</span>
                            <span className="text-[#4A5568] text-[10px]">{DIFF_LABEL[ga.difficulty]}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* 学习清单 */}
                <div className="p-3 border-b border-[#1E3A5F]">
                  <h4 className="text-[#E0E8F0] text-xs font-semibold flex items-center gap-1.5">
                    <Route size={12} className="text-[#00E5FF]" /> 学习清单
                  </h4>
                  <p className="text-[#7A8BA5] text-[10px] mt-1 flex items-center gap-1">
                    <Target size={10} className="text-[#00E5FF]" />
                    目标：<span className="text-[#00E5FF]">{selectedAtom.title}</span>
                  </p>
                </div>
                <div className="flex-1 min-h-0 overflow-y-auto p-2 space-y-0.5">
                  {pathInfo.order.map((id, i) => {
                    const a = atomMap.get(id);
                    if (!a) return null;
                    const st = statusIcon(a);
                    const isTarget = id === selectedNode;
                    return (
                      <button
                        key={id}
                        onClick={() => handlePickAtom(a)}
                        className={`w-full flex items-center gap-2 px-2 py-1.5 rounded-lg text-left transition-colors ${
                          isTarget ? "bg-[#00E5FF]/10 border border-[#00E5FF]/40" : "border border-transparent hover:bg-[#1E3A5F]/60"
                        }`}
                      >
                        <span
                          className="w-5 h-5 shrink-0 rounded-full flex items-center justify-center text-[10px] font-bold"
                          style={{
                            background: isTarget ? "#00E5FF" : "rgba(0,229,255,0.15)",
                            color: isTarget ? "#050505" : "#00E5FF",
                          }}
                        >
                          {i + 1}
                        </span>
                        <span className="flex-1 min-w-0">
                          <span className="flex items-center gap-1.5">
                            <span className="text-[#E0E8F0] text-xs truncate">{a.title}</span>
                            {isTarget && (
                              <span className="shrink-0 px-1 py-px rounded text-[9px] font-semibold bg-[#00E5FF]/20 text-[#00E5FF]">目标</span>
                            )}
                          </span>
                          <span className="flex items-center gap-1.5 mt-0.5">
                            <span className="text-[10px] text-[#7A8BA5]">{DIFF_LABEL[a.difficulty]}</span>
                            {a.estimatedTime ? (
                              <span className="text-[10px] text-[#4A5568]">约{a.estimatedTime}分钟</span>
                            ) : null}
                          </span>
                        </span>
                        <span className="shrink-0 text-xs" style={{ color: st.color }} title={st.label}>
                          {st.icon}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* Node detail panel - bottom left */}
          {selectedAtom && (
            <div className="absolute bottom-4 left-4 z-20 max-w-xs">
              <div className="bg-[rgba(10,22,40,0.95)] backdrop-blur-xl border border-[#00E5FF] rounded-xl p-4 shadow-2xl">
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center gap-2">
                    <div className="w-3 h-3 rounded-full" style={{ background: getNodeColor(selectedAtom), boxShadow: `0 0 8px ${getNodeColor(selectedAtom)}` }} />
                    <h3 className="text-[#00E5FF] font-semibold text-sm">{selectedAtom.title}</h3>
                  </div>
                  <button onClick={() => setSelectedNode(null)} className="p-1 rounded hover:bg-[#1E3A5F] text-[#7A8BA5] hover:text-[#E0E8F0] transition-colors">
                    <X size={14} />
                  </button>
                </div>

                <div className="flex items-center gap-2 mb-3">
                  <span className="px-2 py-0.5 rounded-full text-xs" style={{ background: getNodeColor(selectedAtom) + "20", color: getNodeColor(selectedAtom) }}>
                    {getNodeCategory(selectedAtom)}
                  </span>
                  <span className="px-2 py-0.5 rounded-full text-xs bg-[#111D32] text-[#7A8BA5]">
                    {DIFF_LABEL[selectedAtom.difficulty]}
                  </span>
                  {selectedAtom.isLocked && (
                    <span className="px-2 py-0.5 rounded-full text-xs bg-[#111D32] text-[#4A5568]">🔒 未解锁</span>
                  )}
                  {selectedAtom.status === "completed" && (
                    <span className="px-2 py-0.5 rounded-full text-xs bg-[#00C9A720] text-[#00C9A7]">✓ 已完成</span>
                  )}
                  {selectedAtom.status === "in_progress" && (
                    <span className="px-2 py-0.5 rounded-full text-xs bg-[#FFB30020] text-[#FFB300]">⚡ 学习中</span>
                  )}
                </div>

                {/* Progress bar */}
                {selectedAtom.progress > 0 && (
                  <div className="mb-3">
                    <div className="flex justify-between text-xs mb-1">
                      <span className="text-[#7A8BA5]">学习进度</span>
                      <span className="text-[#00E5FF]">{selectedAtom.progress}%</span>
                    </div>
                    <div className="h-1.5 bg-[#1E3A5F] rounded-full overflow-hidden">
                      <div className="h-full rounded-full bg-[#00E5FF] transition-all" style={{ width: `${selectedAtom.progress}%` }} />
                    </div>
                  </div>
                )}

                {/* Prerequisites */}
                {selectedAtom.prerequisites.length > 0 && (
                  <div className="mt-2">
                    <p className="text-[#7A8BA5] text-xs mb-1">前置知识：</p>
                    <div className="flex flex-wrap gap-1">
                      {selectedAtom.prerequisites.map((pid) => {
                        const pa = atomMap.get(pid);
                        if (!pa) return null;
                        return (
                          <span key={pid} className="px-2 py-0.5 bg-[#111D32] rounded text-xs text-[#E0E8F0]">
                            {pa.title}
                          </span>
                        );
                      })}
                    </div>
                  </div>
                )}

                <button
                  onClick={() => onAtomClick(selectedAtom)}
                  className="mt-3 w-full py-2.5 bg-gradient-to-r from-[#00E5FF] to-[#4A9EFF] text-[#050505] rounded-lg text-sm font-bold hover:brightness-110 transition-all flex items-center justify-center gap-2"
                >
                  <Sparkles size={14} /> 查看详情
                </button>
              </div>
            </div>
          )}

          {/* Hover tooltip */}
          {tooltip && !selectedNode && (
            <div
              className="absolute pointer-events-none z-30 px-3 py-2 rounded-lg bg-[rgba(10,22,40,0.95)] backdrop-blur-xl border border-[#00E5FF] shadow-lg"
              style={{ left: tooltip.x, top: tooltip.y }}
            >
              <p className="text-[#E0E8F0] text-sm font-medium">{tooltip.node.title}</p>
              <p className="text-[#00E5FF] text-xs">{getNodeCategory(tooltip.node)} · {DIFF_LABEL[tooltip.node.difficulty]}</p>
            </div>
          )}

          {/* Hint */}
          {!selectedNode && !tooltip && (
            <div className="absolute bottom-4 right-4 z-10">
              <div className="flex items-center gap-2 text-[#7A8BA5] text-xs bg-[rgba(10,22,40,0.8)] backdrop-blur-sm px-3 py-2 rounded-lg border border-[#1E3A5F]">
                <Target size={14} />
                {viewMode === "layer" ? "点击节点查看学习路径，拖动空白处平移" : "点击节点查看学习路径，拖拽调整布局"}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
