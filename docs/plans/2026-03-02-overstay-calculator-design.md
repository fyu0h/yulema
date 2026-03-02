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
