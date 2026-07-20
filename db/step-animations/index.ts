/* 分步动画汇总：atom_id → StepAnimationData JSON 字符串
 * 新增动画时在下方 import 并加入映射即可。
 */
import { stackOverflowAnim } from "./stack-overflow";
import { peStructureAnim } from "./pe-structure";
import { disassemblyAnim } from "./disassembly";
import { breakpointAnim } from "./breakpoint";
import { packerAnim } from "./packer";
import { dllInjectionAnim } from "./dll-injection";
import { heapBasicsAnim } from "./heap-basics";
import { uafAnim } from "./uaf";
import { formatStringAnim } from "./format-string";
import { integerOverflowAnim } from "./integer-overflow";
import { ropChainAnim } from "./rop-chain";
import { shellcodeAnim } from "./shellcode";
import { stackCanaryAnim } from "./stack-canary";
import { nxDepAnim } from "./nx-dep";
import { aslrAnim } from "./aslr";

export const stepAnimations: Record<number, string> = {
  17: peStructureAnim,
  21: disassemblyAnim,
  26: breakpointAnim,
  31: packerAnim,
  40: dllInjectionAnim,
  45: stackOverflowAnim,
  49: heapBasicsAnim,
  51: uafAnim,
  53: formatStringAnim,
  55: integerOverflowAnim,
  61: ropChainAnim,
  63: shellcodeAnim,
  71: stackCanaryAnim,
  72: nxDepAnim,
  73: aslrAnim,
};
