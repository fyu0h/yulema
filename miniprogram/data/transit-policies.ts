import { VisaPolicy } from '../types/visa';

export const transitPolicies: VisaPolicy[] = [
  {
    id: 'transit-144h',
    country: '*',
    countryName: '适用国家（54国）',
    visaType: '144小时过境免签',
    category: 'transit',
    defaultStayDays: 6,
    description: '144小时过境免签，适用于北京、上海、广州、成都、厦门等口岸，须持有效出境机票',
    isCustom: false,
  },
  {
    id: 'transit-72h',
    country: '*',
    countryName: '适用国家（54国）',
    visaType: '72小时过境免签',
    category: 'transit',
    defaultStayDays: 3,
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
