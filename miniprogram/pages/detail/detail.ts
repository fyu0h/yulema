import { CalcRecord } from '../../types/visa';
import { getCalcHistory } from '../../utils/storage';

function formatTime(ts: number): string {
  const d = new Date(ts);
  const pad = (n: number) => n < 10 ? '0' + n : '' + n;
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

Component({
  data: {
    record: null as CalcRecord | null,
    calcTime: '',
  },

  methods: {
    onLoad(options: any) {
      const id = (options && options.id) || '';
      if (id) {
        const records = getCalcHistory();
        const record = records.find(r => r.id === id) || null;
        this.setData({
          record,
          calcTime: record ? formatTime(record.timestamp) : '',
        });
      }
    },
  },
})
