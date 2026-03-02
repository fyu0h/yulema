# 外国人逾期居留计算器 - 设计文档

> 日期：2026-03-02
> 平台：微信小程序（TypeScript + SCSS）

## 概述

为中国移民局办案人员设计的停留期限计算工具。输入外国人的国籍、签证类型、入出境时间，系统自动匹配签证政策并判断是否逾期居留。

## 核心决策

- 平台：微信小程序
- 数据来源：内置预设政策 + 本地自定义规则兜底
- 签证停留天数：给出默认常见值，办案人员可覆盖修改
- 计算规则：入境当日为第0天，次日起算第1天（1月1日入境，停留30天，最晚1月31日离境）
- 入出境模式：默认单次停留，可切换多次入出境模式（用于"180天内累计90天"等场景）
- 结果展示：是否逾期 + 逾期天数 + 合法停留截止日期 + 适用政策依据
- 历史记录：本地保存最近计算记录，不支持导出

## 数据模型

### 签证政策

```typescript
interface VisaPolicy {
  id: string;
  country: string;               // ISO 3166-1 国家代码
  countryName: string;            // 国家中文名
  visaType: string;               // 签证/免签类型
  category: 'visa' | 'visa_free' | 'transit' | 'residence';
  defaultStayDays: number;        // 默认允许停留天数
  description: string;            // 政策说明
  rule?: {
    periodDays: number;           // 计算周期（如180天）
    maxStayDays: number;          // 周期内最大停留天数
  };
  isCustom: boolean;              // 是否为自定义规则
}
```

### 计算记录

```typescript
interface CalcRecord {
  id: string;
  timestamp: number;
  country: string;
  visaType: string;
  entryDate: string;
  exitDate: string;
  allowedDays: number;
  actualDays: number;
  isOverstay: boolean;
  overstayDays: number;
  policyDesc: string;
}
```

## 页面结构

共3个页面：

1. **主页（index）** — 计算器核心页面
2. **历史记录页（history）** — 最近计算记录列表
3. **规则管理页（rules）** — 查看内置规则 + 增删改自定义规则

### 主页布局（从上到下）

1. 国籍选择（搜索式选择器，支持中英文过滤）
2. 签证类型（联动选择器，根据国籍过滤）— 选中后展示匹配的政策说明
3. 允许停留天数（自动填充，可修改）
4. 入境日期（日期选择器）
5. 出境日期（日期选择器，默认今天）
6. 模式切换：单次 / 多次入出境
7. 【计算】按钮
8. 结果展示区（停留天数、是否逾期、逾期天数、截止日期、政策依据）
9. 底部入口：历史记录 | 规则管理

### 多次入境模式

切换后入出境区域变为可增删的记录列表，系统根据 `rule.periodDays` 和 `rule.maxStayDays` 计算周期内累计停留天数是否超限。

## 内置政策数据

### 普通签证类（以签证类型为主键，不区分国籍）

| 签证类型 | 默认停留天数 | 说明 |
|---------|------------|------|
| L签（旅游） | 30天 | 单次，可改 |
| M签（商贸） | 30天 | 单次，可改 |
| F签（交流） | 30天 | 单次，可改 |
| Z签（工作） | 30天 | 入境后需办居留许可 |
| X1签（长期学习）| 30天 | 入境后需办居留许可 |
| X2签（短期学习）| 180天 | 可改 |
| S1签（长期私人）| 30天 | 入境后需办居留许可 |
| S2签（短期私人）| 180天 | 可改 |
| Q1签（长期团聚）| 30天 | 入境后需办居留许可 |
| Q2签（短期团聚）| 180天 | 可改 |
| J1签（常驻记者）| 30天 | 入境后需办居留许可 |
| J2签（临时记者）| 30天 | 可改 |
| C签（机组）    | 30天 | 可改 |
| G签（过境）    | 7天  | 可改 |
| R签（人才）    | 30天 | 入境后需办居留许可 |
| D签（永居）    | 无限制 | 永久居留 |

### 免签政策类（按国籍匹配）

- 互免签证国家（塞尔维亚、阿联酋、卡塔尔等）
- 单方面免签国家（日本、韩国、新加坡等）
- 东盟国家旅游免签等

### 过境免签类

- 144小时过境免签（北京、上海、广州等20+口岸）
- 72小时过境免签（部分口岸）
- 海南30天免签

### 居留许可类（不区分国籍）

工作类、学习类、团聚类，默认365天，由许可证标注实际期限。

## 自定义规则管理

- 查看所有内置规则（只读）
- 新增/编辑/删除自定义规则
- 自定义规则优先级高于内置规则（同一国籍+签证类型下覆盖）
- 存储在 `wx.setStorageSync` 本地存储中

## 计算逻辑

```
输入：国籍 + 签证类型 + 入境日期 + 出境日期（默认今天）

1. 查找匹配政策：自定义规则优先 → 内置规则兜底
2. 获取 allowedDays（办案人员可覆盖）
3. 计算实际停留天数 = 出境日期 - 入境日期（入境当日为第0天）
4. 单次模式：actualDays > allowedDays → 逾期
5. 多次模式：在 rule.periodDays 窗口内累加各次停留天数，> rule.maxStayDays → 逾期
6. 输出结果，保存到历史记录
```

## 技术栈

- 框架：微信小程序原生
- 语言：TypeScript
- 样式：SCSS
- 存储：wx.setStorageSync（自定义规则 + 历史记录）
- 日期处理：原生 Date

## 文件结构

```
miniprogram/
  ├── app.ts / app.json / app.scss
  ├── data/
  │   ├── visa-policies.ts          # 普通签证类
  │   ├── visa-free-policies.ts     # 免签政策类
  │   ├── transit-policies.ts       # 过境免签类
  │   ├── residence-policies.ts     # 居留许可类
  │   └── countries.ts              # 国家列表（中英文+国家代码）
  ├── utils/
  │   ├── calculator.ts             # 停留计算核心逻辑
  │   ├── policy-matcher.ts         # 政策匹配（自定义优先）
  │   └── storage.ts                # 本地存储封装
  ├── pages/
  │   ├── index/                    # 主页 - 计算器
  │   ├── history/                  # 历史记录
  │   └── rules/                    # 规则管理
  └── components/
      ├── country-picker/           # 国籍搜索选择组件
      ├── date-picker/              # 日期选择组件
      └── result-card/              # 计算结果展示组件
```

---

# Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Build a complete overstay calculator WeChat mini program from the current quickstart scaffold.

**Architecture:** Data-first, bottom-up. Types → static data → business logic → UI components → pages. Each layer depends only on layers built before it. Native `<picker>` for dates and country selection. glass-easel `Component()` for all pages.

**Tech Stack:** WeChat mini program native (Skyline renderer, glass-easel), TypeScript (strict mode), SCSS, `wx.setStorageSync` for persistence, native `Date` for calculations.

**Simplifications vs design doc:**
- Drop `date-picker` component — use native `<picker mode="date">` inline
- `country-picker` wraps native `<picker mode="selector">` with country data (no custom search overlay)

---

## Phase 1: Data Foundation

### Task 1: Shared Type Definitions

**Files:**
- Create: `miniprogram/types/visa.ts`

**Step 1: Create the types file**

```typescript
// miniprogram/types/visa.ts

export interface Country {
  code: string;      // ISO 3166-1 alpha-2
  nameZh: string;
  nameEn: string;
}

export interface VisaPolicy {
  id: string;
  country: string;               // ISO code, '*' = all countries
  countryName: string;
  visaType: string;
  category: 'visa' | 'visa_free' | 'transit' | 'residence';
  defaultStayDays: number;       // -1 = unlimited (e.g. D visa)
  description: string;
  rule?: {
    periodDays: number;          // rolling window (e.g. 180)
    maxStayDays: number;         // max stay within window (e.g. 90)
  };
  isCustom: boolean;
}

export interface EntryExit {
  entryDate: string;  // YYYY-MM-DD
  exitDate: string;   // YYYY-MM-DD
}

export interface CalcRecord {
  id: string;
  timestamp: number;
  country: string;
  countryName: string;
  visaType: string;
  entries: EntryExit[];
  allowedDays: number;
  actualDays: number;
  isOverstay: boolean;
  overstayDays: number;
  deadline: string;     // YYYY-MM-DD, last legal day
  policyDesc: string;
}

export interface CalcResult {
  actualDays: number;
  allowedDays: number;
  isOverstay: boolean;
  overstayDays: number;
  deadline: string;
}
```

**Step 2: Verify** — Open DevTools, confirm no TS errors.

---

### Task 2: Country Data

**Files:**
- Create: `miniprogram/data/countries.ts`

**Step 1: Create the countries file**

