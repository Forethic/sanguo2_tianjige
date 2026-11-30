# Spec: 《群英策·天机阁》Rust + Tauri v2 跨端百科与编队规范书

## 1. 架构定位

本分支（`feat/tauri-encyclopedia`）采用 **Rust + Tauri v2 + React 19 + TypeScript + Tailwind CSS v4** 跨端架构，聚焦纯离线典籍百科与灵活编队，**不包含**游戏进程启动、`cnc-ddraw` 或进程内存读取功能。

核心设计目标：
1. **Rust 典籍与运筹引擎 (`src-tauri/src/`)**：编译期嵌入全量 `data/*.json`，零外部运行依赖，支持桌面端（Windows/macOS/Linux）与移动端（Android/iOS `#[cfg_attr(mobile, tauri::mobile_entry_point)]`）。
2. **桌面端与手机端差异化 UI (`DesktopShell` / `MobileShell`)**：
   - **桌面端**：左侧可折叠导航栏 + 高密度三栏/双栏工作台（可排序表格、持久详情检视器、交互式 SVG 兵种生克罗盘、13×13 / 9×9 热力矩阵、三栏编队沙盘）。
   - **手机端**：顶部紧凑标题栏 + 底部 5 Tab 导航 + 触摸优先卡片流 + BottomSheet 底部抽屉（多维过滤、武将详情、技能习得反查、编队征召与装备配置），并内置桌面端实时预览切换。
3. **全维百科与灵活过滤**：
   - 武将图鉴（400 武将、拼音首字母、印信、潜力评级、成长阶段、多标签且/或过滤、属性滑块、指定技能筛选）
   - 技谋典籍（全部武将技 + 67 种军师技权威数值说明 + 习得武将反查）
   - 兵阵罗盘（13 兵种生克罗盘/矩阵/口诀 + 9 大阵法三系循环与 9×9 克制矩阵）
   - 神兵宝物（武器、马匹、书籍、兵符、阵法书、赏赐珍宝全览与过滤）
   - 灵活编队（最多 5 将自由增删排序、主将设定、武器/马匹/书籍实时属性演算、六维战技覆盖率检测与协同评级、本地持久化）

## 2. 常用指令

- 前端开发预览：`npm run dev`
- 前端类型检查与构建：`npm run build`
- Rust 单元测试：`npm run test:rust`（或 `cargo test --manifest-path src-tauri/Cargo.toml`）
- Tauri 桌面端开发启动：`npm run tauri:dev`
- Tauri 桌面端打包构建：`npm run tauri:build`
- Tauri 移动端初始化：`npm run tauri:android:init` / `npm run tauri:ios:init`
