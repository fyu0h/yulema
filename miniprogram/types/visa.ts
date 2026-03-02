export interface Country {
  code: string;      // ISO 3166-1 alpha-2
  code3: string;     // ISO 3166-1 alpha-3
  nameZh: string;
  nameEn: string;
}

export interface VisaPolicy {
  id: string;
  country: string;               // ISO code, '*' = all countries
  countryName: string;
  visaType: string;
  category: 'visa' | 'visa_free' | 'transit' | 'residence';
  defaultStayDays: number;       // -1 = unlimited (e.g. D visa)
  description: string;
  rule?: {
    periodDays: number;          // rolling window (e.g. 180)
    maxStayDays: number;         // max stay within window (e.g. 90)
  };
  isCustom: boolean;
}

export interface EntryExit {
  entryDate: string;  // YYYY-MM-DD
  exitDate: string;   // YYYY-MM-DD
}

export interface CalcRecord {
  id: string;
  timestamp: number;
  country: string;
  countryName: string;
  visaType: string;
  entries: EntryExit[];
  allowedDays: number;
  actualDays: number;
  isOverstay: boolean;
  overstayDays: number;
  deadline: string;     // YYYY-MM-DD, last legal day
  policyDesc: string;
}

export interface CalcResult {
  actualDays: number;
  allowedDays: number;
  isOverstay: boolean;
  overstayDays: number;
  deadline: string;
}
