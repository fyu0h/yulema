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

    onDetail(e: any) {
      const id = e.currentTarget.dataset.id;
      wx.navigateTo({ url: `/pages/detail/detail?id=${id}` });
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
