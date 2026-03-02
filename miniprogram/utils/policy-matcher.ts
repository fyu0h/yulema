import { VisaPolicy } from '../types/visa';
import { visaPolicies } from '../data/visa-policies';
import { visaFreePolicies } from '../data/visa-free-policies';
import { transitPolicies } from '../data/transit-policies';
import { residencePolicies } from '../data/residence-policies';
import { getCustomRules } from './storage';

const allBuiltinPolicies: VisaPolicy[] = [
  ...visaPolicies,
  ...visaFreePolicies,
  ...transitPolicies,
  ...residencePolicies,
];

export function getVisaTypesForCountry(countryCode: string): VisaPolicy[] {
  const custom = getCustomRules().filter(
    r => r.country === countryCode || r.country === '*'
  );
  const builtin = allBuiltinPolicies.filter(
    r => r.country === countryCode || r.country === '*'
  );

  const customKeys = new Set(custom.map(r => `${r.country}|${r.visaType}`));
  const merged = [
    ...custom,
    ...builtin.filter(r => !customKeys.has(`${r.country}|${r.visaType}`)),
  ];
  return merged;
}

export function findPolicy(
  countryCode: string,
  visaType: string
): VisaPolicy | undefined {
  const customRules = getCustomRules();
  const customExact = customRules.find(
    r => r.country === countryCode && r.visaType === visaType
  );
  if (customExact) return customExact;

  const customWild = customRules.find(
    r => r.country === '*' && r.visaType === visaType
  );
  if (customWild) return customWild;

  const builtinExact = allBuiltinPolicies.find(
    r => r.country === countryCode && r.visaType === visaType
  );
  if (builtinExact) return builtinExact;

  return allBuiltinPolicies.find(
    r => r.country === '*' && r.visaType === visaType
  );
}

export function getAllBuiltinPolicies(): VisaPolicy[] {
  return allBuiltinPolicies;
}
