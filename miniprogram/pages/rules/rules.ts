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
    categories: ['visa', 'visa_free', 'transit', 'residence'] as string[],
    categoryNames: ['普通签证', '免签', '过境免签', '居留许可'],
    filterCategory: -1,

    // 新增/编辑表单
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
      this.setData({ tab: e.currentTarget.dataset['tab'] });
    },

    onFilterCategory(e: WechatMiniprogram.PickerChange) {
      this.setData({ filterCategory: Number(e.detail.value) });
    },

    clearFilter() {
      this.setData({ filterCategory: -1 });
    },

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
      const rule = this.data.customRules[e.currentTarget.dataset['idx']];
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
        category: categories[formCategory] as VisaPolicy['category'],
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
      const idx = e.currentTarget.dataset['idx'];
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
