/* ── 知识领域共享常量 ─────────────────────────────────────────────
   图谱、清单面板等多处共用的 5 大领域定义（按 categoryId 区间划分） */

export interface DomainDef {
  label: string;
  color: string;
  range: readonly [number, number];
}

export const DOMAINS: DomainDef[] = [
  { label: "基础知识", color: "#00E5FF", range: [11, 15] },
  { label: "逆向工程", color: "#4A9EFF", range: [21, 25] },
  { label: "漏洞利用", color: "#FF5252", range: [31, 37] },
  { label: "安全防御", color: "#00C9A7", range: [41, 45] },
  { label: "实战应用", color: "#FFB300", range: [51, 54] },
];

/** 按 categoryId 找到所属领域 */
export function domainOf(catId: number): DomainDef | undefined {
  return DOMAINS.find((d) => catId >= d.range[0] && catId <= d.range[1]);
}