```typescript
// miniprogram/data/countries.ts
import { Country } from '../types/visa';

export const countries: Country[] = [
  // East Asia
  { code: 'JP', nameZh: '日本', nameEn: 'Japan' },
  { code: 'KR', nameZh: '韩国', nameEn: 'South Korea' },
  { code: 'MN', nameZh: '蒙古', nameEn: 'Mongolia' },
  // Southeast Asia
  { code: 'TH', nameZh: '泰国', nameEn: 'Thailand' },
  { code: 'MY', nameZh: '马来西亚', nameEn: 'Malaysia' },
  { code: 'SG', nameZh: '新加坡', nameEn: 'Singapore' },
  { code: 'VN', nameZh: '越南', nameEn: 'Vietnam' },
  { code: 'PH', nameZh: '菲律宾', nameEn: 'Philippines' },
  { code: 'ID', nameZh: '印度尼西亚', nameEn: 'Indonesia' },
  { code: 'MM', nameZh: '缅甸', nameEn: 'Myanmar' },
  { code: 'KH', nameZh: '柬埔寨', nameEn: 'Cambodia' },
  { code: 'LA', nameZh: '老挝', nameEn: 'Laos' },
  { code: 'BN', nameZh: '文莱', nameEn: 'Brunei' },
  // South Asia
  { code: 'IN', nameZh: '印度', nameEn: 'India' },
  { code: 'PK', nameZh: '巴基斯坦', nameEn: 'Pakistan' },
  { code: 'BD', nameZh: '孟加拉国', nameEn: 'Bangladesh' },
  { code: 'NP', nameZh: '尼泊尔', nameEn: 'Nepal' },
  { code: 'LK', nameZh: '斯里兰卡', nameEn: 'Sri Lanka' },
  // Central Asia
  { code: 'KZ', nameZh: '哈萨克斯坦', nameEn: 'Kazakhstan' },
  { code: 'UZ', nameZh: '乌兹别克斯坦', nameEn: 'Uzbekistan' },
  { code: 'KG', nameZh: '吉尔吉斯斯坦', nameEn: 'Kyrgyzstan' },
  { code: 'TJ', nameZh: '塔吉克斯坦', nameEn: 'Tajikistan' },
  { code: 'TM', nameZh: '土库曼斯坦', nameEn: 'Turkmenistan' },
  // Middle East
  { code: 'AE', nameZh: '阿联酋', nameEn: 'UAE' },
  { code: 'SA', nameZh: '沙特阿拉伯', nameEn: 'Saudi Arabia' },
  { code: 'IR', nameZh: '伊朗', nameEn: 'Iran' },
  { code: 'TR', nameZh: '土耳其', nameEn: 'Turkey' },
  { code: 'IL', nameZh: '以色列', nameEn: 'Israel' },
  { code: 'QA', nameZh: '卡塔尔', nameEn: 'Qatar' },
  // Europe
  { code: 'GB', nameZh: '英国', nameEn: 'United Kingdom' },
  { code: 'FR', nameZh: '法国', nameEn: 'France' },
  { code: 'DE', nameZh: '德国', nameEn: 'Germany' },
  { code: 'IT', nameZh: '意大利', nameEn: 'Italy' },
  { code: 'ES', nameZh: '西班牙', nameEn: 'Spain' },
  { code: 'RU', nameZh: '俄罗斯', nameEn: 'Russia' },
  { code: 'NL', nameZh: '荷兰', nameEn: 'Netherlands' },
  { code: 'CH', nameZh: '瑞士', nameEn: 'Switzerland' },
  { code: 'AT', nameZh: '奥地利', nameEn: 'Austria' },
  { code: 'PL', nameZh: '波兰', nameEn: 'Poland' },
  { code: 'BE', nameZh: '比利时', nameEn: 'Belgium' },
  { code: 'SE', nameZh: '瑞典', nameEn: 'Sweden' },
  { code: 'PT', nameZh: '葡萄牙', nameEn: 'Portugal' },
  { code: 'IE', nameZh: '爱尔兰', nameEn: 'Ireland' },
  { code: 'GR', nameZh: '希腊', nameEn: 'Greece' },
  { code: 'HU', nameZh: '匈牙利', nameEn: 'Hungary' },
  { code: 'CZ', nameZh: '捷克', nameEn: 'Czech Republic' },
  { code: 'RO', nameZh: '罗马尼亚', nameEn: 'Romania' },
  { code: 'RS', nameZh: '塞尔维亚', nameEn: 'Serbia' },
  { code: 'BY', nameZh: '白俄罗斯', nameEn: 'Belarus' },
  { code: 'UA', nameZh: '乌克兰', nameEn: 'Ukraine' },
  { code: 'NO', nameZh: '挪威', nameEn: 'Norway' },
  { code: 'FI', nameZh: '芬兰', nameEn: 'Finland' },
  { code: 'DK', nameZh: '丹麦', nameEn: 'Denmark' },
  // Americas
  { code: 'US', nameZh: '美国', nameEn: 'United States' },
  { code: 'CA', nameZh: '加拿大', nameEn: 'Canada' },
  { code: 'BR', nameZh: '巴西', nameEn: 'Brazil' },
  { code: 'AR', nameZh: '阿根廷', nameEn: 'Argentina' },
  { code: 'MX', nameZh: '墨西哥', nameEn: 'Mexico' },
  { code: 'CL', nameZh: '智利', nameEn: 'Chile' },
  { code: 'CO', nameZh: '哥伦比亚', nameEn: 'Colombia' },
  // Africa
  { code: 'ZA', nameZh: '南非', nameEn: 'South Africa' },
  { code: 'NG', nameZh: '尼日利亚', nameEn: 'Nigeria' },
  { code: 'EG', nameZh: '埃及', nameEn: 'Egypt' },
  { code: 'ET', nameZh: '埃塞俄比亚', nameEn: 'Ethiopia' },
  { code: 'KE', nameZh: '肯尼亚', nameEn: 'Kenya' },
  { code: 'TZ', nameZh: '坦桑尼亚', nameEn: 'Tanzania' },
  // Oceania
  { code: 'AU', nameZh: '澳大利亚', nameEn: 'Australia' },
  { code: 'NZ', nameZh: '新西兰', nameEn: 'New Zealand' },
  // Small states with visa-free agreements
  { code: 'MU', nameZh: '毛里求斯', nameEn: 'Mauritius' },
  { code: 'SC', nameZh: '塞舌尔', nameEn: 'Seychelles' },
  { code: 'BS', nameZh: '巴哈马', nameEn: 'Bahamas' },
  { code: 'BB', nameZh: '巴巴多斯', nameEn: 'Barbados' },
  { code: 'GD', nameZh: '格林纳达', nameEn: 'Grenada' },
  { code: 'GE', nameZh: '格鲁吉亚', nameEn: 'Georgia' },
  { code: 'MV', nameZh: '马尔代夫', nameEn: 'Maldives' },
];

// Pre-sorted by pinyin for picker display
countries.sort((a, b) => a.nameZh.localeCompare(b.nameZh, 'zh'));
```

**Step 2: Verify** — No TS errors in DevTools.

---

### Task 3: Visa Policy Data

**Files:**
- Create: `miniprogram/data/visa-policies.ts`

**Step 1: Create visa policies**

```typescript
// miniprogram/data/visa-policies.ts
import { VisaPolicy } from '../types/visa';

export const visaPolicies: VisaPolicy[] = [
  {
    id: 'visa-L', country: '*', countryName: '所有国家',
    visaType: 'L签（旅游）', category: 'visa',
    defaultStayDays: 30, description: '旅游签证，单次入境，停留不超过30天',
    isCustom: false,
  },
  {
    id: 'visa-M', country: '*', countryName: '所有国家',
    visaType: 'M签（商贸）', category: 'visa',
    defaultStayDays: 30, description: '商贸签证，单次入境，停留不超过30天',
    isCustom: false,
  },
  {
    id: 'visa-F', country: '*', countryName: '所有国家',
    visaType: 'F签（交流）', category: 'visa',
    defaultStayDays: 30, description: '交流访问签证，单次入境，停留不超过30天',
    isCustom: false,
  },
  {
    id: 'visa-Z', country: '*', countryName: '所有国家',
    visaType: 'Z签（工作）', category: 'visa',
    defaultStayDays: 30, description: '工作签证，入境后30天内须办理工作类居留许可',
    isCustom: false,
  },
  {
    id: 'visa-X1', country: '*', countryName: '所有国家',
    visaType: 'X1签（长期学习）', category: 'visa',
    defaultStayDays: 30, description: '长期学习签证，入境后30天内须办理学习类居留许可',
    isCustom: false,
  },
  {
    id: 'visa-X2', country: '*', countryName: '所有国家',
    visaType: 'X2签（短期学习）', category: 'visa',
    defaultStayDays: 180, description: '短期学习签证，停留不超过180天',
    isCustom: false,
  },
  {
    id: 'visa-S1', country: '*', countryName: '所有国家',
    visaType: 'S1签（长期私人）', category: 'visa',
    defaultStayDays: 30, description: '长期私人事务签证，入境后30天内须办理居留许可',
    isCustom: false,
  },
  {
    id: 'visa-S2', country: '*', countryName: '所有国家',
    visaType: 'S2签（短期私人）', category: 'visa',
    defaultStayDays: 180, description: '短期私人事务签证，停留不超过180天',
    isCustom: false,
  },
  {
    id: 'visa-Q1', country: '*', countryName: '所有国家',
    visaType: 'Q1签（长期团聚）', category: 'visa',
    defaultStayDays: 30, description: '长期团聚签证，入境后30天内须办理居留许可',
    isCustom: false,
  },
  {
    id: 'visa-Q2', country: '*', countryName: '所有国家',
    visaType: 'Q2签（短期团聚）', category: 'visa',
    defaultStayDays: 180, description: '短期团聚签证，停留不超过180天',
    isCustom: false,
  },
  {
    id: 'visa-J1', country: '*', countryName: '所有国家',
    visaType: 'J1签（常驻记者）', category: 'visa',
    defaultStayDays: 30, description: '常驻记者签证，入境后30天内须办理居留许可',
    isCustom: false,
  },
  {
    id: 'visa-J2', country: '*', countryName: '所有国家',
    visaType: 'J2签（临时记者）', category: 'visa',
    defaultStayDays: 30, description: '临时采访记者签证，停留不超过30天',
    isCustom: false,
  },
  {
    id: 'visa-C', country: '*', countryName: '所有国家',
    visaType: 'C签（机组）', category: 'visa',
    defaultStayDays: 30, description: '机组、船员签证，停留不超过30天',
    isCustom: false,
  },
  {
    id: 'visa-G', country: '*', countryName: '所有国家',
    visaType: 'G签（过境）', category: 'visa',
    defaultStayDays: 7, description: '过境签证，停留不超过7天',
    isCustom: false,
  },
  {
    id: 'visa-R', country: '*', countryName: '所有国家',
    visaType: 'R签（人才）', category: 'visa',
    defaultStayDays: 30, description: '人才签证，入境后30天内须办理居留许可',
    isCustom: false,
  },
  {
    id: 'visa-D', country: '*', countryName: '所有国家',
    visaType: 'D签（永居）', category: 'visa',
    defaultStayDays: -1, description: '永久居留签证，无停留期限限制',
    isCustom: false,
  },
];
```

