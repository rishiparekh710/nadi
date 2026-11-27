// How a reading looks, for a person who already has diabetes or high BP. The lines follow the usual published
// targets (sugar: ADA Standards of Care, 80-130 before meals, under 180 two hours after, under 70 is low;
// BP: ACC/AHA and the Indian hypertension guidelines, 180/120 and above is a crisis). The app is a diary, not a
// doctor: it says what a reading means, what to do now, and tells the family. It never changes medicine.

import type { EntryData, Guide, Level } from './types';

export interface Verdict { level: Level; guide?: Guide }

export const SUGAR_LOW = 70;
export const SUGAR_ALERT = 250;
export const BP_CRISIS = { sys: 180, dia: 120 };

export function judge(d: EntryData): Verdict {
  switch (d.kind) {
    case 'sugar': {
      const v = d.value;
      if (v < SUGAR_LOW) return { level: 'low', guide: 'low_sugar' };
      if (v >= SUGAR_ALERT) return { level: 'urgent', guide: 'high_sugar' };
      if (d.when === 'fasting') return { level: v <= 130 ? 'good' : v < 180 ? 'watch' : 'high' };
      return { level: v <= 180 ? 'good' : 'high' };
    }
    case 'bp': {
      const { sys, dia } = d;
      if (sys >= BP_CRISIS.sys || dia >= BP_CRISIS.dia) return { level: 'urgent', guide: 'high_bp' };
      if (sys >= 140 || dia >= 90) return { level: 'high' };
      if (sys >= 130 || dia >= 80 || sys < 90 || dia < 60) return { level: 'watch' };
      return { level: 'good' };
    }
    case 'symptom':
      if (d.symptom === 'dizzy') return { level: 'high', guide: 'dizzy' };
      return { level: 'urgent', guide: d.symptom === 'stroke' ? 'stroke' : 'chest' };
    default:
      return { level: 'good' };
  }
}

const GUIDE_RANK: Guide[] = ['stroke', 'chest', 'low_sugar', 'high_bp', 'high_sugar', 'dizzy'];

/** Of several guides in one sentence, the one to show first. */
export function worstGuide(guides: (Guide | undefined)[]): Guide | undefined {
  return GUIDE_RANK.find((g) => guides.includes(g));
}

/** Whether the family should get an alert straight away. */
export const alertsFamily = (v: Verdict) => v.level === 'urgent' || v.level === 'low' || !!v.guide;
