(function (global) {
  "use strict";

  var PPTStudio = global.PPTStudio = global.PPTStudio || {};

  var CATEGORIES = [
    { id: "flowchart", name: "流程图与结构", icon: "flowchart" },
    { id: "arrow", name: "箭头与标注", icon: "arrow" },
    { id: "chart", name: "数据图表", icon: "chart" }
  ];

  var PRESETS = [
    // ==================== 流程图与结构 (7 presets) ====================
    {
      id: "fc-horizontal-steps",
      category: "flowchart",
      subType: "horizontal_steps",
      name: "四步项目交付流程",
      description: "经典横向阶段卡片流程，适合项目汇报与方法论拆解",
      themeId: "business_blue",
      title: "数字化项目四阶段交付方法论",
      subtitle: "从业务诊断到规模化落地的全链路推进节奏",
      transparentBg: false,
      showShadow: true,
      cornerRadius: 14,
      fontScale: 1,
      showNumbers: true,
      nodes: [
        { label: "需求洞察", desc: "调研核心痛点与业务指标，对齐目标边界", tag: "W1-W2" },
        { label: "架构设计", desc: "完成方案选型、原型评审与数据建模", tag: "W3-W4" },
        { label: "敏捷开发", desc: "双周迭代交付核心模块并持续自动化测试", tag: "W5-W8" },
        { label: "上线复盘", desc: "灰度发布监控效果，沉淀标准操作手册", tag: "W9-W10" }
      ]
    },
    {
      id: "fc-vertical-timeline",
      category: "flowchart",
      subType: "vertical_timeline",
      name: "年度产品演进路线",
      description: "交错时间轴节点，展示季度里程碑与战略节奏",
      themeId: "violet_pro",
      title: "2026 年度核心产品演进路线图",
      subtitle: "按季度推进平台化能力升级与生态开放",
      transparentBg: false,
      showShadow: true,
      cornerRadius: 14,
      fontScale: 1,
      showNumbers: true,
      nodes: [
        { label: "底座重构升级", desc: "统一云原生微服务网关，响应延迟降低 40%", tag: "2026 Q1" },
        { label: "AI 智能工作流", desc: "上线自然语言生成报表与智能摘要助手", tag: "2026 Q2" },
        { label: "开放平台生态", desc: "发布标准插件 SDK 与企业级权限中心", tag: "2026 Q3" },
        { label: "全球化多区部署", desc: "支持亚太与欧洲节点合规多活容灾", tag: "2026 Q4" }
      ]
    },
    {
      id: "fc-cycle-loop",
      category: "flowchart",
      subType: "cycle_loop",
      name: "增长飞轮闭环模型",
      description: "环形多节点闭环流转，突出持续复利与协同效应",
      themeId: "emerald_academic",
      title: "用户价值增长飞轮闭环",
      subtitle: "以体验驱动留存与口碑裂变的持续正循环",
      transparentBg: false,
      showShadow: true,
      cornerRadius: 14,
      fontScale: 1,
      showNumbers: true,
      nodes: [
        { label: "精准获客", desc: "内容矩阵触达高潜客群", tag: "入口" },
        { label: "首单转化", desc: "极简引导降低使用门槛", tag: "激活" },
        { label: "高频留存", desc: "核心场景粘性持续提升", tag: "留存" },
        { label: "口碑裂变", desc: "老带新机制放大传播", tag: "增长" }
      ]
    },
    {
      id: "fc-pyramid-funnel",
      category: "flowchart",
      subType: "pyramid_funnel",
      name: "战略分层金字塔",
      description: "经典层级金字塔配右侧说明卡，适合战略/能力模型",
      themeId: "business_blue",
      title: "企业数字化能力金字塔模型",
      subtitle: "自下而上夯实基础底座，支撑顶层业务创新",
      transparentBg: false,
      showShadow: true,
      cornerRadius: 12,
      fontScale: 1,
      showNumbers: true,
      nodes: [
        { label: "商业模式创新", desc: "数据驱动新增长曲线与生态变现", tag: "L4 顶层" },
        { label: "智能决策运营", desc: "AI 预测分析与自动化经营驾驶舱", tag: "L3 赋能" },
        { label: "业务中台协同", desc: "打通订单、库存与客户全链路流程", tag: "L2 中台" },
        { label: "云原生数据底座", desc: "高可用算力集群与统一数据治理标准", tag: "L1 底座" }
      ]
    },
    {
      id: "fc-matrix-2x2",
      category: "flowchart",
      subType: "matrix_2x2",
      name: "SWOT 战略四象限",
      description: "四象限对比矩阵，内置要点列表解析与坐标轴",
      themeId: "morandi",
      title: "新业务切入 SWOT 战略评估矩阵",
      subtitle: "综合内部资源禀赋与外部竞争格局制定破局策略",
      transparentBg: false,
      showShadow: true,
      cornerRadius: 14,
      fontScale: 1,
      showNumbers: false,
      nodes: [
        { label: "内部优势", desc: "核心算法自研积累深厚；标杆客户复购率超 92%；交付团队响应敏捷", tag: "S · 优势" },
        { label: "内部短板", desc: "海外渠道覆盖尚浅；标准化 SaaS 文档待完善；大客售前周期偏长", tag: "W · 短板" },
        { label: "外部机会", desc: "行业降本增效需求旺盛；国产化替代政策窗口期；AI 工作流普及加速", tag: "O · 机会" },
        { label: "外部挑战", desc: "头部厂商低价捆绑竞争；客户数据合规要求趋严；需求定制化压力", tag: "T · 威胁" }
      ]
    },
    {
      id: "fc-compare-split",
      category: "flowchart",
      subType: "compare_split",
      name: "方案升级前后对比",
      description: "左右双栏 VS 对比卡片，直观突出升级收益",
      themeId: "coral_energy",
      title: "传统手工流程 vs 智能平台方案",
      subtitle: "核心效率与协同成本全面对比评估",
      transparentBg: false,
      showShadow: true,
      cornerRadius: 14,
      fontScale: 1,
      showNumbers: false,
      nodes: [
        { label: "传统人工模式", desc: "跨部门表格手工汇总，耗时 3 天；口径不统一导致反复核对；异常响应滞后，缺乏实时预警；历史经验依赖个人，难以沉淀复用", tag: "改造前" },
        { label: "智能一体化方案", desc: "系统自动采集汇总，5 分钟出具报告；统一指标口径，数据准确率达 99.8%；异常波动秒级推送责任人；流程模板化沉淀，新人半天上手", tag: "升级后" }
      ]
    },
    {
      id: "fc-org-tree",
      category: "flowchart",
      subType: "org_tree",
      name: "组织架构与职能树",
      description: "1 对 N 树状层级图，适合部门分工与系统模块拆解",
      themeId: "minimal_ink",
      title: "产品研发中心组织架构",
      subtitle: "扁平化敏捷小队协同机制，端到端对业务结果负责",
      transparentBg: false,
      showShadow: true,
      cornerRadius: 14,
      fontScale: 1,
      showNumbers: false,
      nodes: [
        { label: "产品研发中心", desc: "统筹战略规划与技术演进", tag: "总控" },
        { label: "核心产品部", desc: "需求定义与用户体验设计", tag: "PM" },
        { label: "平台架构部", desc: "云原生底座与高并发保障", tag: "Arch" },
        { label: "AI 算法部", desc: "大模型微调与智能体编排", tag: "AI" },
        { label: "质量效能部", desc: "自动化测试与 CI/CD 交付", tag: "QA" }
      ]
    },

    // ==================== 箭头与标注 (7 presets) ====================
    {
      id: "ar-curved-arc",
      category: "arrow",
      subType: "curved_arc",
      name: "平滑弧线跃迁箭头",
      description: "可调曲率的弧形引导箭头，适合流程衔接与趋势跃升",
      themeId: "business_blue",
      label: "效率提升 320%",
      subLabel: "自动化流程全面替代手工环节",
      strokeWidth: 8,
      curvature: 55,
      headStyle: "stealth",
      dashed: false,
      useGradient: true,
      showShadow: true,
      transparentBg: true,
      fontScale: 1,
      direction: "right"
    },
    {
      id: "ar-stepped-growth",
      category: "arrow",
      subType: "stepped_growth",
      name: "阶梯增长里程碑箭头",
      description: "逐级攀升趋势箭头，附带多阶段里程碑标签",
      themeId: "emerald_academic",
      label: "年度营收稳步跃升",
      subLabel: "Q1 筑基, Q2 起量, Q3 突破, Q4 领跑",
      strokeWidth: 8,
      curvature: 30,
      headStyle: "stealth",
      dashed: false,
      useGradient: true,
      showShadow: true,
      transparentBg: true,
      fontScale: 1,
      direction: "right"
    },
    {
      id: "ar-bidirectional",
      category: "arrow",
      subType: "bidirectional",
      name: "双向协同交互箭头",
      description: "双箭头呼应连接，适合数据互通、双向赋能场景",
      themeId: "violet_pro",
      label: "业务与数据双向赋能",
      subLabel: "实时同步 · 闭环反馈",
      strokeWidth: 8,
      curvature: 25,
      headStyle: "stealth",
      dashed: false,
      useGradient: true,
      showShadow: true,
      transparentBg: true,
      fontScale: 1,
      direction: "right"
    },
    {
      id: "ar-loop-cycle",
      category: "arrow",
      subType: "loop_cycle",
      name: "三段式循环反馈箭头",
      description: "多弧段环形回流箭头，适合 PDCA 与闭环迭代示意",
      themeId: "coral_energy",
      label: "持续迭代",
      subLabel: "洞察需求, 快速验证, 规模优化",
      strokeWidth: 9,
      curvature: 20,
      headStyle: "rounded",
      dashed: false,
      useGradient: true,
      showShadow: true,
      transparentBg: true,
      fontScale: 1,
      direction: "right"
    },
    {
      id: "ar-ribbon-chevron",
      category: "arrow",
      subType: "ribbon_chevron",
      name: "渐变立体丝带横幅箭头",
      description: "强视觉冲击力的大型横幅箭头，适合核心主题贯穿",
      themeId: "business_blue",
      label: "全面迈向智能化运营时代",
      subLabel: "2026 核心战略主线 · 降本增效与体验双轮驱动",
      strokeWidth: 10,
      curvature: 15,
      headStyle: "stealth",
      dashed: false,
      useGradient: true,
      showShadow: true,
      transparentBg: true,
      fontScale: 1,
      direction: "right"
    },
    {
      id: "ar-bracket-callout",
      category: "arrow",
      subType: "bracket_callout",
      name: "大括号归纳总结标注",
      description: "优雅花括号将多项要点收束至核心结论徽章",
      themeId: "morandi",
      label: "核心结论汇总",
      subLabel: "运营成本下降 35%, 交付周期缩短 50%, 客户满意度达 96%",
      strokeWidth: 7,
      curvature: 0,
      headStyle: "triangle",
      dashed: false,
      useGradient: true,
      showShadow: true,
      transparentBg: true,
      fontScale: 1,
      direction: "right"
    },
    {
      id: "ar-dashed-pointer",
      category: "arrow",
      subType: "dashed_pointer",
      name: "虚线折线重点标注",
      description: "带锚点圆环的折线虚线引导标注，适合图表/界面批注",
      themeId: "dark_slide",
      label: "关键增长拐点",
      subLabel: "新版本发布后次月留存跃升 +18%",
      strokeWidth: 5,
      curvature: 35,
      headStyle: "stealth",
      dashed: true,
      useGradient: true,
      showShadow: true,
      transparentBg: false,
      fontScale: 1,
      direction: "right"
    },

    // ==================== 数据图表 (6 presets) ====================
    {
      id: "ch-bar-quarterly",
      category: "chart",
      subType: "bar",
      name: "季度营收柱状图",
      description: "带高亮峰值柱与虚线网格的经典商务柱状图",
      themeId: "business_blue",
      title: "2025-2026 季度营收增长表现",
      subtitle: "单位：百万元（RMB），Q4 创历史单季新高",
      unit: "M",
      seriesName: "季度营收",
      showValues: true,
      showLegend: true,
      showGrid: true,
      smooth: true,
      cornerRadius: 8,
      transparentBg: false,
      showShadow: true,
      fontScale: 1,
      data: [
        { label: "25 Q1", value: 42.5, highlight: false },
        { label: "25 Q2", value: 51.8, highlight: false },
        { label: "25 Q3", value: 58.2, highlight: false },
        { label: "25 Q4", value: 76.4, highlight: true },
        { label: "26 Q1", value: 69.5, highlight: false },
        { label: "26 Q2", value: 88.0, highlight: true }
      ]
    },
    {
      id: "ch-line-area",
      category: "chart",
      subType: "line_area",
      name: "活跃用户趋势面积图",
      description: "平滑样条曲线配渐变面积填充，突出增长斜率",
      themeId: "violet_pro",
      title: "平台月度活跃企业数趋势",
      subtitle: "AI 工作流上线后实现连续 6 个月加速增长",
      unit: "k",
      seriesName: "活跃企业数",
      showValues: true,
      showLegend: true,
      showGrid: true,
      smooth: true,
      cornerRadius: 8,
      transparentBg: false,
      showShadow: true,
      fontScale: 1,
      data: [
        { label: "1月", value: 18.2, highlight: false },
        { label: "2月", value: 21.5, highlight: false },
        { label: "3月", value: 26.8, highlight: false },
        { label: "4月", value: 35.4, highlight: true },
        { label: "5月", value: 43.9, highlight: false },
        { label: "6月", value: 56.2, highlight: true }
      ]
    },
    {
      id: "ch-donut-share",
      category: "chart",
      subType: "donut",
      name: "收入结构环形占比图",
      description: "现代圆环图配中心 KPI 总值及右侧结构图例",
      themeId: "coral_energy",
      title: "年度业务收入构成分析",
      subtitle: "订阅制 SaaS 与 AI 增值服务贡献核心增量",
      unit: "万",
      seriesName: "总营收",
      showValues: true,
      showLegend: true,
      showGrid: true,
      smooth: true,
      cornerRadius: 8,
      transparentBg: false,
      showShadow: true,
      fontScale: 1,
      data: [
        { label: "企业订阅 SaaS", value: 480, highlight: true },
        { label: "AI 智能体增值", value: 265, highlight: false },
        { label: "定制化交付", value: 155, highlight: false },
        { label: "生态插件分成", value: 100, highlight: false }
      ]
    },
    {
      id: "ch-radar-eval",
      category: "chart",
      subType: "radar",
      name: "产品竞争力六维雷达图",
      description: "多维能力评估雷达图，配右侧明细对照卡",
      themeId: "emerald_academic",
      title: "核心产品六维竞争力评估",
      subtitle: "满分 100 分制，各项能力均衡领先行业基准",
      unit: "分",
      seriesName: "综合评分",
      showValues: true,
      showLegend: true,
      showGrid: true,
      smooth: true,
      cornerRadius: 8,
      transparentBg: false,
      showShadow: true,
      fontScale: 1,
      data: [
        { label: "产品易用性", value: 92, highlight: true },
        { label: "系统稳定性", value: 95, highlight: false },
        { label: "AI 智能化", value: 89, highlight: true },
        { label: "扩展开放度", value: 82, highlight: false },
        { label: "交付效率", value: 88, highlight: false },
        { label: "性价比优势", value: 90, highlight: false }
      ]
    },
    {
      id: "ch-waterfall-profit",
      category: "chart",
      subType: "waterfall",
      name: "利润变动瀑布桥图",
      description: "清晰拆解正向拉动与负向抵扣项的财务桥梁图",
      themeId: "minimal_ink",
      title: "年度净利润变动拆解（瀑布图）",
      subtitle: "从期初基准到期末净利润的逐项归因分析（万元）",
      unit: "万",
      seriesName: "金额变动",
      showValues: true,
      showLegend: true,
      showGrid: true,
      smooth: true,
      cornerRadius: 6,
      transparentBg: false,
      showShadow: true,
      fontScale: 1,
      data: [
        { label: "期初利润", value: 320, highlight: false },
        { label: "新客增量", value: 145, highlight: false },
        { label: "续费扩购", value: 85, highlight: false },
        { label: "研发投入", value: -95, highlight: false },
        { label: "营销费用", value: -45, highlight: false },
        { label: "期末合计", value: 410, highlight: true, isTotal: true }
      ]
    },
    {
      id: "ch-kpi-progress",
      category: "chart",
      subType: "kpi_progress",
      name: "OKR 目标达成进度条",
      description: "高管汇报专用的多指标横向胶囊进度看板",
      themeId: "dark_slide",
      title: "H1 关键业务 OKR 达成率看板",
      subtitle: "截至 6 月底各项核心指标整体达成进度",
      unit: "%",
      seriesName: "达成率",
      showValues: true,
      showLegend: true,
      showGrid: true,
      smooth: true,
      cornerRadius: 10,
      transparentBg: false,
      showShadow: true,
      fontScale: 1,
      data: [
        { label: "年度营收目标", value: 94, highlight: true },
        { label: "大客户续约率", value: 96, highlight: false },
        { label: "AI 功能渗透率", value: 78, highlight: false },
        { label: "交付满意度", value: 91, highlight: false },
        { label: "新渠道签约数", value: 68, highlight: false }
      ]
    }
  ];

  function renderAsset(presetOrState, customTheme) {
    var state = presetOrState || {};
    var theme = (customTheme && customTheme.palette && customTheme.primary)
      ? customTheme
      : PPTStudio.getTheme(state.themeId || "business_blue", state.customPrimary);

    var category = state.category || "flowchart";
    if (category === "arrow") {
      return PPTStudio.renderArrow(state, theme);
    }
    if (category === "chart") {
      return PPTStudio.renderChart(state, theme);
    }
    return PPTStudio.renderFlowchart(state, theme);
  }

  PPTStudio.CATEGORIES = CATEGORIES;
  PPTStudio.PRESETS = PRESETS;
  PPTStudio.renderAsset = renderAsset;
})(window);