**Step 2: Verify** — No TS errors.

---

### Task 4: Visa-Free Policy Data

**Files:**
- Create: `miniprogram/data/visa-free-policies.ts`

**Step 1: Create visa-free policies**

```typescript
// miniprogram/data/visa-free-policies.ts
import { VisaPolicy } from '../types/visa';

// Helper to create a batch of policies for multiple countries
function batch(
  ids: string[],
  countries: Array<[string, string]>,
  visaType: string,
  days: number,
  desc: string
): VisaPolicy[] {
  return countries.map(([code, name], i) => ({
    id: ids[i],
    country: code,
    countryName: name,
    visaType,
    category: 'visa_free' as const,
    defaultStayDays: days,
    description: desc,
    isCustom: false,
  }));
}

// Mutual visa exemption countries (互免签证)
const mutualVisaFree = batch(
  ['vf-rs', 'vf-ae', 'vf-qa', 'vf-by', 'vf-mu', 'vf-sc',
   'vf-bs', 'vf-bb', 'vf-gd', 'vf-ge', 'vf-mv', 'vf-th', 'vf-kz'],
  [
    ['RS', '塞尔维亚'], ['AE', '阿联酋'], ['QA', '卡塔尔'],
    ['BY', '白俄罗斯'], ['MU', '毛里求斯'], ['SC', '塞舌尔'],
    ['BS', '巴哈马'], ['BB', '巴巴多斯'], ['GD', '格林纳达'],
    ['GE', '格鲁吉亚'], ['MV', '马尔代夫'], ['TH', '泰国'],
    ['KZ', '哈萨克斯坦'],
  ],
  '互免签证', 30, '互免签证协定，免签入境停留不超过30天'
);

// Unilateral visa-free (单方面免签 — China grants entry without visa)
const unilateralVisaFree = batch(
  ['vf-jp', 'vf-kr', 'vf-sg', 'vf-my', 'vf-fr', 'vf-de',
   'vf-it', 'vf-nl', 'vf-es', 'vf-ch', 'vf-at', 'vf-be',
   'vf-hu', 'vf-ie', 'vf-no', 'vf-se', 'vf-fi', 'vf-dk',
   'vf-pt', 'vf-gr', 'vf-cz', 'vf-pl', 'vf-gb', 'vf-au',
   'vf-nz', 'vf-us', 'vf-ca', 'vf-bn'],
  [
    ['JP', '日本'], ['KR', '韩国'], ['SG', '新加坡'],
    ['MY', '马来西亚'], ['FR', '法国'], ['DE', '德国'],
    ['IT', '意大利'], ['NL', '荷兰'], ['ES', '西班牙'],
    ['CH', '瑞士'], ['AT', '奥地利'], ['BE', '比利时'],
    ['HU', '匈牙利'], ['IE', '爱尔兰'], ['NO', '挪威'],
    ['SE', '瑞典'], ['FI', '芬兰'], ['DK', '丹麦'],
    ['PT', '葡萄牙'], ['GR', '希腊'], ['CZ', '捷克'],
    ['PL', '波兰'], ['GB', '英国'], ['AU', '澳大利亚'],
    ['NZ', '新西兰'], ['US', '美国'], ['CA', '加拿大'],
    ['BN', '文莱'],
  ],
  '单方面免签', 30,
  '中国单方面免签政策，免签入境停留不超过30天（以最新政策为准）'
);

export const visaFreePolicies: VisaPolicy[] = [
  ...mutualVisaFree,
  ...unilateralVisaFree,
];
```

**Step 2: Verify** — No TS errors.

---

### Task 5: Transit Policy Data

**Files:**
- Create: `miniprogram/data/transit-policies.ts`

**Step 1: Create transit policies**

```typescript
// miniprogram/data/transit-policies.ts
import { VisaPolicy } from '../types/visa';

export const transitPolicies: VisaPolicy[] = [
  {
    id: 'transit-144h',
    country: '*',
    countryName: '适用国家（54国）',
    visaType: '144小时过境免签',
    category: 'transit',
    defaultStayDays: 6, // 144h = 6 days
    description: '144小时过境免签，适用于北京、上海、广州、成都、厦门等口岸，须持有效出境机票',
    isCustom: false,
  },
  {
    id: 'transit-72h',
    country: '*',
    countryName: '适用国家（54国）',
    visaType: '72小时过境免签',
    category: 'transit',
    defaultStayDays: 3, // 72h = 3 days
    description: '72小时过境免签，适用于部分口岸，须持有效出境机票',
    isCustom: false,
  },
  {
    id: 'transit-hainan',
    country: '*',
    countryName: '适用国家（59国）',
    visaType: '海南30天免签',
    category: 'transit',
    defaultStayDays: 30,
    description: '海南入境旅游免签，限团队旅游，停留不超过30天，活动范围限海南省',
    isCustom: false,
  },
];
```

**Step 2: Verify** — No TS errors.

---

### Task 6: Residence Policy Data

**Files:**
- Create: `miniprogram/data/residence-policies.ts`

**Step 1: Create residence permit policies**

```typescript
// miniprogram/data/residence-policies.ts
import { VisaPolicy } from '../types/visa';

export const residencePolicies: VisaPolicy[] = [
  {
    id: 'res-work',
    country: '*', countryName: '所有国家',
    visaType: '居留许可（工作类）', category: 'residence',
    defaultStayDays: 365,
    description: '工作类居留许可，期限以许可证标注为准，默认1年',
    isCustom: false,
  },
  {
    id: 'res-study',
    country: '*', countryName: '所有国家',
    visaType: '居留许可（学习类）', category: 'residence',
    defaultStayDays: 365,
    description: '学习类居留许可，期限以许可证标注为准，默认1年',
    isCustom: false,
  },
  {
    id: 'res-family',
    country: '*', countryName: '所有国家',
    visaType: '居留许可（团聚类）', category: 'residence',
    defaultStayDays: 365,
    description: '家庭团聚类居留许可，期限以许可证标注为准，默认1年',
    isCustom: false,
  },
  {
    id: 'res-journalist',
    country: '*', countryName: '所有国家',
    visaType: '居留许可（记者类）', category: 'residence',
    defaultStayDays: 365,
    description: '常驻记者类居留许可，期限以许可证标注为准，默认1年',
    isCustom: false,
  },
];
```

**Step 2: Commit Phase 1**

```bash
git add miniprogram/types/visa.ts miniprogram/data/
git commit -m "feat: add type definitions and policy data files

Add VisaPolicy/CalcRecord/Country types, 16 visa types,
41 visa-free policies, 3 transit policies, 4 residence permit types,
and 73 countries."
```

---

## Phase 2: Business Logic

### Task 7: Storage Utility

**Files:**
- Create: `miniprogram/utils/storage.ts`

**Step 1: Create storage wrapper**

```typescript
// miniprogram/utils/storage.ts
import { VisaPolicy, CalcRecord } from '../types/visa';

const CUSTOM_RULES_KEY = 'custom_rules';
const CALC_HISTORY_KEY = 'calc_history';
const MAX_HISTORY = 100;

export function getCustomRules(): VisaPolicy[] {
  return wx.getStorageSync(CUSTOM_RULES_KEY) || [];
}

export function saveCustomRules(rules: VisaPolicy[]): void {
  wx.setStorageSync(CUSTOM_RULES_KEY, rules);
}

export function addCustomRule(rule: VisaPolicy): void {
  const rules = getCustomRules();
  rules.push({ ...rule, isCustom: true });
  saveCustomRules(rules);
}

export function updateCustomRule(rule: VisaPolicy): void {
  const rules = getCustomRules();
  const idx = rules.findIndex(r => r.id === rule.id);
  if (idx >= 0) {
    rules[idx] = { ...rule, isCustom: true };
    saveCustomRules(rules);
  }
}

export function deleteCustomRule(id: string): void {
  const rules = getCustomRules().filter(r => r.id !== id);
  saveCustomRules(rules);
}

export function getCalcHistory(): CalcRecord[] {
  return wx.getStorageSync(CALC_HISTORY_KEY) || [];
}

export function addCalcRecord(record: CalcRecord): void {
  const history = getCalcHistory();
  history.unshift(record);
  if (history.length > MAX_HISTORY) {
    history.length = MAX_HISTORY;
  }
  wx.setStorageSync(CALC_HISTORY_KEY, history);
}

export function clearCalcHistory(): void {
  wx.setStorageSync(CALC_HISTORY_KEY, []);
}

export function generateId(): string {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
}
```

**Step 2: Verify** — No TS errors.

---

### Task 8: Policy Matcher

**Files:**
- Create: `miniprogram/utils/policy-matcher.ts`

**Step 1: Create policy matcher**

