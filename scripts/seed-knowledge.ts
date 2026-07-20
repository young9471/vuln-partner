import mysql from "mysql2/promise";

// 知识体系设计：《软件逆向与漏洞分析利用》
// 参考科大讯飞AI精准学：知识图谱 + 前测评测 + 个性化推荐

const knowledgeTree = {
  categories: [
    // 一级分类
    { id: 1, name: "基础知识", description: "逆向工程与漏洞分析的基础理论", parentId: null, order: 1 },
    { id: 2, name: "逆向工程技术", description: "静态分析、动态调试、脱壳等核心技术", parentId: null, order: 2 },
    { id: 3, name: "漏洞分析与利用", description: "漏洞发现、分析与利用技术", parentId: null, order: 3 },
    { id: 4, name: "漏洞防御与修复", description: "安全编码、漏洞修复与防护技术", parentId: null, order: 4 },
    { id: 5, name: "实战应用", description: "CTF竞赛、真实案例与工具开发", parentId: null, order: 5 },

    // 二级分类 - 基础知识
    { id: 11, name: "计算机体系结构", description: "CPU架构、内存模型、指令集", parentId: 1, order: 1 },
    { id: 12, name: "汇编语言", description: "x86/x64汇编指令与编程", parentId: 1, order: 2 },
    { id: 13, name: "操作系统原理", description: "进程管理、内存管理、文件系统", parentId: 1, order: 3 },
    { id: 14, name: "编译原理", description: "编译过程、中间代码、优化技术", parentId: 1, order: 4 },
    { id: 15, name: "PE/ELF文件格式", description: "可执行文件结构与解析", parentId: 1, order: 5 },

    // 二级分类 - 逆向工程技术
    { id: 21, name: "静态分析基础", description: "反汇编、控制流分析、数据流分析", parentId: 2, order: 1 },
    { id: 22, name: "动态调试技术", description: "断点调试、内存监控、API Hook", parentId: 2, order: 2 },
    { id: 23, name: "脱壳技术", description: "UPX、ASPack、VMProtect等脱壳", parentId: 2, order: 3 },
    { id: 24, name: "反调试技术", description: "反调试检测、反虚拟机、反沙箱", parentId: 2, order: 4 },
    { id: 25, name: "代码注入", description: "DLL注入、APC注入、反射注入", parentId: 2, order: 5 },

    // 二级分类 - 漏洞分析与利用
    { id: 31, name: "栈溢出漏洞", description: "栈溢出原理、利用与防御", parentId: 3, order: 1 },
    { id: 32, name: "堆溢出漏洞", description: "堆溢出原理、利用技术", parentId: 3, order: 2 },
    { id: 33, name: "格式化字符串漏洞", description: "格式化字符串攻击与利用", parentId: 3, order: 3 },
    { id: 34, name: "整数溢出漏洞", description: "整数溢出类型与利用", parentId: 3, order: 4 },
    { id: 35, name: "UAF漏洞", description: "Use-After-Free漏洞分析", parentId: 3, order: 5 },
    { id: 36, name: "ROP链构造", description: "返回导向编程技术", parentId: 3, order: 6 },
    { id: 37, name: "Shellcode开发", description: "Shellcode编写与编码", parentId: 3, order: 7 },

    // 二级分类 - 漏洞防御与修复
    { id: 41, name: "安全编码规范", description: "安全编码最佳实践", parentId: 4, order: 1 },
    { id: 42, name: "栈保护技术", description: "Stack Canary、NX、ASLR", parentId: 4, order: 2 },
    { id: 43, name: "堆保护技术", description: "Safe unlinking、Cookie、Quarantine", parentId: 4, order: 3 },
    { id: 44, name: "控制流完整性", description: "CFI、Shadow Stack", parentId: 4, order: 4 },
    { id: 45, name: "漏洞修复方案", description: "补丁开发、热修复", parentId: 4, order: 5 },

    // 二级分类 - 实战应用
    { id: 51, name: "CTF竞赛", description: "PWN、RE、Crypto等竞赛题型", parentId: 5, order: 1 },
    { id: 52, name: "真实漏洞案例", description: "Log4Shell、Heartbleed等经典案例", parentId: 5, order: 2 },
    { id: 53, name: "工具开发", description: "逆向工具、漏洞扫描器开发", parentId: 5, order: 3 },
    { id: 54, name: "恶意代码分析", description: "病毒、木马、蠕虫分析", parentId: 5, order: 4 },
  ],

  // 100+ 知识原子
  atoms: [
    // ========== 基础知识模块 (20个) ==========
    // 计算机体系结构
    { id: 1, categoryId: 11, title: "CPU架构基础", difficulty: "easy", time: 30, order: 1,
      content: "学习CPU的基本组成：ALU、寄存器、控制单元。理解指令执行周期：取指、译码、执行、写回。",
      prompt: "请讲解CPU架构的基础知识，包括ALU、寄存器和指令执行周期。", tags: ["CPU", "架构"] },
    { id: 2, categoryId: 11, title: "内存层次结构", difficulty: "easy", time: 25, order: 2,
      content: "理解寄存器、L1/L2/L3缓存、主存、磁盘的层次关系。掌握缓存命中率和性能影响。",
      prompt: "请讲解计算机内存层次结构，从寄存器到磁盘的各级存储特点。", tags: ["内存", "缓存"] },
    { id: 3, categoryId: 11, title: "x86指令集架构", difficulty: "medium", time: 40, order: 3,
      content: "学习x86指令集的基本分类：数据传送、算术运算、逻辑运算、控制转移。掌握常用指令。",
      prompt: "请讲解x86指令集架构的主要指令分类和常用指令。", tags: ["x86", "指令集"] },
    { id: 4, categoryId: 11, title: "寻址模式详解", difficulty: "medium", time: 35, order: 4,
      content: "掌握立即寻址、寄存器寻址、直接寻址、间接寻址、基址变址寻址等模式。",
      prompt: "请详细讲解x86的各种寻址模式及其使用场景。", tags: ["寻址", "汇编"] },

    // 汇编语言
    { id: 5, categoryId: 12, title: "汇编语言基础语法", difficulty: "easy", time: 30, order: 1,
      content: "学习汇编语言的基本语法：指令格式、操作数、标签、伪指令。",
      prompt: "请讲解汇编语言的基础语法，包括指令格式和伪指令。", tags: ["汇编", "语法"] },
    { id: 6, categoryId: 12, title: "寄存器使用规范", difficulty: "easy", time: 25, order: 2,
      content: "掌握通用寄存器(EAX-EDX)、变址寄存器(ESI/EDI)、指针寄存器(EBP/ESP)的用途。",
      prompt: "请讲解x86寄存器的分类和使用规范。", tags: ["寄存器", "x86"] },
    { id: 7, categoryId: 12, title: "栈操作与调用约定", difficulty: "medium", time: 40, order: 3,
      content: "理解栈的工作原理：push/pop指令。掌握cdecl、stdcall、fastcall等调用约定。",
      prompt: "请讲解栈操作指令和常见的函数调用约定。", tags: ["栈", "调用约定"] },
    { id: 8, categoryId: 12, title: "条件跳转与循环", difficulty: "medium", time: 35, order: 4,
      content: "掌握条件码标志位(ZF/CF/SF/OF)和条件跳转指令(je/jne/jl/jg等)。",
      prompt: "请讲解汇编中的条件跳转指令和循环实现。", tags: ["跳转", "循环"] },
    { id: 9, categoryId: 12, title: "函数调用与栈帧", difficulty: "hard", time: 45, order: 5,
      content: "理解函数调用过程：prologue/epilogue、栈帧布局、局部变量、参数传递。",
      prompt: "请详细讲解函数调用过程中的栈帧结构和执行流程。", tags: ["函数", "栈帧"] },

    // 操作系统原理
    { id: 10, categoryId: 13, title: "进程与线程", difficulty: "medium", time: 35, order: 1,
      content: "理解进程和线程的概念、状态转换、调度算法。掌握进程间通信方式。",
      prompt: "请讲解操作系统中进程和线程的概念及区别。", tags: ["进程", "线程"] },
    { id: 11, categoryId: 13, title: "虚拟内存管理", difficulty: "hard", time: 45, order: 2,
      content: "掌握虚拟地址空间、页表、TLB、缺页中断。理解内存映射和共享内存。",
      prompt: "请详细讲解虚拟内存管理机制，包括页表和地址转换。", tags: ["虚拟内存", "页表"] },
    { id: 12, categoryId: 13, title: "Windows内核架构", difficulty: "hard", time: 50, order: 3,
      content: "了解Windows内核组件：HAL、内核、执行体、子系统。掌握用户态与内核态切换。",
      prompt: "请讲解Windows操作系统的内核架构和用户态/内核态切换。", tags: ["Windows", "内核"] },
    { id: 13, categoryId: 13, title: "Linux内核架构", difficulty: "hard", time: 50, order: 4,
      content: "了解Linux内核模块、系统调用接口、VFS、进程调度。掌握内核模块开发。",
      prompt: "请讲解Linux内核架构和系统调用机制。", tags: ["Linux", "内核"] },

    // 编译原理
    { id: 14, categoryId: 14, title: "编译过程概述", difficulty: "easy", time: 30, order: 1,
      content: "理解编译的六个阶段：词法分析、语法分析、语义分析、中间代码生成、优化、目标代码生成。",
      prompt: "请讲解编译器的基本工作流程和各阶段任务。", tags: ["编译", "流程"] },
    { id: 15, categoryId: 14, title: "中间表示(IR)", difficulty: "medium", time: 40, order: 2,
      content: "掌握三地址码、SSA形式、控制流图(CFG)。理解LLVM IR。",
      prompt: "请讲解编译器的中间表示形式，特别是SSA和CFG。", tags: ["IR", "SSA"] },
    { id: 16, categoryId: 14, title: "代码优化技术", difficulty: "hard", time: 45, order: 3,
      content: "了解常量折叠、死代码消除、循环优化、内联展开等优化技术。",
      prompt: "请讲解编译器常用的代码优化技术。", tags: ["优化", "编译器"] },

    // PE/ELF文件格式
    { id: 17, categoryId: 15, title: "PE文件结构", difficulty: "medium", time: 40, order: 1,
      content: "掌握PE文件头、节表、导入表、导出表、重定位表。理解PE加载过程。",
      prompt: "请详细讲解Windows PE文件结构的各个组成部分。", tags: ["PE", "Windows"] },
    { id: 18, categoryId: 15, title: "ELF文件结构", difficulty: "medium", time: 40, order: 2,
      content: "掌握ELF文件头、程序头、节头、符号表、字符串表。理解ELF加载过程。",
      prompt: "请详细讲解Linux ELF文件结构的各个组成部分。", tags: ["ELF", "Linux"] },
    { id: 19, categoryId: 15, title: "导入表与导出表", difficulty: "hard", time: 45, order: 3,
      content: "理解DLL的导入/导出机制。掌握IAT/EAT的结构和修改方法。",
      prompt: "请讲解PE文件中导入表和导出表的结构与作用。", tags: ["IAT", "EAT"] },
    { id: 20, categoryId: 15, title: "重定位与地址无关代码", difficulty: "hard", time: 45, order: 4,
      content: "理解重定位表的作用。掌握PIC/PIE的编译和运行原理。",
      prompt: "请讲解重定位机制和地址无关代码的编译原理。", tags: ["重定位", "PIC"] },

    // ========== 逆向工程技术模块 (25个) ==========
    // 静态分析基础
    { id: 21, categoryId: 21, title: "反汇编原理", difficulty: "medium", time: 35, order: 1,
      content: "理解反汇编的过程：字节码到汇编指令的转换。掌握线性扫描和递归下降反汇编。",
      prompt: "请讲解反汇编的基本原理和常用算法。", tags: ["反汇编", "静态分析"] },
    { id: 22, categoryId: 21, title: "控制流分析", difficulty: "hard", time: 45, order: 2,
      content: "掌握控制流图(CFG)的构建。理解基本块、支配节点、循环检测。",
      prompt: "请讲解控制流图的构建方法和基本分析技术。", tags: ["CFG", "控制流"] },
    { id: 23, categoryId: 21, title: "数据流分析", difficulty: "hard", time: 50, order: 3,
      content: "掌握到达定值、可用表达式、活跃变量等数据流分析。理解污点分析。",
      prompt: "请讲解数据流分析的基本概念和污点分析技术。", tags: ["数据流", "污点分析"] },
    { id: 24, categoryId: 21, title: "IDA Pro使用", difficulty: "medium", time: 40, order: 4,
      content: "掌握IDA Pro的基本操作：导航、交叉引用、函数识别、类型恢复。",
      prompt: "请讲解IDA Pro的基本使用方法和常用快捷键。", tags: ["IDA", "工具"] },
    { id: 25, categoryId: 21, title: "Ghidra使用", difficulty: "medium", time: 40, order: 5,
      content: "掌握Ghidra的基本操作：反编译、数据类型管理、脚本编写。",
      prompt: "请讲解Ghidra的基本使用方法和反编译功能。", tags: ["Ghidra", "工具"] },

    // 动态调试技术
    { id: 26, categoryId: 22, title: "断点调试原理", difficulty: "medium", time: 35, order: 1,
      content: "理解软件断点(INT3)和硬件断点的实现原理。掌握条件断点的使用。",
      prompt: "请讲解断点调试的实现原理和类型。", tags: ["断点", "调试"] },
    { id: 27, categoryId: 22, title: "OllyDbg/x64dbg使用", difficulty: "medium", time: 40, order: 2,
      content: "掌握调试器的基本操作：单步跟踪、内存查看、寄存器修改、调用栈分析。",
      prompt: "请讲解x64dbg调试器的基本使用方法。", tags: ["x64dbg", "调试器"] },
    { id: 28, categoryId: 22, title: "GDB调试技术", difficulty: "medium", time: 40, order: 3,
      content: "掌握GDB的基本命令：break、step、next、print、backtrace。了解GDB脚本。",
      prompt: "请讲解GDB调试器的常用命令和高级技巧。", tags: ["GDB", "Linux"] },
    { id: 29, categoryId: 22, title: "API Hook技术", difficulty: "hard", time: 45, order: 4,
      content: "理解IAT Hook、Inline Hook、VTable Hook的实现原理。掌握Hook的检测与恢复。",
      prompt: "请讲解API Hook的实现原理和常见类型。", tags: ["Hook", "API"] },
    { id: 30, categoryId: 22, title: "内存dump与分析", difficulty: "hard", time: 45, order: 5,
      content: "掌握进程内存dump方法。理解内存搜索、模式匹配、字符串提取。",
      prompt: "请讲解进程内存dump和分析的技术方法。", tags: ["内存", "dump"] },

    // 脱壳技术
    { id: 31, categoryId: 23, title: "壳的基本原理", difficulty: "medium", time: 35, order: 1,
      content: "理解加壳的目的：代码压缩、反调试、保护代码。掌握壳的分类：压缩壳、加密壳、虚拟机壳。",
      prompt: "请讲解程序加壳的基本原理和分类。", tags: ["壳", "保护"] },
    { id: 32, categoryId: 23, title: "UPX脱壳", difficulty: "easy", time: 30, order: 2,
      content: "掌握UPX壳的特征识别和脱壳方法。理解UPX的压缩算法和解压流程。",
      prompt: "请讲解UPX壳的脱壳方法和步骤。", tags: ["UPX", "脱壳"] },
    { id: 33, categoryId: 23, title: "ASPack脱壳", difficulty: "medium", time: 40, order: 3,
      content: "掌握ASPack壳的特征和脱壳技术。理解SFX自解压原理。",
      prompt: "请讲解ASPack壳的脱壳技术。", tags: ["ASPack", "脱壳"] },
    { id: 34, categoryId: 23, title: "VMProtect分析", difficulty: "hard", time: 50, order: 4,
      content: "了解VMProtect的虚拟机保护原理。掌握VM指令识别和还原技术。",
      prompt: "请讲解VMProtect虚拟机保护的原理和分析方法。", tags: ["VMProtect", "虚拟机"] },
    { id: 35, categoryId: 23, title: "内存dump脱壳法", difficulty: "hard", time: 45, order: 5,
      content: "掌握在内存中dump已解压代码的方法。理解OEP定位和Import重建。",
      prompt: "请讲解内存dump脱壳法的原理和步骤。", tags: ["dump", "OEP"] },

    // 反调试技术
    { id: 36, categoryId: 24, title: "反调试检测原理", difficulty: "hard", time: 45, order: 1,
      content: "理解IsDebuggerPresent、NtQueryInformationProcess等反调试API。掌握检测方法。",
      prompt: "请讲解常见的反调试检测技术和绕过方法。", tags: ["反调试", "检测"] },
    { id: 37, categoryId: 24, title: "时间检测反调试", difficulty: "medium", time: 35, order: 2,
      content: "掌握GetTickCount、QueryPerformanceCounter等时间检测方法。理解时间差异检测。",
      prompt: "请讲解基于时间检测的反调试技术。", tags: ["时间", "反调试"] },
    { id: 38, categoryId: 24, title: "反虚拟机技术", difficulty: "hard", time: 45, order: 3,
      content: "了解VMware/VirtualBox的特征检测方法。掌握CPUID、注册表、文件特征检测。",
      prompt: "请讲解反虚拟机检测的技术和绕过方法。", tags: ["虚拟机", "反检测"] },
    { id: 39, categoryId: 24, title: "反沙箱技术", difficulty: "hard", time: 45, order: 4,
      content: "理解沙箱环境的特征检测。掌握用户交互检测、环境指纹识别。",
      prompt: "请讲解反沙箱检测技术和 evasion 方法。", tags: ["沙箱", "evasion"] },

    // 代码注入
    { id: 40, categoryId: 25, title: "DLL注入原理", difficulty: "hard", time: 45, order: 1,
      content: "掌握CreateRemoteThread + LoadLibrary注入法。理解进程权限和Session隔离。",
      prompt: "请讲解DLL注入的基本原理和实现方法。", tags: ["DLL", "注入"] },
    { id: 41, categoryId: 25, title: "APC注入技术", difficulty: "hard", time: 45, order: 2,
      content: "理解APC(Asynchronous Procedure Call)机制。掌握QueueUserAPC注入法。",
      prompt: "请讲解APC注入技术的原理和实现。", tags: ["APC", "注入"] },
    { id: 42, categoryId: 25, title: "反射式DLL注入", difficulty: "hard", time: 50, order: 3,
      content: "掌握反射式DLL的原理：DLL自己加载自己。理解Bootstrap代码的编写。",
      prompt: "请讲解反射式DLL注入的原理和实现方法。", tags: ["反射", "DLL"] },
    { id: 43, categoryId: 25, title: "进程镂空技术", difficulty: "hard", time: 50, order: 4,
      content: "理解Process Hollowing的原理：创建挂起进程→替换内存→恢复执行。",
      prompt: "请讲解进程镂空(Process Hollowing)技术的原理。", tags: ["Process", "Hollowing"] },
    { id: 44, categoryId: 25, title: "代码注入检测", difficulty: "hard", time: 45, order: 5,
      content: "掌握注入行为的检测方法：模块遍历、内存扫描、行为监控。",
      prompt: "请讲解代码注入行为的检测技术。", tags: ["检测", "防御"] },

    // ========== 漏洞分析与利用模块 (30个) ==========
    // 栈溢出漏洞
    { id: 45, categoryId: 31, title: "栈溢出原理", difficulty: "medium", time: 40, order: 1,
      content: "理解栈溢出的根本原因：缓冲区边界检查缺失。掌握strcpy/gets等危险函数。",
      prompt: "请讲解栈溢出漏洞的产生原理和触发条件。", tags: ["栈溢出", "原理"] },
    { id: 46, categoryId: 31, title: "栈溢出利用基础", difficulty: "hard", time: 50, order: 2,
      content: "掌握覆盖返回地址的基本利用方法。理解EIP控制和shellcode跳转。",
      prompt: "请讲解栈溢出漏洞的基本利用方法。", tags: ["利用", "EIP"] },
    { id: 47, categoryId: 31, title: "偏移量计算", difficulty: "hard", time: 45, order: 3,
      content: "掌握缓冲区到返回地址的偏移计算方法。理解pattern_create/pattern_offset工具。",
      prompt: "请讲解如何计算栈溢出利用中的偏移量。", tags: ["偏移", "计算"] },
    { id: 48, categoryId: 31, title: "Bad Character处理", difficulty: "hard", time: 45, order: 4,
      content: "理解bad character对shellcode的影响。掌握编码和规避技术。",
      prompt: "请讲解如何处理shellcode中的bad character。", tags: ["badchar", "编码"] },

    // 堆溢出漏洞
    { id: 49, categoryId: 32, title: "堆管理原理", difficulty: "hard", time: 50, order: 1,
      content: "理解Windows heap和glibc malloc的实现。掌握chunk结构和free list。",
      prompt: "请讲解堆内存管理的基本原理和数据结构。", tags: ["堆", "malloc"] },
    { id: 50, categoryId: 32, title: "堆溢出利用", difficulty: "hard", time: 50, order: 2,
      content: "掌握堆溢出覆盖chunk header的利用方法。理解unlink攻击和VTable覆盖。",
      prompt: "请讲解堆溢出漏洞的利用技术。", tags: ["堆溢出", "利用"] },
    { id: 51, categoryId: 32, title: "Use-After-Free", difficulty: "hard", time: 50, order: 3,
      content: "理解UAF漏洞的产生条件：释放后继续使用。掌握dangling pointer攻击。",
      prompt: "请讲解Use-After-Free漏洞的原理和利用方法。", tags: ["UAF", "dangling"] },
    { id: 52, categoryId: 32, title: "Double-Free", difficulty: "hard", time: 45, order: 4,
      content: "理解double-free的危害：堆损坏、任意地址写。掌握利用条件。",
      prompt: "请讲解Double-Free漏洞的原理和利用方法。", tags: ["double-free", "堆损坏"] },

    // 格式化字符串漏洞
    { id: 53, categoryId: 33, title: "格式化字符串原理", difficulty: "medium", time: 40, order: 1,
      content: "理解printf系列函数的格式化机制。掌握%n和%x的使用。",
      prompt: "请讲解格式化字符串漏洞的原理。", tags: ["printf", "格式化"] },
    { id: 54, categoryId: 33, title: "任意地址写", difficulty: "hard", time: 50, order: 2,
      content: "掌握使用%n实现任意地址写入的技术。理解短写和精确写。",
      prompt: "请讲解如何使用格式化字符串实现任意地址写入。", tags: ["任意写", "%n"] },

    // 整数溢出漏洞
    { id: 55, categoryId: 34, title: "整数溢出类型", difficulty: "medium", time: 35, order: 1,
      content: "理解整数溢出、整数截断、符号错误。掌握溢出检测条件。",
      prompt: "请讲解整数溢出的类型和检测方法。", tags: ["整数溢出", "类型"] },
    { id: 56, categoryId: 34, title: "整数溢出利用", difficulty: "hard", time: 45, order: 2,
      content: "掌握整数溢出导致缓冲区溢出的利用链。理解长度检查绕过。",
      prompt: "请讲解整数溢出漏洞的利用方法。", tags: ["利用", "绕过"] },

    // UAF漏洞
    { id: 57, categoryId: 35, title: "UAF漏洞原理", difficulty: "hard", time: 50, order: 1,
      content: "深入理解UAF的产生机制：引用计数错误、生命周期管理失误。",
      prompt: "请深入讲解UAF漏洞的产生原理。", tags: ["UAF", "原理"] },
    { id: 58, categoryId: 35, title: "UAF利用技术", difficulty: "hard", time: 50, order: 2,
      content: "掌握UAF的利用方法：堆喷射、类型混淆、虚表劫持。",
      prompt: "请讲解UAF漏洞的利用技术和堆喷射。", tags: ["堆喷射", "利用"] },

    // ROP链构造
    { id: 59, categoryId: 36, title: "ROP原理", difficulty: "hard", time: 50, order: 1,
      content: "理解Return-Oriented Programming的核心思想：代码复用。掌握gadget概念。",
      prompt: "请讲解ROP(Return-Oriented Programming)的基本原理。", tags: ["ROP", "gadget"] },
    { id: 60, categoryId: 36, title: "Gadget寻找", difficulty: "hard", time: 50, order: 2,
      content: "掌握使用ROPgadget、ropper等工具搜索gadget。理解gadget分类。",
      prompt: "请讲解如何搜索和选择ROP gadget。", tags: ["ROPgadget", "搜索"] },
    { id: 61, categoryId: 36, title: "ROP链构造", difficulty: "hard", time: 55, order: 3,
      content: "掌握构造ROP链实现mprotect+shellcode、execve等方法。",
      prompt: "请讲解如何构造完整的ROP链。", tags: ["ROP链", "构造"] },
    { id: 62, categoryId: 36, title: "BROP技术", difficulty: "hard", time: 55, order: 4,
      content: "理解Blind ROP的原理：在无二进制情况下构造ROP链。掌握stop gadget识别。",
      prompt: "请讲解BROP(Blind ROP)技术的原理。", tags: ["BROP", "blind"] },

    // Shellcode开发
    { id: 63, categoryId: 37, title: "Shellcode基础", difficulty: "hard", time: 45, order: 1,
      content: "理解shellcode的本质：位置无关的机器码。掌握编写规范和约束。",
      prompt: "请讲解shellcode的基本概念和编写规范。", tags: ["shellcode", "基础"] },
    { id: 64, categoryId: 37, title: "Linux Shellcode", difficulty: "hard", time: 50, order: 2,
      content: "掌握Linux下execve shellcode的编写。理解系统调用和寄存器约定。",
      prompt: "请讲解Linux shellcode的编写方法。", tags: ["Linux", "shellcode"] },
    { id: 65, categoryId: 37, title: "Windows Shellcode", difficulty: "hard", time: 55, order: 3,
      content: "掌握Windows下shellcode的编写：PEB遍历、API哈希、LoadLibrary。",
      prompt: "请讲解Windows shellcode的编写技术。", tags: ["Windows", "shellcode"] },
    { id: 66, categoryId: 37, title: "Shellcode编码", difficulty: "hard", time: 50, order: 4,
      content: "掌握XOR、Alpha、Unicode等编码方法。理解解码器的编写。",
      prompt: "请讲解shellcode编码技术和解码器编写。", tags: ["编码", "解码器"] },
    { id: 67, categoryId: 37, title: "多态Shellcode", difficulty: "hard", time: 55, order: 5,
      content: "理解多态shellcode的原理：每次运行解码器不同。掌握 metamorphic 技术。",
      prompt: "请讲解多态shellcode的实现原理。", tags: ["多态", "metamorphic"] },

    // ========== 漏洞防御与修复模块 (20个) ==========
    // 安全编码规范
    { id: 68, categoryId: 41, title: "安全编码基本原则", difficulty: "easy", time: 30, order: 1,
      content: "掌握安全编码的核心理念：最小权限、纵深防御、失败安全。",
      prompt: "请讲解安全编码的基本原则和最佳实践。", tags: ["安全编码", "原则"] },
    { id: 69, categoryId: 41, title: "输入验证", difficulty: "medium", time: 35, order: 2,
      content: "掌握输入验证的方法：白名单、黑名单、长度检查、类型检查。",
      prompt: "请讲解输入验证的最佳实践。", tags: ["输入验证", "白名单"] },
    { id: 70, categoryId: 41, title: "安全函数使用", difficulty: "medium", time: 35, order: 3,
      content: "掌握安全替代函数：strlcpy、snprintf、strtok_r等。理解不安全函数的危害。",
      prompt: "请讲解C/C++中安全函数的使用方法。", tags: ["安全函数", "strlcpy"] },

    // 栈保护技术
    { id: 71, categoryId: 42, title: "Stack Canary", difficulty: "medium", time: 40, order: 1,
      content: "理解Stack Canary的原理：在返回地址前放置随机值。掌握Canary的泄露与绕过。",
      prompt: "请讲解Stack Canary保护机制的原理和绕过方法。", tags: ["Canary", "栈保护"] },
    { id: 72, categoryId: 42, title: "NX/DEP保护", difficulty: "medium", time: 40, order: 2,
      content: "理解NX(No-eXecute)位的作用：禁止执行数据段。掌握NX绕过技术。",
      prompt: "请讲解NX/DEP保护机制和绕过技术。", tags: ["NX", "DEP"] },
    { id: 73, categoryId: 42, title: "ASLR技术", difficulty: "hard", time: 45, order: 3,
      content: "理解ASLR的原理：随机化代码段、堆栈、库的基址。掌握ASLR绕过方法。",
      prompt: "请讲解ASLR地址空间布局随机化的原理和绕过。", tags: ["ASLR", "随机化"] },
    { id: 74, categoryId: 42, title: "CFI控制流完整性", difficulty: "hard", time: 50, order: 4,
      content: "理解CFI的原理：限制间接跳转的目标。掌握forward/backward CFI。",
      prompt: "请讲解控制流完整性(CFI)技术的原理。", tags: ["CFI", "控制流"] },

    // 堆保护技术
    { id: 75, categoryId: 43, title: "Safe Unlinking", difficulty: "hard", time: 45, order: 1,
      content: "理解safe unlinking的原理：在chunkunlink时进行完整性检查。",
      prompt: "请讲解堆保护中的safe unlinking技术。", tags: ["safe unlinking", "堆保护"] },
    { id: 76, categoryId: 43, title: "Heap Cookie", difficulty: "hard", time: 45, order: 2,
      content: "理解heap cookie的原理：在chunk间放置随机值检测溢出。",
      prompt: "请讲解heap cookie保护机制的原理。", tags: ["heap cookie", "保护"] },
    { id: 77, categoryId: 43, title: "Quarantine机制", difficulty: "hard", time: 50, order: 3,
      content: "理解quarantine的原理：延迟释放内存，检测UAF。掌握GWP-ASan。",
      prompt: "请讲解堆quarantine机制和GWP-ASan技术。", tags: ["quarantine", "GWP-ASan"] },

    // 控制流完整性
    { id: 78, categoryId: 44, title: "Shadow Stack", difficulty: "hard", time: 50, order: 1,
      content: "理解shadow stack的原理：维护独立的返回地址栈。掌握CET技术。",
      prompt: "请讲解Shadow Stack和Intel CET技术的原理。", tags: ["shadow stack", "CET"] },
    { id: 79, categoryId: 44, title: "IBT间接分支跟踪", difficulty: "hard", time: 50, order: 2,
      content: "理解IBT的原理：限制间接调用的目标必须是ENDBR指令。",
      prompt: "请讲解间接分支跟踪(IBT)技术的原理。", tags: ["IBT", "ENDBR"] },

    // 漏洞修复方案
    { id: 80, categoryId: 45, title: "补丁开发流程", difficulty: "medium", time: 40, order: 1,
      content: "掌握漏洞修复的标准流程：定位、分析、修复、测试、发布。",
      prompt: "请讲解漏洞补丁开发的标准流程。", tags: ["补丁", "修复"] },
    { id: 81, categoryId: 45, title: "热修复技术", difficulty: "hard", time: 50, order: 2,
      content: "理解热修复的原理：不重启应用的情况下修复漏洞。掌握Kpatch/livepatch。",
      prompt: "请讲解内核热修复技术的原理和实现。", tags: ["热修复", "kpatch"] },

    // ========== 实战应用模块 (25个) ==========
    // CTF竞赛
    { id: 82, categoryId: 51, title: "CTF PWN基础", difficulty: "medium", time: 40, order: 1,
      content: "了解CTF PWN题型的特点。掌握常见漏洞类型的识别和利用。",
      prompt: "请讲解CTF PWN题型的特点和解题思路。", tags: ["CTF", "PWN"] },
    { id: 83, categoryId: 51, title: "CTF RE基础", difficulty: "medium", time: 40, order: 2,
      content: "了解CTF RE题型的特点。掌握逆向分析的基本方法和工具。",
      prompt: "请讲解CTF RE逆向题的解题方法。", tags: ["CTF", "RE"] },
    { id: 84, categoryId: 51, title: "PWN题解题技巧", difficulty: "hard", time: 50, order: 3,
      content: "掌握PWN题的通用解题流程：检查保护→找漏洞→构造利用。",
      prompt: "请讲解CTF PWN题的通用解题技巧。", tags: ["PWN", "技巧"] },
    { id: 85, categoryId: 51, title: "Kernel PWN", difficulty: "hard", time: 55, order: 4,
      content: "了解内核漏洞的类型。掌握内核提权和KASLR绕过。",
      prompt: "请讲解CTF Kernel PWN的基本技术。", tags: ["Kernel", "PWN"] },

    // 真实漏洞案例
    { id: 86, categoryId: 52, title: "Log4Shell分析", difficulty: "hard", time: 50, order: 1,
      content: "深入分析CVE-2021-44228：JNDI注入、利用链、影响范围、修复方案。",
      prompt: "请详细分析Log4Shell漏洞(CVE-2021-44228)。", tags: ["Log4Shell", "CVE"] },
    { id: 87, categoryId: 52, title: "Heartbleed分析", difficulty: "hard", time: 50, order: 2,
      content: "深入分析CVE-2014-0160：TLS心跳扩展、内存泄露、利用方法。",
      prompt: "请详细分析Heartbleed漏洞(CVE-2014-0160)。", tags: ["Heartbleed", "TLS"] },
    { id: 88, categoryId: 52, title: "EternalBlue分析", difficulty: "hard", time: 55, order: 3,
      content: "深入分析MS17-010：SMB协议、内核溢出、永恒之蓝利用链。",
      prompt: "请详细分析EternalBlue(MS17-010)漏洞。", tags: ["EternalBlue", "SMB"] },
    { id: 89, categoryId: 52, title: "Dirty COW分析", difficulty: "hard", time: 50, order: 4,
      content: "深入分析CVE-2016-5195：竞争条件、写时复制、内核提权。",
      prompt: "请详细分析Dirty COW漏洞(CVE-2016-5195)。", tags: ["Dirty COW", "竞争条件"] },

    // 工具开发
    { id: 90, categoryId: 53, title: "逆向工具开发", difficulty: "hard", time: 50, order: 1,
      content: "掌握使用Python/C开发逆向辅助工具。理解插件系统和自动化。",
      prompt: "请讲解如何开发逆向分析辅助工具。", tags: ["工具开发", "Python"] },
    { id: 91, categoryId: 53, title: "漏洞扫描器开发", difficulty: "hard", time: 55, order: 2,
      content: "掌握漏洞扫描器的设计：指纹识别、漏洞检测、报告生成。",
      prompt: "请讲解漏洞扫描器的设计思路和实现方法。", tags: ["扫描器", "开发"] },
    { id: 92, categoryId: 53, title: "Fuzzer开发", difficulty: "hard", time: 55, order: 3,
      content: "掌握Fuzzing的原理：变异、生成、覆盖率引导。了解AFL/libFuzzer。",
      prompt: "请讲解Fuzzer的开发原理和使用方法。", tags: ["Fuzzer", "AFL"] },

    // 恶意代码分析
    { id: 93, categoryId: 54, title: "恶意代码分类", difficulty: "medium", time: 35, order: 1,
      content: "了解恶意代码的分类：病毒、蠕虫、木马、Rootkit、Ransomware。",
      prompt: "请讲解恶意代码的分类和特征。", tags: ["恶意代码", "分类"] },
    { id: 94, categoryId: 54, title: "静态分析流程", difficulty: "hard", time: 45, order: 2,
      content: "掌握恶意代码静态分析：字符串提取、PE分析、反汇编、特征匹配。",
      prompt: "请讲解恶意代码静态分析的完整流程。", tags: ["静态分析", "恶意代码"] },
    { id: 95, categoryId: 54, title: "动态分析流程", difficulty: "hard", time: 50, order: 3,
      content: "掌握恶意代码动态分析：沙箱环境、行为监控、API调用、网络流量。",
      prompt: "请讲解恶意代码动态分析的技术和方法。", tags: ["动态分析", "沙箱"] },
    { id: 96, categoryId: 54, title: "混淆与对抗", difficulty: "hard", time: 50, order: 4,
      content: "了解恶意代码的混淆技术：代码混淆、加密、虚拟机、反调试。",
      prompt: "请讲解恶意代码的混淆技术和对抗方法。", tags: ["混淆", "对抗"] },

    // 补充知识原子 (达到100+)
    { id: 97, categoryId: 12, title: "x64汇编差异", difficulty: "medium", time: 35, order: 6,
      content: "掌握x64相比x86的变化：新增寄存器、调用约定、地址空间。",
      prompt: "请讲解x64汇编与x86的主要差异。", tags: ["x64", "汇编"] },
    { id: 98, categoryId: 22, title: "内核调试技术", difficulty: "hard", time: 50, order: 6,
      content: "掌握WinDbg的使用：内核调试、崩溃分析、驱动调试。",
      prompt: "请讲解WinDbg内核调试的使用方法。", tags: ["WinDbg", "内核"] },
    { id: 99, categoryId: 31, title: "SEH溢出利用", difficulty: "hard", time: 50, order: 5,
      content: "理解SEH(Safe Exception Handler)的结构和覆盖利用方法。",
      prompt: "请讲解SEH溢出利用的原理和方法。", tags: ["SEH", "异常处理"] },
    { id: 100, categoryId: 36, title: "SigReturn Oriented Programming", difficulty: "hard", time: 55, order: 5,
      content: "理解SROP的原理：利用sigreturn系统调用构造ROP链。",
      prompt: "请讲解SROP(SigReturn Oriented Programming)技术。", tags: ["SROP", "sigreturn"] },
    { id: 101, categoryId: 37, title: "Egg Hunter技术", difficulty: "hard", time: 50, order: 6,
      content: "理解egg hunter的原理：在小空间内搜索大shellcode。",
      prompt: "请讲解egg hunter技术的原理和实现。", tags: ["egg hunter", "shellcode"] },
    { id: 102, categoryId: 42, title: "Shadow Call Stack", difficulty: "hard", time: 45, order: 5,
      content: "理解SCS的原理：在编译器层面保护返回地址。掌握LLVM SCS实现。",
      prompt: "请讲解Shadow Call Stack的实现原理。", tags: ["SCS", "编译器"] },
    { id: 103, categoryId: 51, title: "CTF Crypto基础", difficulty: "medium", time: 40, order: 5,
      content: "了解CTF Crypto题型：古典密码、RSA、AES、哈希碰撞。",
      prompt: "请讲解CTF Crypto密码学题的解题方法。", tags: ["Crypto", "CTF"] },
    { id: 104, categoryId: 52, title: "SolarWinds供应链攻击", difficulty: "hard", time: 55, order: 5,
      content: "深入分析SolarWinds事件：供应链攻击、后门植入、检测与响应。",
      prompt: "请详细分析SolarWinds供应链攻击事件。", tags: ["SolarWinds", "供应链"] },
    { id: 105, categoryId: 53, title: "符号执行工具", difficulty: "hard", time: 50, order: 4,
      content: "掌握符号执行的原理：路径探索、约束求解。了解angr/KLEE。",
      prompt: "请讲解符号执行技术的原理和工具使用。", tags: ["符号执行", "angr"] },
  ],
};

