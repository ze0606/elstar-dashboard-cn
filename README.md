# Elstar 仪表盘 —— 中文本地化版本

[English / original project](#english--original-project)

本仓库是 [Elstar dashboard](https://github.com/Mrtnvw/elstar-dashboard) 的**中文本地化分支**，
在上游 v0.1.0 的基础上新增简体中文文案表，并修正了若干中文排版相关的问题。

- 上游项目：<https://github.com/Mrtnvw/elstar-dashboard>（MIT License）
- 上游作者：The Elstar authors
- 本地化版本作者：ze0606
- 上游基准版本：v0.1.0（`src/elstar-dashboard.upstream.js`，文件 MD5 `bcd0ee8635f0e7941d4daf8052e0d137`）
- 上游原始文件保持**逐字节未改动**，作为可对比的基准

---

## 目录结构

| 文件 | 说明 |
|---|---|
| `src/elstar-dashboard.upstream.js` | 上游 v0.1.0 原始文件，**未做任何修改** |
| `src/elstar-dashboard.LICENSE` | 上游 MIT License 原文 |
| `build-zh.mjs` | 构建脚本：从上游文件生成中文版本 |
| `build/elstar-dashboard.js` | 构建产物（部署到 HA 的文件） |
| `check-zh.mjs` | 校验脚本：检查文案表完整性 |
| `verify-tables.mjs` | 校验脚本：确认英文/荷兰文原值未被改动 |

## 构建与校验

```bash
node build-zh.mjs      # 生成 build/elstar-dashboard.js（含语法检查）
node check-zh.mjs      # 校验文案表
node verify-tables.mjs # 校验英文/荷兰文原值未被改动
```

## 部署

把 `build/elstar-dashboard.js` 放到 Home Assistant 的 `www` 目录：

```
/config/www/elstar/elstar-dashboard.js
```

然后在仪表盘 YAML 里引用：

```yaml
type: custom:elstar
weather_entity: weather.home
indoor_entity: sensor.living_temperature
price_entity: sensor.electricity_price
power_entity: sensor.power_realtime
language: zh
```

`language: zh` 是本版本的关键开关——它让仪表盘强制使用中文文案表，
而不受 Home Assistant 界面语言影响。

---

## 做了什么修改

改动分为四类：**新增文案表**、**语言选择逻辑**、**中文排版适配**、**策略描述翻译**。

### 一、新增中文文案表

新增 `TEXT.zh` 与 `LABEL.zh` 两张表，键集合与上游 `TEXT.en` / `LABEL.en` **完全一致**
（另加 7 个中文专用键，见下）。共 180 个文案键 + 19 个编辑器标签。

同时给英文表和荷兰文表补齐了 7 个新键的占位值（保持三种语言结构对齐）：

| 新键 | 作用 | 英文值 | 中文值 |
|---|---|---|---|
| `glue` | 天气状态与时段之间的连接词 | `' '`（空格） | `''`（无） |
| `comma` | "体感温度" 前的分隔符 | `', '` | `'，'` |
| `lit` | "N on" 里的 "on" | `'on'` | `'盏亮着'` |
| `open_label` | 门窗图示的标题 | `'Open'` | `'开着的门窗'` |
| `ok_state` | 安静状态传感器的状态字 | `'OK'` | `'正常'` |
| `short` | 日期短格式标记 | `''` | `'md'` |
| `outside_t` | "3.4° outside" 整句模板 | `'{x} outside'` | `'室外 {x}'` |

### 二、语言选择逻辑

上游按 Home Assistant 界面语言选文案（`hass.locale?.language`）。中文版改为
**仪表盘配置优先**，并把默认语言设为中文：

```js
// 上游
const t = TEXT[(cfg.language || hass.locale?.language || hass.language || 'en').split('-')[0]] || TEXT.en;

// 本版本
const LANG = (cfg.language || 'zh').split('-')[0];
const t = TEXT[LANG] || TEXT.en;
```

编辑器标签表同样改为跟随仪表盘语言而非界面语言。

### 三、中文排版适配

这是中文版最实质的部分——中文的语序和英文不同，硬译会出现不通顺的句子。

1. **"体感温度" 分隔符**
   英文 `3.4°, feels like 2.1°`，中文习惯 `3.4°，体感 2.1°`。
   用 `comma` 键替换硬编码的 `, `。

2. **"室外温度" 整句模板**
   英文是 `3.4° outside`（数词在前），中文是 `室外 3.4°`（名词在前）。
   上游把句子拆成两段拼接，中文无法这样做，因此新增 `outside_t` 模板键
   `'{x} outside'` / `'室外 {x}'`，整句作为一个可翻译单元。共替换 4 处调用点
   （问候语、侧边栏、Now 卡片、问候语数据）。

3. **天气短语连接**
   英文 `Clear night` 中间有空格，中文 `晴朗的夜晚` 不需要。
   新增 `glue` 键（英文 `' '`，中文 `''`）控制连接。

4. **"N 盏亮着" 的量词位置**
   英文 "3 lights on"，中文 "3 盏亮着"。新增 `lit` 键承载量词。

5. **日历短日期格式**
   英文短日期是 `Fri 26`（星期 + 日），中文是 `12月26日`（月 + 日）。
   新增 `short: 'md'` 标记，命中时改用 `{ month: 'short', day: 'numeric' }` 格式化。

6. **门窗图示标题**
   上游门窗图示的标题复用了 `t.open`（'Open' / '打开'）。
   中文里 "打开" 作为动词读起来别扭，改用独立的 `open_label`（'开着的门窗'）。

7. **正常状态字**
   上游在传感器恢复时硬编码英文 `'OK'`。中文版改为走 `d.ok` / `ok_state`，显示 "正常"。

8. **日期、时间、数字的 locale**
   上游用 `hass.locale.language` 决定日期格式。本版本让它们跟随**仪表盘语言**，
   并在中文下固定为 `zh-CN` + 24 小时制：

   ```js
   if (LANG === 'zh') { window.__elstar_loc = 'zh-CN'; window.__elstar_tf = '24'; }
   ```

### 四、策略描述翻译

侧边栏里三个仪表盘条目的说明文字：

| 策略 | 英文原文 | 中文 |
|---|---|---|
| `custom:elstar` | Glass-style dashboard that fills itself from your areas. Shows the phone or the large version, whichever fits your screen. | 玻璃风格仪表盘，根据你的区域自动填充。按屏幕宽度显示手机版或大屏版。 |
| `custom:elstar-mobile` | Always the version for phones, such as an iPhone. | 始终使用手机版，例如 iPhone。 |
| `custom:elstar-desktop` | Always the version with a sidebar for large screens, such as a Mac. | 始终使用带侧边栏的大屏版，例如 Mac。 |

### 五、构建脚本

`build-zh.mjs` 用**精确匹配替换**的方式生成中文版本：
每个替换锚点必须恰好出现一次，否则构建直接失败。这样上游更新若碰到这些行，
会明确报错而不是静默产生偏移。

构建末尾自动运行三项校验：
- `TEXT.en` 的键集合未被改动
- `TEXT.nl` 的所有值逐字节未改动
- `TEXT.zh` 的键集合与 `TEXT.en` + 7 个新键完全一致
- `LABEL.en` / `LABEL.nl` 的键与值均未改动
- `TEXT.zh` 无空值（`glue` 除外，它在中文里就该是空串）
- 产物通过 `node --check` 语法检查

### 改动规模

- 20 个 diff 区块
- +60 / −24 行（不含 180 行中文文案表本体）

---

## 部署校验记录

生产环境实测（Home Assistant 2026.12）：

- 部署文件 MD5：`fb1a95113965082d62100b5ec0ab4410`
- `verify-tables.mjs` 确认英文/荷兰文原值未改、中文 180 键 + 19 标签齐全
- 三个策略均设 `language: "zh"`
- 浏览器实测：`lang=zh-Hans`、`__elstar_loc=zh-CN`、24 小时制，页面中除
  "Home Assistant" 和 "Elstar" 两个产品名外全部为中文

---

## English / original project

This repository is a **Chinese localisation fork** of the
[Elstar dashboard](https://github.com/Mrtnvw/elstar-dashboard) (MIT License).

- Upstream: <https://github.com/Mrtnvw/elstar-dashboard>
- Upstream author: The Elstar authors
- Upstream baseline: v0.1.0, kept byte-identical in `src/elstar-dashboard.upstream.js`
- Localisation author: ze0606

The upstream file is preserved unmodified as the reference baseline.
`build-zh.mjs` generates the Chinese build with exact-match replacements that
fail loudly if an upstream update touches the same lines. All upstream English
and Dutch strings are verified unchanged; the Chinese tables (`TEXT.zh`,
`LABEL.zh`) mirror the upstream key sets, plus 7 Chinese-specific keys for
word order, quantifiers, separators and date formatting.

## License

MIT — see `src/elstar-dashboard.LICENSE`. The Chinese localisation in this
repository is distributed under the same terms.