```typescript
// miniprogram/utils/policy-matcher.ts
import { VisaPolicy } from '../types/visa';
import { visaPolicies } from '../data/visa-policies';
import { visaFreePolicies } from '../data/visa-free-policies';
import { transitPolicies } from '../data/transit-policies';
import { residencePolicies } from '../data/residence-policies';
import { getCustomRules } from './storage';

const allBuiltinPolicies: VisaPolicy[] = [
  ...visaPolicies,
  ...visaFreePolicies,
  ...transitPolicies,
  ...residencePolicies,
];

/**
 * Get all visa types available for a given country code.
 * Returns country-specific policies + generic (*) policies.
 */
export function getVisaTypesForCountry(countryCode: string): VisaPolicy[] {
  const custom = getCustomRules().filter(
    r => r.country === countryCode || r.country === '*'
  );
  const builtin = allBuiltinPolicies.filter(
    r => r.country === countryCode || r.country === '*'
  );

  // Merge: custom overrides builtin with same country+visaType
  const customKeys = new Set(custom.map(r => `${r.country}|${r.visaType}`));
  const merged = [
    ...custom,
    ...builtin.filter(r => !customKeys.has(`${r.country}|${r.visaType}`)),
  ];
  return merged;
}

/**
 * Find exact policy match for country + visaType.
 * Custom rules take priority over builtin.
 */
export function findPolicy(
  countryCode: string,
  visaType: string
): VisaPolicy | undefined {
  // 1. Custom rule — exact country match
  const customRules = getCustomRules();
  const customExact = customRules.find(
    r => r.country === countryCode && r.visaType === visaType
  );
  if (customExact) return customExact;

  // 2. Custom rule — wildcard country
  const customWild = customRules.find(
    r => r.country === '*' && r.visaType === visaType
  );
  if (customWild) return customWild;

  // 3. Builtin — exact country match
  const builtinExact = allBuiltinPolicies.find(
    r => r.country === countryCode && r.visaType === visaType
  );
  if (builtinExact) return builtinExact;

  // 4. Builtin — wildcard country
  return allBuiltinPolicies.find(
    r => r.country === '*' && r.visaType === visaType
  );
}

/**
 * Get all builtin policies (for rules management page).
 */
export function getAllBuiltinPolicies(): VisaPolicy[] {
  return allBuiltinPolicies;
}
```

**Step 2: Verify** — No TS errors.

---

### Task 9: Calculator Core Logic

**Files:**
- Create: `miniprogram/utils/calculator.ts`

**Step 1: Create calculator**

```typescript
// miniprogram/utils/calculator.ts
import { EntryExit, CalcResult } from '../types/visa';

/**
 * Parse 'YYYY-MM-DD' to a Date at midnight local time.
 */
function parseDate(s: string): Date {
  const [y, m, d] = s.split('-').map(Number);
  return new Date(y, m - 1, d);
}

/**
 * Format Date → 'YYYY-MM-DD'.
 */
export function formatDate(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/**
 * Days between two date strings. Entry day = day 0, so:
 * diffDays('2025-01-01', '2025-01-01') = 0
 * diffDays('2025-01-01', '2025-01-02') = 1
 */
function diffDays(from: string, to: string): number {
  const ms = parseDate(to).getTime() - parseDate(from).getTime();
  return Math.round(ms / 86400000);
}

/**
 * Get today as 'YYYY-MM-DD'.
 */
export function today(): string {
  return formatDate(new Date());
}

/**
 * Single-entry overstay calculation.
 *
 * Rule: entry day = day 0, next day = day 1.
 * With allowedDays=30 and entryDate='2025-01-01',
 * deadline = '2025-01-31' (entry + 30 days).
 */
export function calcSingle(
  entryDate: string,
  exitDate: string,
  allowedDays: number
): CalcResult {
  // D visa (unlimited stay)
  if (allowedDays < 0) {
    return {
      actualDays: diffDays(entryDate, exitDate),
      allowedDays: -1,
      isOverstay: false,
      overstayDays: 0,
      deadline: '无期限',
    };
  }

  const actual = diffDays(entryDate, exitDate);
  const deadlineDate = new Date(parseDate(entryDate));
  deadlineDate.setDate(deadlineDate.getDate() + allowedDays);
  const deadline = formatDate(deadlineDate);

  const isOverstay = actual > allowedDays;
  const overstayDays = isOverstay ? actual - allowedDays : 0;

  return { actualDays: actual, allowedDays, isOverstay, overstayDays, deadline };
}

/**
 * Multi-entry overstay calculation (rolling window).
 *
 * Looks back `periodDays` from the last exit date.
 * Sums all days spent within that window.
 * Overstay if sum > maxStayDays.
 */
export function calcMulti(
  entries: EntryExit[],
  periodDays: number,
  maxStayDays: number
): CalcResult {
  if (entries.length === 0) {
    return {
      actualDays: 0,
      allowedDays: maxStayDays,
      isOverstay: false,
      overstayDays: 0,
      deadline: '',
    };
  }

  // Sort by entry date
  const sorted = [...entries].sort(
    (a, b) => parseDate(a.entryDate).getTime() - parseDate(b.entryDate).getTime()
  );

  // Window end = last exit date
  const lastExit = sorted[sorted.length - 1].exitDate;
  const windowEnd = parseDate(lastExit);
  const windowStart = new Date(windowEnd);
  windowStart.setDate(windowStart.getDate() - periodDays);

  // Sum days within window for each entry
  let totalDays = 0;
  for (const entry of sorted) {
    const entryStart = parseDate(entry.entryDate);
    const entryEnd = parseDate(entry.exitDate);

    // Clamp to window
    const clampedStart = entryStart < windowStart ? windowStart : entryStart;
    const clampedEnd = entryEnd > windowEnd ? windowEnd : entryEnd;

    if (clampedStart <= clampedEnd) {
      totalDays += Math.round(
        (clampedEnd.getTime() - clampedStart.getTime()) / 86400000
      );
    }
  }

  const isOverstay = totalDays > maxStayDays;
  const overstayDays = isOverstay ? totalDays - maxStayDays : 0;

  // Deadline: estimate from first entry in window
  const firstInWindow = sorted.find(
    e => parseDate(e.entryDate) >= windowStart
  );
  let deadline = '';
  if (firstInWindow) {
    const dl = new Date(parseDate(firstInWindow.entryDate));
    dl.setDate(dl.getDate() + maxStayDays);
    deadline = formatDate(dl);
  }

  return {
    actualDays: totalDays,
    allowedDays: maxStayDays,
    isOverstay,
    overstayDays,
    deadline,
  };
}
```

**Step 2: Commit Phase 2**

```bash
git add miniprogram/utils/storage.ts miniprogram/utils/policy-matcher.ts miniprogram/utils/calculator.ts
git commit -m "feat: add business logic — storage, policy matcher, calculator

Storage: custom rules and history CRUD with wx.storage.
Policy matcher: custom-rule-first lookup with wildcard fallback.
Calculator: single-entry and multi-entry (rolling window) overstay calc."
```

---

## Phase 3: App Configuration

### Task 10: Update App Config & Typings

**Files:**
- Modify: `miniprogram/app.json`
- Modify: `miniprogram/app.ts`
- Modify: `miniprogram/app.scss`
- Modify: `typings/index.d.ts`

**Step 1: Update `miniprogram/app.json`**

Replace full content:

```json
{
  "pages": [
    "pages/index/index",
    "pages/history/history",
    "pages/rules/rules"
  ],
  "window": {
    "navigationBarTextStyle": "black",
    "navigationStyle": "custom"
  },
  "style": "v2",
  "rendererOptions": {
    "skyline": {
      "defaultDisplayBlock": true,
      "defaultContentBox": true,
      "tagNameStyleIsolation": "legacy",
      "disableABTest": true,
      "sdkVersionBegin": "3.0.0",
      "sdkVersionEnd": "15.255.255"
    }
  },
  "componentFramework": "glass-easel",
  "sitemapLocation": "sitemap.json",
  "lazyCodeLoading": "requiredComponents"
}
```

**Step 2: Update `miniprogram/app.ts`**

```typescript
// app.ts
App<IAppOption>({
  globalData: {},
  onLaunch() {
    // no-op
  },
})
```

**Step 3: Update `miniprogram/app.scss`**

```scss
page {
  height: 100vh;
  display: flex;
  flex-direction: column;
  font-family: -apple-system, BlinkMacSystemFont, 'Helvetica Neue',
    'PingFang SC', 'Microsoft YaHei', sans-serif;
  font-size: 28rpx;
  color: #333;
  background: #f5f5f5;
}

.container {
  padding: 24rpx;
}
```

**Step 4: Update `typings/index.d.ts`**

```typescript
/// <reference path="./types/index.d.ts" />

interface IAppOption {
  globalData: {}
}
```

**Step 5: Delete boilerplate files**

```bash
rm -rf miniprogram/pages/logs
rm miniprogram/utils/util.ts
```

**Step 6: Commit**

```bash
git add -A
git commit -m "chore: update app config, remove boilerplate

Register index/history/rules pages, remove logs page and util.ts,
simplify app.ts and typings."
```

---

## Phase 4: UI Components

### Task 11: Result Card Component

**Files:**
- Create: `miniprogram/components/result-card/result-card.ts`
- Create: `miniprogram/components/result-card/result-card.wxml`
- Create: `miniprogram/components/result-card/result-card.json`
- Create: `miniprogram/components/result-card/result-card.scss`

**Step 1: result-card.json**

```json
{
  "component": true
}
```

**Step 2: result-card.ts**

```typescript
Component({
  properties: {
    visible: { type: Boolean, value: false },
    actualDays: { type: Number, value: 0 },
    allowedDays: { type: Number, value: 0 },
    isOverstay: { type: Boolean, value: false },
    overstayDays: { type: Number, value: 0 },
    deadline: { type: String, value: '' },
    policyDesc: { type: String, value: '' },
  },
  data: {},
  methods: {},
})
```

