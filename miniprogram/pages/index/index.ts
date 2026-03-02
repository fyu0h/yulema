import { VisaPolicy, EntryExit } from '../../types/visa';
import { getVisaTypesForCountry } from '../../utils/policy-matcher';
import { calcSingle, calcMulti, today, formatDate } from '../../utils/calculator';
import { addCalcRecord, generateId } from '../../utils/storage';

Component({
  data: {
    // 主模式切换
    calcMode: 'simple' as 'simple' | 'rolling' | 'visa',

    // === 通用计算 ===
    simpleAllowedDays: '',
    simpleEntryDate: '',
    simpleExitDate: today(),

    // === 180天累计 ===
    rollingEntries: [{ entryDate: '', exitDate: today() }] as EntryExit[],

    // === 签证查询 ===
    countryCode: '',
    countryName: '',
    visaTypes: [] as VisaPolicy[],
    visaTypeNames: [] as string[],
    visaTypeIndex: -1,
    selectedPolicy: null as VisaPolicy | null,
    allowedDays: '',
    entryDate: '',
    exitDate: today(),
    mode: 'single' as 'single' | 'multi',
    entries: [{ entryDate: '', exitDate: today() }] as EntryExit[],

    // 计算结果
    showResult: false,
    resultActualDays: 0,
    resultAllowedDays: 0,
    resultIsOverstay: false,
    resultOverstayDays: 0,
    resultDeadline: '',
    resultPolicyDesc: '',

    // 日期范围
    minDate: '2000-01-01',
    maxDate: formatDate(new Date()),
  },

  methods: {
    // ---- 主模式切换 ----
    onCalcMode(e: WechatMiniprogram.CustomEvent) {
      var mode = e.currentTarget.dataset['mode'];
      this.setData({ calcMode: mode, showResult: false });
    },

    // ---- 通用计算 ----
    onSimpleAllowedDays(e: WechatMiniprogram.Input) {
      this.setData({ simpleAllowedDays: e.detail.value, showResult: false });
    },
    onSimpleEntryDate(e: WechatMiniprogram.PickerChange) {
      this.setData({ simpleEntryDate: e.detail.value as string, showResult: false });
    },
    onSimpleExitDate(e: WechatMiniprogram.PickerChange) {
      this.setData({ simpleExitDate: e.detail.value as string, showResult: false });
    },
    onCalcSimple() {
      var data = this.data;
      var days = parseInt(data.simpleAllowedDays, 10);
      if (isNaN(days) || days <= 0) {
        wx.showToast({ title: '请输入允许停留天数', icon: 'none' });
        return;
      }
      if (!data.simpleEntryDate) {
        wx.showToast({ title: '请选择入境日期', icon: 'none' });
        return;
      }
      var result = calcSingle(data.simpleEntryDate, data.simpleExitDate, days);
      var desc = '通用计算：允许停留' + days + '天';
      this.setData({
        showResult: true,
        resultActualDays: result.actualDays,
        resultAllowedDays: result.allowedDays,
        resultIsOverstay: result.isOverstay,
        resultOverstayDays: result.overstayDays,
        resultDeadline: result.deadline,
        resultPolicyDesc: desc,
      });
      addCalcRecord({
        id: generateId(),
        timestamp: Date.now(),
        country: '',
        countryName: '通用计算',
        visaType: '自定义（' + days + '天）',
        entries: [{ entryDate: data.simpleEntryDate, exitDate: data.simpleExitDate }],
        allowedDays: days,
        actualDays: result.actualDays,
        isOverstay: result.isOverstay,
        overstayDays: result.overstayDays,
        deadline: result.deadline,
        policyDesc: desc,
      });
    },

    // ---- 180天累计 ----
    onRollingEntryDate(e: WechatMiniprogram.PickerChange) {
      var idx = Number(e.currentTarget.dataset['idx']);
      var key = 'rollingEntries[' + idx + '].entryDate';
      this.setData({ [key]: e.detail.value, showResult: false });
    },
    onRollingExitDate(e: WechatMiniprogram.PickerChange) {
      var idx = Number(e.currentTarget.dataset['idx']);
      var key = 'rollingEntries[' + idx + '].exitDate';
      this.setData({ [key]: e.detail.value, showResult: false });
    },
    addRollingEntry() {
      var entries = this.data.rollingEntries.concat({ entryDate: '', exitDate: today() });
      this.setData({ rollingEntries: entries });
    },
    removeRollingEntry(e: WechatMiniprogram.CustomEvent) {
      var idx = Number(e.currentTarget.dataset['idx']);
      var entries = this.data.rollingEntries.filter(function(_: EntryExit, i: number) { return i !== idx; });
      if (entries.length === 0) entries.push({ entryDate: '', exitDate: today() });
      this.setData({ rollingEntries: entries });
    },
    onCalcRolling() {
      var validEntries = this.data.rollingEntries.filter(
        function(en: EntryExit) { return en.entryDate && en.exitDate; }
      );
      if (validEntries.length === 0) {
        wx.showToast({ title: '请至少填写一条入出境记录', icon: 'none' });
        return;
      }
      var result = calcMulti(validEntries, 180, 90);
      var desc = '每180日内累计停留不得超过90日';
      this.setData({
        showResult: true,
        resultActualDays: result.actualDays,
        resultAllowedDays: result.allowedDays,
        resultIsOverstay: result.isOverstay,
        resultOverstayDays: result.overstayDays,
        resultDeadline: result.deadline,
        resultPolicyDesc: desc,
      });
      addCalcRecord({
        id: generateId(),
        timestamp: Date.now(),
        country: '',
        countryName: '180天累计',
        visaType: '互免签证（180/90规则）',
        entries: validEntries,
        allowedDays: 90,
        actualDays: result.actualDays,
        isOverstay: result.isOverstay,
        overstayDays: result.overstayDays,
        deadline: result.deadline,
        policyDesc: desc,
      });
    },

    // ---- 签证查询 (原有逻辑) ----
    onCountryChange(e: WechatMiniprogram.CustomEvent) {
      var detail = e.detail;
      var types = getVisaTypesForCountry(detail.code);
      this.setData({
        countryCode: detail.code,
        countryName: detail.nameZh,
        visaTypes: types,
        visaTypeNames: types.map(function(t: VisaPolicy) { return t.visaType; }),
        visaTypeIndex: -1,
        selectedPolicy: null,
        allowedDays: '',
        showResult: false,
      });
    },

    onVisaTypePick(e: WechatMiniprogram.PickerChange) {
      var idx = Number(e.detail.value);
      var policy = this.data.visaTypes[idx];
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
      var newMode = this.data.mode === 'single' ? 'multi' : 'single';
      this.setData({
        mode: newMode,
        entries: [{ entryDate: '', exitDate: today() }],
        showResult: false,
      });
    },

    onMultiEntryDate(e: WechatMiniprogram.PickerChange) {
      var idx = Number(e.currentTarget.dataset['idx']);
      var key = 'entries[' + idx + '].entryDate';
      this.setData({ [key]: e.detail.value, showResult: false });
    },

    onMultiExitDate(e: WechatMiniprogram.PickerChange) {
      var idx = Number(e.currentTarget.dataset['idx']);
      var key = 'entries[' + idx + '].exitDate';
      this.setData({ [key]: e.detail.value, showResult: false });
    },

    addEntry() {
      var entries = this.data.entries.concat({ entryDate: '', exitDate: today() });
      this.setData({ entries: entries });
    },

    removeEntry(e: WechatMiniprogram.CustomEvent) {
      var idx = Number(e.currentTarget.dataset['idx']);
      var entries = this.data.entries.filter(function(_: EntryExit, i: number) { return i !== idx; });
      if (entries.length === 0) entries.push({ entryDate: '', exitDate: today() });
      this.setData({ entries: entries });
    },

    onCalc() {
      var data = this.data;
      if (!data.selectedPolicy) {
        wx.showToast({ title: '请选择签证类型', icon: 'none' });
        return;
      }

      var days = data.allowedDays === '不限' ? -1 : parseInt(data.allowedDays, 10);
      if (isNaN(days) && data.allowedDays !== '不限') {
        wx.showToast({ title: '请输入允许停留天数', icon: 'none' });
        return;
      }

      if (data.mode === 'single') {
        if (!data.entryDate) {
          wx.showToast({ title: '请选择入境日期', icon: 'none' });
          return;
        }
        var result = calcSingle(data.entryDate, data.exitDate, days);
        this.setData({
          showResult: true,
          resultActualDays: result.actualDays,
          resultAllowedDays: result.allowedDays,
          resultIsOverstay: result.isOverstay,
          resultOverstayDays: result.overstayDays,
          resultDeadline: result.deadline,
          resultPolicyDesc: data.selectedPolicy.description,
        });

        addCalcRecord({
          id: generateId(),
          timestamp: Date.now(),
          country: data.countryCode,
          countryName: data.countryName,
          visaType: data.selectedPolicy.visaType,
          entries: [{ entryDate: data.entryDate, exitDate: data.exitDate }],
          allowedDays: days,
          actualDays: result.actualDays,
          isOverstay: result.isOverstay,
          overstayDays: result.overstayDays,
          deadline: result.deadline,
          policyDesc: data.selectedPolicy.description,
        });
      } else {
        var validEntries = data.entries.filter(
          function(en: EntryExit) { return en.entryDate && en.exitDate; }
        );
        if (validEntries.length === 0) {
          wx.showToast({ title: '请至少填写一条入出境记录', icon: 'none' });
          return;
        }

        var rule = data.selectedPolicy.rule;
        if (!rule) {
          wx.showToast({ title: '该签证类型不支持多次入出境计算', icon: 'none' });
          return;
        }

        var resultMulti = calcMulti(validEntries, rule.periodDays, rule.maxStayDays);
        this.setData({
          showResult: true,
          resultActualDays: resultMulti.actualDays,
          resultAllowedDays: resultMulti.allowedDays,
          resultIsOverstay: resultMulti.isOverstay,
          resultOverstayDays: resultMulti.overstayDays,
          resultDeadline: resultMulti.deadline,
          resultPolicyDesc: data.selectedPolicy.description,
        });

        addCalcRecord({
          id: generateId(),
          timestamp: Date.now(),
          country: data.countryCode,
          countryName: data.countryName,
          visaType: data.selectedPolicy.visaType,
          entries: validEntries,
          allowedDays: rule.maxStayDays,
          actualDays: resultMulti.actualDays,
          isOverstay: resultMulti.isOverstay,
          overstayDays: resultMulti.overstayDays,
          deadline: resultMulti.deadline,
          policyDesc: data.selectedPolicy.description,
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
