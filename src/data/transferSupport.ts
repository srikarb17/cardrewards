import type { RedemptionOption, TransferPartner } from './redemptions';
import type { SourceReference } from './provenance';

export const TRANSFER_CHECKED_AT = '2026-11-28';
export const TRANSFER_ESTIMATE_NOTE = 'Rupee values are estimates, not official mile or hotel-point values. Actual value depends on the award, availability, fees and taxes. Reported ratios have no calculated conversion.';

export function transferSource(id: string, issuer: string, title: string, url: string, sourceType: SourceReference['sourceType'] = 'partner_programme'): SourceReference {
  return { id, issuer, title, url, sourceType, checkedAt: TRANSFER_CHECKED_AT };
}

export function verifiedPartner(program: string, type: TransferPartner['type'], currency: string, ratio: number, sourceIds: string[], rules: Partial<TransferPartner> = {}): TransferPartner {
  return { ...rules, program, type, currency, unitsPerPoint: 1 / ratio, ratioLabel: `${ratio}:1 (card points:partner units)`, ratioVerified: true, sourceIds, checkedAt: TRANSFER_CHECKED_AT };
}

export function reportedPartner(program: string, type: TransferPartner['type'], currency: string, ratioLabel: string, rules: Partial<TransferPartner> = {}): TransferPartner {
  // Never carry numeric ratios or official-source provenance into a reported row.
  const { unitsPerPoint: _units, sourceIds: _sources, checkedAt: _date, ...safeRules } = rules;
  return { ...safeRules, program, type, currency, ratioLabel: `Reported ${ratioLabel}, not confirmed by an official source`, ratioVerified: false };
}

export function transferOption(base: RedemptionOption, partners: TransferPartner[], details: Partial<RedemptionOption> = {}): RedemptionOption | undefined {
  if (!partners.length) return undefined;
  const hasVerified = partners.some(p => p.ratioVerified);
  return {
    ...base,
    method: 'Transfer to airline and hotel partners',
    description: 'Partner-specific ratios are listed below. Only officially verified ratios receive a calculated conversion.',
    icon: 'transfer', officialVpp: null,
    valueType: hasVerified ? 'estimated' : 'needs_verification', confidence: hasVerified ? 'medium' : 'low',
    pointCurrency: 'Reward Points', transferRatio: 'See each partner for its verified or reported ratio',
    transferRatioNumeric: undefined, transferPartners: partners,
    isBest: undefined, warning: TRANSFER_ESTIMATE_NOTE, warningNote: TRANSFER_ESTIMATE_NOTE,
    tip: 'Confirm award availability and the live transfer terms before transferring.',
    steps: ['Open the card rewards programme', 'Select the partner and enter your loyalty account details', 'Confirm the ratio, conditions and award availability before transferring'],
    ...details,
  };
}

/** Preserve every non-transfer option, replacing only the transfer schedule. */
export function replaceTransferOptions(options: RedemptionOption[], replacement: RedemptionOption | undefined): RedemptionOption[] {
  if (!replacement) return options;
  const otherOptions = options.filter(o => o.icon !== 'transfer');
  return [...otherOptions, replacement];
}

export function transferBase(options: RedemptionOption[], valuePerPoint = 0.25): RedemptionOption {
  const existing = options.find(o => o.icon === 'transfer');
  return existing ?? {
    method: 'Transfer to airline and hotel partners', description: '',
    valuePerPoint, officialVpp: null, estimatedVpp: valuePerPoint,
    valueType: 'estimated', confidence: 'low', sourceUrl: '', sourceLabel: '', conditions: [], icon: 'transfer',
  };
}