**Step 3: result-card.wxml**

```xml
<view class="result-card" wx:if="{{visible}}">
  <view class="result-header {{isOverstay ? 'overstay' : 'legal'}}">
    <text class="result-icon">{{isOverstay ? '⚠' : '✓'}}</text>
    <text class="result-title">{{isOverstay ? '逾期居留' : '未逾期'}}</text>
  </view>

  <view class="result-body">
    <view class="result-row">
      <text class="label">实际停留</text>
      <text class="value">{{actualDays}} 天</text>
    </view>
    <view class="result-row" wx:if="{{allowedDays >= 0}}">
      <text class="label">允许停留</text>
      <text class="value">{{allowedDays}} 天</text>
    </view>
    <view class="result-row" wx:if="{{allowedDays < 0}}">
      <text class="label">允许停留</text>
      <text class="value">无限制</text>
    </view>
    <view class="result-row" wx:if="{{isOverstay}}">
      <text class="label overstay-text">逾期天数</text>
      <text class="value overstay-text">{{overstayDays}} 天</text>
    </view>
    <view class="result-row">
      <text class="label">合法截止日</text>
      <text class="value">{{deadline}}</text>
    </view>
    <view class="result-row policy">
      <text class="label">政策依据</text>
      <text class="value policy-desc">{{policyDesc}}</text>
    </view>
  </view>
</view>
```

**Step 4: result-card.scss**

```scss
.result-card {
  margin: 24rpx 0;
  background: #fff;
  border-radius: 16rpx;
  overflow: hidden;
  box-shadow: 0 2rpx 12rpx rgba(0, 0, 0, 0.06);
}

.result-header {
  display: flex;
  align-items: center;
  padding: 24rpx 32rpx;
  color: #fff;

  &.legal { background: #07c160; }
  &.overstay { background: #ee0a24; }
}

.result-icon {
  font-size: 40rpx;
  margin-right: 16rpx;
}

.result-title {
  font-size: 34rpx;
  font-weight: bold;
}

.result-body {
  padding: 16rpx 32rpx;
}

.result-row {
  display: flex;
  justify-content: space-between;
  padding: 16rpx 0;
  border-bottom: 1rpx solid #f0f0f0;

  &:last-child { border-bottom: none; }
}

.label {
  color: #666;
}

.value {
  font-weight: 500;
}

.overstay-text {
  color: #ee0a24;
  font-weight: bold;
}

.policy {
  flex-direction: column;
}

.policy-desc {
  margin-top: 8rpx;
  font-size: 26rpx;
  color: #999;
  font-weight: normal;
}
```

---

### Task 12: Country Picker Component

**Files:**
- Create: `miniprogram/components/country-picker/country-picker.ts`
- Create: `miniprogram/components/country-picker/country-picker.wxml`
- Create: `miniprogram/components/country-picker/country-picker.json`
- Create: `miniprogram/components/country-picker/country-picker.scss`

**Step 1: country-picker.json**

```json
{
  "component": true
}
```

**Step 2: country-picker.ts**

```typescript
import { countries } from '../../data/countries';

Component({
  properties: {
    value: { type: String, value: '' },  // Selected country code
  },
  data: {
    countries: countries,
    countryNames: countries.map(c => c.nameZh),
    selectedIndex: 0,
    displayName: '请选择国籍',
  },
  observers: {
    value(code: string) {
      if (!code) {
        this.setData({ displayName: '请选择国籍', selectedIndex: 0 });
        return;
      }
      const idx = countries.findIndex(c => c.code === code);
      if (idx >= 0) {
        this.setData({
          displayName: countries[idx].nameZh,
          selectedIndex: idx,
        });
      }
    },
  },
  methods: {
    onPickerChange(e: WechatMiniprogram.PickerChange) {
      const idx = Number(e.detail.value);
      const country = countries[idx];
      this.setData({ selectedIndex: idx, displayName: country.nameZh });
      this.triggerEvent('change', {
        code: country.code,
        nameZh: country.nameZh,
        nameEn: country.nameEn,
      });
    },
  },
})
```

**Step 3: country-picker.wxml**

```xml
<picker
  mode="selector"
  range="{{countryNames}}"
  value="{{selectedIndex}}"
  bindchange="onPickerChange"
>
  <view class="picker-trigger">
    <text class="picker-label">{{displayName}}</text>
    <text class="picker-arrow">›</text>
  </view>
</picker>
```

**Step 4: country-picker.scss**

```scss
.picker-trigger {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 20rpx 0;
}

.picker-label {
  font-size: 30rpx;
  color: #333;
}

.picker-arrow {
  font-size: 36rpx;
  color: #999;
}
```

**Step 5: Commit Phase 4**

```bash
git add miniprogram/components/result-card/ miniprogram/components/country-picker/
git commit -m "feat: add result-card and country-picker components"
```

---

## Phase 5: Pages

### Task 13: Index Page — Calculator

**Files:**
- Overwrite: `miniprogram/pages/index/index.ts`
- Overwrite: `miniprogram/pages/index/index.wxml`
- Overwrite: `miniprogram/pages/index/index.json`
- Overwrite: `miniprogram/pages/index/index.scss`

**Step 1: index.json**

```json
{
  "usingComponents": {
    "navigation-bar": "/components/navigation-bar/navigation-bar",
    "country-picker": "/components/country-picker/country-picker",
    "result-card": "/components/result-card/result-card"
  }
}
```

**Step 2: index.ts**

```typescript
import { VisaPolicy, EntryExit, CalcRecord } from '../../types/visa';
import { getVisaTypesForCountry, findPolicy } from '../../utils/policy-matcher';
import { calcSingle, calcMulti, today, formatDate } from '../../utils/calculator';
import { addCalcRecord, generateId } from '../../utils/storage';
import { countries } from '../../data/countries';

Component({
  data: {
    // Form state
    countryCode: '',
    countryName: '',
    visaTypes: [] as VisaPolicy[],
    visaTypeNames: [] as string[],
    visaTypeIndex: -1,
    selectedPolicy: null as VisaPolicy | null,
    allowedDays: '',
    entryDate: '',
    exitDate: today(),

    // Multi-entry mode
    mode: 'single' as 'single' | 'multi',
    entries: [{ entryDate: '', exitDate: today() }] as EntryExit[],

    // Result
    showResult: false,
    resultActualDays: 0,
    resultAllowedDays: 0,
    resultIsOverstay: false,
    resultOverstayDays: 0,
    resultDeadline: '',
    resultPolicyDesc: '',

    // Date range for pickers
    minDate: '2000-01-01',
    maxDate: formatDate(new Date()),
  },

  methods: {
    onCountryChange(e: WechatMiniprogram.CustomEvent) {
      const { code, nameZh } = e.detail;
      const types = getVisaTypesForCountry(code);
      this.setData({
        countryCode: code,
        countryName: nameZh,
        visaTypes: types,
        visaTypeNames: types.map(t => t.visaType),
        visaTypeIndex: -1,
        selectedPolicy: null,
        allowedDays: '',
        showResult: false,
      });
    },

    onVisaTypePick(e: WechatMiniprogram.PickerChange) {
      const idx = Number(e.detail.value);
      const policy = this.data.visaTypes[idx];
      this.setData({
        visaTypeIndex: idx,
        selectedPolicy: policy,
        allowedDays: policy.defaultStayDays < 0 ? '不限' : String(policy.defaultStayDays),
        showResult: false,
      });
    },

    onAllowedDaysInput(e: WechatMiniprogram.Input) {
      this.setData({ allowedDays: e.detail.value });
    },

    onEntryDateChange(e: WechatMiniprogram.PickerChange) {
      this.setData({ entryDate: e.detail.value as string, showResult: false });
    },

    onExitDateChange(e: WechatMiniprogram.PickerChange) {
      this.setData({ exitDate: e.detail.value as string, showResult: false });
    },

    onModeSwitch() {
      const newMode = this.data.mode === 'single' ? 'multi' : 'single';
      this.setData({
        mode: newMode,
        entries: [{ entryDate: '', exitDate: today() }],
        showResult: false,
      });
    },

    // Multi-entry handlers
    onMultiEntryDate(e: WechatMiniprogram.PickerChange) {
      const idx = Number(e.currentTarget.dataset.idx);
      const key = `entries[${idx}].entryDate`;
      this.setData({ [key]: e.detail.value, showResult: false });
    },

    onMultiExitDate(e: WechatMiniprogram.PickerChange) {
      const idx = Number(e.currentTarget.dataset.idx);
      const key = `entries[${idx}].exitDate`;
      this.setData({ [key]: e.detail.value, showResult: false });
    },

    addEntry() {
      const entries = this.data.entries.concat({ entryDate: '', exitDate: today() });
      this.setData({ entries });
    },

    removeEntry(e: WechatMiniprogram.CustomEvent) {
      const idx = Number(e.currentTarget.dataset.idx);
      const entries = this.data.entries.filter((_: EntryExit, i: number) => i !== idx);
      if (entries.length === 0) entries.push({ entryDate: '', exitDate: today() });
      this.setData({ entries });
    },

    // Calculate
    onCalc() {
      const { mode, selectedPolicy, allowedDays, entryDate, exitDate, entries,
              countryCode, countryName } = this.data;

      if (!selectedPolicy) {
        wx.showToast({ title: '请选择签证类型', icon: 'none' });
        return;
      }

      const days = allowedDays === '不限' ? -1 : parseInt(allowedDays, 10);
      if (isNaN(days) && allowedDays !== '不限') {
        wx.showToast({ title: '请输入允许停留天数', icon: 'none' });
        return;
      }

      if (mode === 'single') {
        if (!entryDate) {
          wx.showToast({ title: '请选择入境日期', icon: 'none' });
          return;
        }
        const result = calcSingle(entryDate, exitDate, days);
        this.setData({
          showResult: true,
          resultActualDays: result.actualDays,
          resultAllowedDays: result.allowedDays,
          resultIsOverstay: result.isOverstay,
          resultOverstayDays: result.overstayDays,
          resultDeadline: result.deadline,
          resultPolicyDesc: selectedPolicy.description,
        });

        addCalcRecord({
          id: generateId(),
          timestamp: Date.now(),
          country: countryCode,
          countryName,
          visaType: selectedPolicy.visaType,
          entries: [{ entryDate, exitDate }],
          allowedDays: days,
          actualDays: result.actualDays,
          isOverstay: result.isOverstay,
          overstayDays: result.overstayDays,
          deadline: result.deadline,
          policyDesc: selectedPolicy.description,
        });
      } else {
        // Multi-entry
        const validEntries = entries.filter(
          (en: EntryExit) => en.entryDate && en.exitDate
        );
        if (validEntries.length === 0) {
          wx.showToast({ title: '请至少填写一条入出境记录', icon: 'none' });
          return;
        }

        const rule = selectedPolicy.rule;
        if (!rule) {
          wx.showToast({ title: '该签证类型不支持多次入出境计算', icon: 'none' });
          return;
        }

        const result = calcMulti(validEntries, rule.periodDays, rule.maxStayDays);
        this.setData({
          showResult: true,
          resultActualDays: result.actualDays,
          resultAllowedDays: result.allowedDays,
          resultIsOverstay: result.isOverstay,
          resultOverstayDays: result.overstayDays,
          resultDeadline: result.deadline,
          resultPolicyDesc: selectedPolicy.description,
        });

        addCalcRecord({
          id: generateId(),
          timestamp: Date.now(),
          country: countryCode,
          countryName,
          visaType: selectedPolicy.visaType,
          entries: validEntries,
          allowedDays: rule.maxStayDays,
          actualDays: result.actualDays,
          isOverstay: result.isOverstay,
          overstayDays: result.overstayDays,
          deadline: result.deadline,
          policyDesc: selectedPolicy.description,
        });
      }
    },

    goHistory() {
      wx.navigateTo({ url: '/pages/history/history' });
    },

    goRules() {
      wx.navigateTo({ url: '/pages/rules/rules' });
    },
  },
})
```

