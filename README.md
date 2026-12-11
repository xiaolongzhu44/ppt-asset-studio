# PPT 灵感工坊 (PPT Asset Studio)

一款面向 Windows 桌面的 **PPT 美化与可视化素材生成工具**。内置 20 套高颜值可定制模板，涵盖流程图与结构、箭头与标注、数据图表三大类，支持实时参数编辑、主题配色一键切换、可编辑 SVG 矢量导出，以及 **透明 PNG 一键复制到剪贴板（在 PowerPoint 中直接 `Ctrl+V` 粘贴）**。

---

## 核心特性

### 1. 三大类 20 套专业可视化模板

- **流程图与结构（7 种布局）**
  - 横向阶段流程（四步项目交付流程）
  - 纵向交错时间轴（年度产品演进路线）
  - 环形闭环模型（增长飞轮闭环模型）
  - 分层金字塔（战略分层金字塔）
  - 四象限对比矩阵（SWOT 战略四象限）
  - 左右双栏对比（方案升级前后对比）
  - 树状层级图（组织架构与职能树）
- **箭头与标注（7 种样式）**
  - 平滑弧线跃迁箭头
  - 阶梯增长里程碑箭头
  - 双向协同交互箭头
  - 三段式循环反馈箭头
  - 渐变立体丝带横幅箭头
  - 大括号归纳总结标注
  - 虚线折线重点标注
- **数据图表（6 种图表类型）**
  - 柱状图（季度营收柱状图，支持峰值高亮）
  - 趋势面积折线图（活跃用户趋势面积图）
  - 环形占比图（收入结构环形占比图）
  - 多维雷达图（产品竞争力六维雷达图）
  - 瀑布桥图（利润变动瀑布桥图）
  - OKR / KPI 进度看板（目标达成进度条）

### 2. 7 套 PPT 主题配色 + 自定义主色

内置 **商务科技蓝**、**未来渐变紫**、**高级莫兰迪**、**极简商务黑**、**活力创新橙**、**学术清新绿**、**深色发布会** 共 7 套精选主题配色，并支持任意自定义主色（HEX），自动派生协调的辅色、强调色、渐变与浅色表面，轻松对齐企业或演示文稿的品牌规范。

### 3. 专为 PowerPoint 优化的导出能力

- **一键复制透明 PNG 到剪贴板**：同时写入 Windows 原生 `PNG`（完整保留 Alpha 透明通道）与 `CF_DIB` 兼容格式，在 PowerPoint 中按 `Ctrl+V` 即可直接粘贴高清透明素材。
- **可编辑 SVG 矢量导出**：导出标准 `.svg` 矢量文件，拖入 PowerPoint 后可执行「转换为形状 / 取消组合」，自由修改单个图形与文本。
- **多倍率高清透明 PNG 导出**：支持 **2x（高清） / 3x（超清） / 4x（印刷级）** 清晰度选择，并可自由开关透明背景与透明棋盘格预览。
- **实时三栏工作区**：左侧模板检索与分类筛选、中间支持滚轮缩放/拖拽/自适应的 SVG 画布、右侧内容数据与视觉样式实时编辑，内置撤销（`Ctrl+Z`）与模板重置。

---

## 快速开始（直接下载便携版）

无需安装 Python 环境，适合直接上手使用：

1. 前往本仓库右侧的 **[Releases](../../releases)** 页面，选择最新版本（如 `v1.0.0`）。
2. 在 Assets 列表中下载 `PPTAssetStudio.exe`（Windows 单文件免安装便携版，约 30.7 MB）。
3. 双击运行即可开始制作素材，编辑完成后点击右上角 **「复制到剪贴板 (PNG)」**，切回 PowerPoint 按 `Ctrl+V` 粘贴即可。

> **系统要求**：Windows 10 / 11（64 位），依赖系统内置的 Microsoft Edge WebView2 运行时。

---

## 从源码运行

### 环境要求

- Python 3.11+（推荐在 Windows 上运行以启用原生透明 PNG 剪贴板功能）

### 安装与启动

```bash
# 1. 克隆仓库
git clone <repository-url>
cd ppt-asset-studio

# 2. 安装依赖
pip install -r requirements.txt

# 3. 启动桌面应用
python main.py
```

可选命令行参数：

```bash
# 非 GUI 自检模式（校验前端资源、BridgeAPI 及导出编解码）
python main.py --smoke-test

# 启用开发者工具调试模式
python main.py --debug
```

---

## 运行测试

项目包含后端单元测试（`tests/test_backend.py`）和基于 Playwright 的前端渲染与交互端到端测试（`tests/verify_ui.py`）：

```bash
# 运行全部测试
pytest

# 仅运行后端单元测试
pytest tests/test_backend.py -v
```

> 运行 `tests/verify_ui.py` 需额外安装 Playwright 及其 Chromium 浏览器（`pip install playwright && playwright install chromium`）。

---

## 打包 Windows `.exe`

使用内置的 PyInstaller 构建脚本即可一键生成单文件便携版可执行程序：

```bash
# 安装 PyInstaller（若尚未安装）
pip install pyinstaller

# 执行打包（输出到 dist/PPTAssetStudio.exe）
python build_exe.py

# 打包并自动执行 --smoke-test 校验
python build_exe.py --smoke-test
```

构建脚本会基于 `ppt_asset_studio.spec` 自动打包 `web/` 前端资源、`assets/icon.ico` 应用图标及所需的 `pywebview` / `pywin32` / `Pillow` 运行时依赖，并在 `dist/PPTAssetStudio.exe` 生成最终产物。

---

## 项目结构

```text
ppt-asset-studio/
├── main.py                  # 桌面应用入口（pywebview 窗口启动与 --smoke-test）
├── build_exe.py             # PyInstaller 一键打包脚本
├── ppt_asset_studio.spec    # PyInstaller 打包配置
├── requirements.txt         # Python 依赖清单
├── app/
│   ├── __init__.py          # 版本信息
│   ├── bridge.py            # pywebview JS-Python 桥接 API
│   ├── clipboard_win.py     # Windows 原生剪贴板（PNG Alpha + CF_DIB）
│   └── export_service.py    # SVG 规范化、PNG 解码与文件保存服务
├── web/
│   ├── index.html           # 三栏桌面工作区页面
│   ├── css/styles.css       # 界面样式
│   └── js/
│       ├── themes.js        # 7 套 PPT 主题配色与自定义主色派生
│       ├── presets.js       # 3 大类 20 套模板定义
│       ├── editor_panel.js  # 右侧属性与数据编辑面板
│       ├── export_client.js # SVG/PNG 导出与剪贴板前端桥接
│       ├── app.js           # 应用状态管理、画布交互与撤销栈
│       └── renderers/       # SVG 渲染器（flowchart / arrows / charts / svg_utils）
├── assets/
│   ├── icon.ico             # 应用多分辨率图标
│   └── make_icon.py         # 图标生成脚本
└── tests/
    ├── test_backend.py      # 后端导出与剪贴板单元测试
    └── verify_ui.py         # 前端模板渲染与交互 E2E 验证
```
