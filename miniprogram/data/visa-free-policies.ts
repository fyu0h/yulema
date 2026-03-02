import { VisaPolicy } from '../types/visa';

function batch(
  ids: string[],
  countryList: Array<[string, string]>,
  visaType: string,
  days: number,
  desc: string
): VisaPolicy[] {
  return countryList.map(([code, name], i) => ({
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