**Step 3: index.wxml**

```xml
<navigation-bar title="逾期居留计算器" back="{{false}}" color="black" background="#FFF" />
<scroll-view class="scrollarea" scroll-y type="list">
  <view class="container">

    <!-- Country -->
    <view class="form-section">
      <text class="section-label">国籍</text>
      <country-picker value="{{countryCode}}" bind:change="onCountryChange" />
    </view>

    <!-- Visa Type -->
    <view class="form-section" wx:if="{{countryCode}}">
      <text class="section-label">签证类型</text>
      <picker mode="selector" range="{{visaTypeNames}}" value="{{visaTypeIndex}}"
              bindchange="onVisaTypePick" disabled="{{visaTypeNames.length === 0}}">
        <view class="picker-trigger">
          <text>{{visaTypeIndex >= 0 ? visaTypeNames[visaTypeIndex] : '请选择签证类型'}}</text>
          <text class="arrow">›</text>
        </view>
      </picker>
      <view class="policy-hint" wx:if="{{selectedPolicy}}">
        {{selectedPolicy.description}}
      </view>
    </view>

    <!-- Allowed Days -->
    <view class="form-section" wx:if="{{selectedPolicy}}">
      <text class="section-label">允许停留天数</text>
      <input class="input-field" type="number" value="{{allowedDays}}"
             placeholder="允许停留天数" bindinput="onAllowedDaysInput"
             disabled="{{allowedDays === '不限'}}" />
    </view>

    <!-- Mode Switch -->
    <view class="form-section mode-switch" wx:if="{{selectedPolicy}}">
      <text class="section-label">入出境模式</text>
      <view class="switch-row" bindtap="onModeSwitch">
        <text class="mode-label {{mode === 'single' ? 'active' : ''}}">单次</text>
        <text class="mode-divider">/</text>
        <text class="mode-label {{mode === 'multi' ? 'active' : ''}}">多次</text>
      </view>
    </view>

    <!-- Single Entry Mode -->
    <block wx:if="{{mode === 'single' && selectedPolicy}}">
      <view class="form-section">
        <text class="section-label">入境日期</text>
        <picker mode="date" value="{{entryDate}}" start="{{minDate}}" end="{{maxDate}}"
                bindchange="onEntryDateChange">
          <view class="picker-trigger">
            <text>{{entryDate || '请选择入境日期'}}</text>
            <text class="arrow">›</text>
          </view>
        </picker>
      </view>
      <view class="form-section">
        <text class="section-label">出境日期（或当前日期）</text>
        <picker mode="date" value="{{exitDate}}" start="{{minDate}}" end="{{maxDate}}"
                bindchange="onExitDateChange">
          <view class="picker-trigger">
            <text>{{exitDate || '请选择出境日期'}}</text>
            <text class="arrow">›</text>
          </view>
        </picker>
      </view>
    </block>

    <!-- Multi Entry Mode -->
    <block wx:if="{{mode === 'multi' && selectedPolicy}}">
      <view class="form-section" wx:for="{{entries}}" wx:key="index">
        <view class="entry-header">
          <text class="section-label">第 {{index + 1}} 次入出境</text>
          <text class="remove-btn" bindtap="removeEntry" data-idx="{{index}}"
                wx:if="{{entries.length > 1}}">删除</text>
        </view>
        <picker mode="date" value="{{item.entryDate}}" start="{{minDate}}" end="{{maxDate}}"
                bindchange="onMultiEntryDate" data-idx="{{index}}">
          <view class="picker-trigger sub">
            <text class="sub-label">入境</text>
            <text>{{item.entryDate || '选择日期'}}</text>
          </view>
        </picker>
        <picker mode="date" value="{{item.exitDate}}" start="{{minDate}}" end="{{maxDate}}"
                bindchange="onMultiExitDate" data-idx="{{index}}">
          <view class="picker-trigger sub">
            <text class="sub-label">出境</text>
            <text>{{item.exitDate || '选择日期'}}</text>
          </view>
        </picker>
      </view>
      <view class="add-entry" bindtap="addEntry">+ 添加入出境记录</view>
    </block>

    <!-- Calculate Button -->
    <view class="calc-btn" bindtap="onCalc" wx:if="{{selectedPolicy}}">计算</view>

    <!-- Result -->
    <result-card
      visible="{{showResult}}"
      actualDays="{{resultActualDays}}"
      allowedDays="{{resultAllowedDays}}"
      isOverstay="{{resultIsOverstay}}"
      overstayDays="{{resultOverstayDays}}"
      deadline="{{resultDeadline}}"
      policyDesc="{{resultPolicyDesc}}"
    />

    <!-- Bottom Navigation -->
    <view class="bottom-nav">
      <view class="nav-item" bindtap="goHistory">历史记录</view>
      <view class="nav-item" bindtap="goRules">规则管理</view>
    </view>

  </view>
</scroll-view>
```

**Step 4: index.scss**

```scss
page {
  height: 100vh;
  display: flex;
  flex-direction: column;
}

.scrollarea {
  flex: 1;
  overflow-y: hidden;
}

.container {
  padding: 24rpx;
}

.form-section {
  background: #fff;
  border-radius: 12rpx;
  padding: 20rpx 28rpx;
  margin-bottom: 20rpx;
}

.section-label {
  font-size: 26rpx;
  color: #888;
  display: block;
  margin-bottom: 8rpx;
}

.picker-trigger {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 12rpx 0;
  font-size: 30rpx;

  &.sub {
    padding-left: 16rpx;
    border-bottom: 1rpx solid #f0f0f0;
  }
}

.sub-label {
  color: #666;
  margin-right: 24rpx;
  min-width: 60rpx;
}

.arrow {
  font-size: 36rpx;
  color: #ccc;
}

.policy-hint {
  font-size: 24rpx;
  color: #999;
  margin-top: 8rpx;
  padding: 8rpx 0;
  border-top: 1rpx solid #f5f5f5;
}

.input-field {
  padding: 12rpx 0;
  font-size: 30rpx;
}

.switch-row {
  display: flex;
  align-items: center;
  padding: 8rpx 0;
}

.mode-label {
  font-size: 30rpx;
  color: #999;
  padding: 8rpx 24rpx;

  &.active {
    color: #1989fa;
    font-weight: bold;
  }
}

.mode-divider {
  color: #ddd;
}

.entry-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.remove-btn {
  font-size: 26rpx;
  color: #ee0a24;
}

.add-entry {
  text-align: center;
  padding: 20rpx;
  color: #1989fa;
  font-size: 28rpx;
  background: #fff;
  border-radius: 12rpx;
  margin-bottom: 20rpx;
}

.calc-btn {
  background: #1989fa;
  color: #fff;
  text-align: center;
  padding: 24rpx;
  border-radius: 12rpx;
  font-size: 32rpx;
  font-weight: bold;
  margin: 12rpx 0;
}

.bottom-nav {
  display: flex;
  margin-top: 40rpx;
  margin-bottom: 60rpx;
}

.nav-item {
  flex: 1;
  text-align: center;
  padding: 20rpx;
  color: #1989fa;
  font-size: 28rpx;
  background: #fff;
  border-radius: 12rpx;

  &:first-child { margin-right: 20rpx; }
}
```

