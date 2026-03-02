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
