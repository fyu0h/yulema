import { countries } from '../../data/countries';

Component({
  properties: {
    value: { type: String, value: '' },
  },
  data: {
    countries: countries,
    countryNames: countries.map(c => `${c.code3}  ${c.nameZh}`),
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
          displayName: `${countries[idx].code3}  ${countries[idx].nameZh}`,
          selectedIndex: idx,
        });
      }
    },
  },
  methods: {
    onPickerChange(e: WechatMiniprogram.PickerChange) {
      const idx = Number(e.detail.value);
      const country = countries[idx];
      this.setData({ selectedIndex: idx, displayName: `${country.code3}  ${country.nameZh}` });
      this.triggerEvent('change', {
        code: country.code,
        nameZh: country.nameZh,
        nameEn: country.nameEn,
      });
    },
  },
})