**Step 5: Commit**

```bash
git add miniprogram/pages/index/
git commit -m "feat: build calculator main page

Replace boilerplate with overstay calculator UI.
Country/visa picker, single/multi entry modes,
result display via result-card component."
```

---

### Task 14: History Page

**Files:**
- Create: `miniprogram/pages/history/history.ts`
- Create: `miniprogram/pages/history/history.wxml`
- Create: `miniprogram/pages/history/history.json`
- Create: `miniprogram/pages/history/history.scss`

**Step 1: history.json**

```json
{
  "usingComponents": {
    "navigation-bar": "/components/navigation-bar/navigation-bar"
  }
}
```

**Step 2: history.ts**

```typescript
import { CalcRecord } from '../../types/visa';
import { getCalcHistory, clearCalcHistory } from '../../utils/storage';

Component({
  data: {
    records: [] as CalcRecord[],
  },

  lifetimes: {
    attached() {
      this.loadHistory();
    },
  },

  pageLifetimes: {
    show() {
      this.loadHistory();
    },
  },

  methods: {
    loadHistory() {
      this.setData({ records: getCalcHistory() });
    },

    formatTime(ts: number): string {
      const d = new Date(ts);
      const pad = (n: number) => String(n).padStart(2, '0');
      return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
    },

    onClear() {
      wx.showModal({
        title: '确认清空',
        content: '确定要清空所有历史记录吗？',
        success: (res) => {
          if (res.confirm) {
            clearCalcHistory();
            this.setData({ records: [] });
          }
        },
      });
    },
  },
})
```

**Step 3: history.wxml**

```xml
<navigation-bar title="历史记录" back="{{true}}" color="black" background="#FFF" />
<scroll-view class="scrollarea" scroll-y type="list">
  <view class="container">

    <view class="empty" wx:if="{{records.length === 0}}">
      <text>暂无计算记录</text>
    </view>

    <view class="record-card {{item.isOverstay ? 'overstay' : 'legal'}}"
          wx:for="{{records}}" wx:key="id">
      <view class="record-header">
        <text class="record-country">{{item.countryName}} · {{item.visaType}}</text>
        <text class="record-badge {{item.isOverstay ? 'badge-overstay' : 'badge-legal'}}">
          {{item.isOverstay ? '逾期' : '正常'}}
        </text>
      </view>
      <view class="record-detail">
        <text>入境：{{item.entries[0].entryDate}}</text>
        <text>出境：{{item.entries[item.entries.length - 1].exitDate}}</text>
      </view>
      <view class="record-detail">
        <text>实际 {{item.actualDays}} 天 / 允许 {{item.allowedDays >= 0 ? item.allowedDays + ' 天' : '无限制'}}</text>
        <text wx:if="{{item.isOverstay}}" class="overstay-text">逾期 {{item.overstayDays}} 天</text>
      </view>
      <view class="record-time">
        <!-- Inline time format since WXS is more compatible than calling methods in WXML -->
      </view>
    </view>

    <view class="clear-btn" bindtap="onClear" wx:if="{{records.length > 0}}">
      清空历史记录
    </view>

  </view>
</scroll-view>
```

**Step 4: history.scss**

```scss
page {
  height: 100vh;
  display: flex;
  flex-direction: column;
}

.scrollarea {
  flex: 1;
  overflow-y: hidden;
}

.container {
  padding: 24rpx;
}

.empty {
  text-align: center;
  padding: 120rpx 0;
  color: #999;
}

.record-card {
  background: #fff;
  border-radius: 12rpx;
  padding: 24rpx 28rpx;
  margin-bottom: 20rpx;
  border-left: 6rpx solid #07c160;

  &.overstay { border-left-color: #ee0a24; }
}

.record-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 12rpx;
}

.record-country {
  font-size: 30rpx;
  font-weight: bold;
}

.record-badge {
  font-size: 22rpx;
  padding: 4rpx 16rpx;
  border-radius: 20rpx;
  color: #fff;
}

.badge-legal { background: #07c160; }
.badge-overstay { background: #ee0a24; }

.record-detail {
  display: flex;
  justify-content: space-between;
  font-size: 26rpx;
  color: #666;
  padding: 6rpx 0;
}

.overstay-text {
  color: #ee0a24;
  font-weight: bold;
}

.record-time {
  font-size: 22rpx;
  color: #bbb;
  margin-top: 8rpx;
}

.clear-btn {
  text-align: center;
  padding: 20rpx;
  color: #ee0a24;
  font-size: 28rpx;
  margin-top: 20rpx;
  margin-bottom: 60rpx;
}
```

**Step 5: Commit**

```bash
git add miniprogram/pages/history/
git commit -m "feat: add history page with record list and clear function"
```

---

### Task 15: Rules Management Page

**Files:**
- Create: `miniprogram/pages/rules/rules.ts`
- Create: `miniprogram/pages/rules/rules.wxml`
- Create: `miniprogram/pages/rules/rules.json`
- Create: `miniprogram/pages/rules/rules.scss`

**Step 1: rules.json**

```json
{
  "usingComponents": {
    "navigation-bar": "/components/navigation-bar/navigation-bar",
    "country-picker": "/components/country-picker/country-picker"
  }
}
```

**Step 2: rules.ts**

```typescript
import { VisaPolicy } from '../../types/visa';
import { getAllBuiltinPolicies } from '../../utils/policy-matcher';
import {
  getCustomRules, addCustomRule, updateCustomRule,
  deleteCustomRule, generateId,
} from '../../utils/storage';

Component({
  data: {
    tab: 'builtin' as 'builtin' | 'custom',
    builtinRules: [] as VisaPolicy[],
    customRules: [] as VisaPolicy[],
    categories: ['visa', 'visa_free', 'transit', 'residence'] as const,
    categoryNames: ['普通签证', '免签', '过境免签', '居留许可'],
    filterCategory: -1,

    // Form for add/edit
    showForm: false,
    editingRule: null as VisaPolicy | null,
    formCountry: '',
    formCountryName: '',
    formVisaType: '',
    formCategory: 0,
    formStayDays: '',
    formDesc: '',
  },

  lifetimes: {
    attached() {
      this.setData({
        builtinRules: getAllBuiltinPolicies(),
        customRules: getCustomRules(),
      });
    },
  },

  methods: {
    switchTab(e: WechatMiniprogram.CustomEvent) {
      this.setData({ tab: e.currentTarget.dataset.tab });
    },

    onFilterCategory(e: WechatMiniprogram.PickerChange) {
      this.setData({ filterCategory: Number(e.detail.value) });
    },

    clearFilter() {
      this.setData({ filterCategory: -1 });
    },

    getFilteredBuiltin(): VisaPolicy[] {
      const { builtinRules, filterCategory, categories } = this.data;
      if (filterCategory < 0) return builtinRules;
      return builtinRules.filter(r => r.category === categories[filterCategory]);
    },

    // Add/Edit form
    showAddForm() {
      this.setData({
        showForm: true,
        editingRule: null,
        formCountry: '',
        formCountryName: '',
        formVisaType: '',
        formCategory: 0,
        formStayDays: '',
        formDesc: '',
      });
    },

    showEditForm(e: WechatMiniprogram.CustomEvent) {
      const rule = this.data.customRules[e.currentTarget.dataset.idx];
      const catIdx = this.data.categories.indexOf(rule.category);
      this.setData({
        showForm: true,
        editingRule: rule,
        formCountry: rule.country,
        formCountryName: rule.countryName,
        formVisaType: rule.visaType,
        formCategory: catIdx >= 0 ? catIdx : 0,
        formStayDays: String(rule.defaultStayDays),
        formDesc: rule.description,
      });
    },

    hideForm() {
      this.setData({ showForm: false, editingRule: null });
    },

    onFormCountry(e: WechatMiniprogram.CustomEvent) {
      this.setData({
        formCountry: e.detail.code,
        formCountryName: e.detail.nameZh,
      });
    },

    onFormVisaType(e: WechatMiniprogram.Input) {
      this.setData({ formVisaType: e.detail.value });
    },

    onFormCategory(e: WechatMiniprogram.PickerChange) {
      this.setData({ formCategory: Number(e.detail.value) });
    },

    onFormStayDays(e: WechatMiniprogram.Input) {
      this.setData({ formStayDays: e.detail.value });
    },

    onFormDesc(e: WechatMiniprogram.Input) {
      this.setData({ formDesc: e.detail.value });
    },

    saveForm() {
      const { editingRule, formCountry, formCountryName,
              formVisaType, formCategory, formStayDays,
              formDesc, categories } = this.data;

      if (!formVisaType) {
        wx.showToast({ title: '请输入签证类型名称', icon: 'none' });
        return;
      }

      const days = parseInt(formStayDays, 10);
      if (isNaN(days) || days < 0) {
        wx.showToast({ title: '请输入有效的停留天数', icon: 'none' });
        return;
      }

      const rule: VisaPolicy = {
        id: editingRule ? editingRule.id : generateId(),
        country: formCountry || '*',
        countryName: formCountryName || '所有国家',
        visaType: formVisaType,
        category: categories[formCategory],
        defaultStayDays: days,
        description: formDesc || formVisaType,
        isCustom: true,
      };

      if (editingRule) {
        updateCustomRule(rule);
      } else {
        addCustomRule(rule);
      }

      this.setData({
        customRules: getCustomRules(),
        showForm: false,
        editingRule: null,
      });
      wx.showToast({ title: '已保存', icon: 'success' });
    },

    onDeleteRule(e: WechatMiniprogram.CustomEvent) {
      const idx = e.currentTarget.dataset.idx;
      const rule = this.data.customRules[idx];
      wx.showModal({
        title: '确认删除',
        content: `确定删除"${rule.visaType}"吗？`,
        success: (res) => {
          if (res.confirm) {
            deleteCustomRule(rule.id);
            this.setData({ customRules: getCustomRules() });
          }
        },
      });
    },
  },
})
```

