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