async function seedKnowledgeAtoms() {
  const conn = await mysql.createConnection("mysql://root:demo123@localhost:3306/vuln_partner");

  console.log("=== 清空旧数据 ===");
  await conn.execute("DELETE FROM study_records");
  await conn.execute("DELETE FROM knowledge_atoms");
  await conn.execute("DELETE FROM knowledge_categories");
  console.log("✅ 已清空旧数据\n");

  console.log("=== 插入分类 ===");
  for (const cat of knowledgeTree.categories) {
    await conn.execute(
      "INSERT INTO knowledge_categories (id, name, description, parent_id, `order`, createdAt) VALUES (?, ?, ?, ?, ?, NOW())",
      [cat.id, cat.name, cat.description, cat.parentId, cat.order]
    );
  }
  console.log(`✅ 插入 ${knowledgeTree.categories.length} 个分类\n`);

  console.log("=== 插入知识原子 ===");
  for (const atom of knowledgeTree.atoms) {
    await conn.execute(
      "INSERT INTO knowledge_atoms (id, category_id, title, content, prompt_template, difficulty, tags, estimated_time, `order`, is_published, createdAt, updatedAt) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NOW(), NOW())",
      [atom.id, atom.categoryId, atom.title, atom.content, atom.prompt, atom.difficulty, JSON.stringify(atom.tags || []), atom.time, atom.order, 1]
    );
  }
  console.log(`✅ 插入 ${knowledgeTree.atoms.length} 个知识原子\n`);

  // 验证
  const [catRows] = await conn.execute<mysql.RowDataPacket[]>("SELECT COUNT(*) as cnt FROM knowledge_categories");
  const [atomRows] = await conn.execute<mysql.RowDataPacket[]>("SELECT COUNT(*) as cnt FROM knowledge_atoms");

  console.log("=== 最终统计 ===");
  console.log(`分类总数: ${catRows[0]?.cnt ?? 0}`);
  console.log(`知识原子总数: ${atomRows[0]?.cnt ?? 0}`);

  await conn.end();
  console.log("\n✅ 知识体系种子数据完成！");
}

// 仅当作为独立脚本直接运行时才执行 seed（被 db/seed.ts import 时不触发副作用）
const isDirectRun =
  !!process.argv[1] &&
  import.meta.url.replace(/\\/g, "/").includes(
    process.argv[1].replace(/\\/g, "/").replace(/\.(ts|tsx|js|mjs|cjs)$/, "")
  );

if (isDirectRun) {
  seedKnowledgeAtoms().catch((e) => {
    console.error("错误:", e);
    process.exit(1);
  });
}

export { knowledgeTree };