**Step 3: rules.wxml**

```xml
<navigation-bar title="规则管理" back="{{true}}" color="black" background="#FFF" />
<scroll-view class="scrollarea" scroll-y type="list">
  <view class="container">

    <!-- Tabs -->
    <view class="tabs">
      <view class="tab {{tab === 'builtin' ? 'active' : ''}}"
            bindtap="switchTab" data-tab="builtin">内置规则</view>
      <view class="tab {{tab === 'custom' ? 'active' : ''}}"
            bindtap="switchTab" data-tab="custom">自定义规则</view>
    </view>

    <!-- Builtin Rules -->
    <block wx:if="{{tab === 'builtin'}}">
      <view class="filter-row">
        <picker mode="selector" range="{{categoryNames}}" bindchange="onFilterCategory">
          <text class="filter-btn">
            {{filterCategory >= 0 ? categoryNames[filterCategory] : '筛选分类'}}
          </text>
        </picker>
        <text class="clear-filter" wx:if="{{filterCategory >= 0}}" bindtap="clearFilter">清除</text>
      </view>

      <view class="rule-card" wx:for="{{builtinRules}}" wx:key="id"
            wx:if="{{filterCategory < 0 || item.category === categories[filterCategory]}}">
        <view class="rule-header">
          <text class="rule-type">{{item.visaType}}</text>
          <text class="rule-days">{{item.defaultStayDays >= 0 ? item.defaultStayDays + '天' : '无限制'}}</text>
        </view>
        <text class="rule-country">{{item.countryName}}</text>
        <text class="rule-desc">{{item.description}}</text>
      </view>
    </block>

    <!-- Custom Rules -->
    <block wx:if="{{tab === 'custom'}}">
      <view class="add-btn" bindtap="showAddForm">+ 新增自定义规则</view>

      <view class="empty" wx:if="{{customRules.length === 0}}">
        <text>暂无自定义规则</text>
      </view>

      <view class="rule-card custom" wx:for="{{customRules}}" wx:key="id">
        <view class="rule-header">
          <text class="rule-type">{{item.visaType}}</text>
          <text class="rule-days">{{item.defaultStayDays}}天</text>
        </view>
        <text class="rule-country">{{item.countryName}}</text>
        <text class="rule-desc">{{item.description}}</text>
        <view class="rule-actions">
          <text class="action-edit" bindtap="showEditForm" data-idx="{{index}}">编辑</text>
          <text class="action-delete" bindtap="onDeleteRule" data-idx="{{index}}">删除</text>
        </view>
      </view>
    </block>

    <!-- Add/Edit Form (inline) -->
    <view class="form-overlay" wx:if="{{showForm}}">
      <view class="form-panel">
        <view class="form-title">{{editingRule ? '编辑规则' : '新增规则'}}</view>

        <view class="form-field">
          <text class="form-label">适用国籍（空=所有国家）</text>
          <country-picker value="{{formCountry}}" bind:change="onFormCountry" />
        </view>

        <view class="form-field">
          <text class="form-label">签证类型名称</text>
          <input class="form-input" value="{{formVisaType}}"
                 placeholder="如：L签（旅游）" bindinput="onFormVisaType" />
        </view>

        <view class="form-field">
          <text class="form-label">分类</text>
          <picker mode="selector" range="{{categoryNames}}" value="{{formCategory}}"
                  bindchange="onFormCategory">
            <view class="picker-trigger">
              <text>{{categoryNames[formCategory]}}</text>
              <text class="arrow">›</text>
            </view>
          </picker>
        </view>

        <view class="form-field">
          <text class="form-label">停留天数</text>
          <input class="form-input" type="number" value="{{formStayDays}}"
                 placeholder="如：30" bindinput="onFormStayDays" />
        </view>

        <view class="form-field">
          <text class="form-label">说明</text>
          <input class="form-input" value="{{formDesc}}"
                 placeholder="规则说明" bindinput="onFormDesc" />
        </view>

        <view class="form-actions">
          <view class="btn-cancel" bindtap="hideForm">取消</view>
          <view class="btn-save" bindtap="saveForm">保存</view>
        </view>
      </view>
    </view>

  </view>
</scroll-view>
```

**Step 4: rules.scss**

```scss
page {
  height: 100vh;
  display: flex;
  flex-direction: column;
}

.scrollarea {
  flex: 1;
  overflow-y: hidden;
}

.container {
  padding: 24rpx;
}

.tabs {
  display: flex;
  background: #fff;
  border-radius: 12rpx;
  margin-bottom: 20rpx;
  overflow: hidden;
}

.tab {
  flex: 1;
  text-align: center;
  padding: 20rpx;
  font-size: 28rpx;
  color: #666;

  &.active {
    color: #1989fa;
    font-weight: bold;
    border-bottom: 4rpx solid #1989fa;
  }
}

.filter-row {
  display: flex;
  align-items: center;
  margin-bottom: 16rpx;
}

.filter-btn {
  font-size: 26rpx;
  color: #1989fa;
  padding: 8rpx 20rpx;
  background: #e8f4ff;
  border-radius: 20rpx;
}

.clear-filter {
  font-size: 24rpx;
  color: #999;
  margin-left: 16rpx;
}

.rule-card {
  background: #fff;
  border-radius: 12rpx;
  padding: 24rpx 28rpx;
  margin-bottom: 16rpx;
}

.rule-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 8rpx;
}

.rule-type {
  font-size: 30rpx;
  font-weight: bold;
}

.rule-days {
  font-size: 28rpx;
  color: #1989fa;
}

.rule-country {
  font-size: 26rpx;
  color: #888;
  display: block;
}

.rule-desc {
  font-size: 24rpx;
  color: #999;
  margin-top: 8rpx;
  display: block;
}

.rule-actions {
  display: flex;
  justify-content: flex-end;
  margin-top: 16rpx;
  padding-top: 12rpx;
  border-top: 1rpx solid #f0f0f0;
}

.action-edit {
  font-size: 26rpx;
  color: #1989fa;
  margin-right: 32rpx;
}

.action-delete {
  font-size: 26rpx;
  color: #ee0a24;
}

.add-btn {
  text-align: center;
  padding: 20rpx;
  color: #1989fa;
  font-size: 28rpx;
  background: #fff;
  border-radius: 12rpx;
  margin-bottom: 20rpx;
}

.empty {
  text-align: center;
  padding: 80rpx 0;
  color: #999;
}

// Form overlay
.form-overlay {
  background: rgba(0, 0, 0, 0.5);
  padding: 40rpx 24rpx;
  margin: -24rpx;
  margin-top: 20rpx;
  border-radius: 12rpx;
}

.form-panel {
  background: #fff;
  border-radius: 16rpx;
  padding: 32rpx;
}

.form-title {
  font-size: 32rpx;
  font-weight: bold;
  text-align: center;
  margin-bottom: 24rpx;
}

.form-field {
  margin-bottom: 20rpx;
}

.form-label {
  font-size: 26rpx;
  color: #888;
  display: block;
  margin-bottom: 8rpx;
}

.form-input {
  border-bottom: 1rpx solid #eee;
  padding: 12rpx 0;
  font-size: 30rpx;
}

.picker-trigger {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 12rpx 0;
  font-size: 30rpx;
}

.arrow {
  color: #ccc;
  font-size: 36rpx;
}

.form-actions {
  display: flex;
  margin-top: 32rpx;
}

.btn-cancel, .btn-save {
  flex: 1;
  text-align: center;
  padding: 20rpx;
  border-radius: 8rpx;
  font-size: 30rpx;
}

.btn-cancel {
  color: #666;
  background: #f5f5f5;
  margin-right: 20rpx;
}

.btn-save {
  color: #fff;
  background: #1989fa;
}
```

**Step 5: Commit**

```bash
git add miniprogram/pages/rules/
git commit -m "feat: add rules management page

View builtin policies with category filter.
Add/edit/delete custom rules with inline form.
Custom rules stored in wx.storage."
```

---

## Phase 6: Cleanup

### Task 16: Final Cleanup

**Step 1: Verify all pages compile and render in WeChat DevTools**

Open DevTools → Compile. Check:
- [ ] No TypeScript errors in console
- [ ] Index page renders: country picker → visa type → dates → calculate button
- [ ] Calculation result card shows correctly (both overstay and legal)
- [ ] Multi-entry mode: add/remove entries works
- [ ] History page shows records, clear works
- [ ] Rules page: builtin tab shows rules, custom tab CRUD works
- [ ] Navigation between pages works

**Step 2: Commit final state**

```bash
git add -A
git commit -m "chore: finalize overstay calculator v1

All 3 pages functional: calculator, history, rules.
16 visa types, 41 visa-free policies, 3 transit policies, 4 residence types.
Single and multi-entry calculation modes."
```

---

## Task Summary

| Phase | Tasks | Description |
|-------|-------|-------------|
| 1 | 1-6 | Type definitions + 5 data files (countries, visa, visa-free, transit, residence) |
| 2 | 7-9 | Storage wrapper, policy matcher, calculator engine |
| 3 | 10 | App config, remove boilerplate |
| 4 | 11-12 | Result card + country picker components |
| 5 | 13-15 | Index (calculator), history, rules pages |
| 6 | 16 | Verification + final commit |

**Parallelizable:** Tasks 2-6 (all data files). Tasks 11-12 (both components). Tasks 14-15 (history and rules pages, after index is done).
