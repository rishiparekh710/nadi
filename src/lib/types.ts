export type Lang = 'gu' | 'hi' | 'en';

/** When a sugar reading was taken: on an empty stomach, after a meal, or any other time. */
export type SugarWhen = 'fasting' | 'after_meal' | 'random';
export type MealSlot = 'breakfast' | 'lunch' | 'snack' | 'dinner';
/** How a reading looks: good, keep an eye on it, high, an emergency, or too low. */
export type Level = 'good' | 'watch' | 'high' | 'urgent' | 'low';
/** The spoken step-by-step guides. */
export type Guide = 'low_sugar' | 'high_sugar' | 'high_bp' | 'chest' | 'stroke' | 'dizzy';
export type Symptom = 'chest' | 'breath' | 'stroke' | 'dizzy';

export interface FoodItem { id: string; qty: number }

export type EntryData =
  | { kind: 'sugar'; value: number; when: SugarWhen }
  | { kind: 'bp'; sys: number; dia: number; pulse?: number }
  | { kind: 'meal'; slot: MealSlot; items: FoodItem[] }
  | { kind: 'med'; name?: string }
  | { kind: 'symptom'; symptom: Symptom };

export type Kind = EntryData['kind'];

/** One thing written in the diary. `at` is milliseconds since 1970. */
export interface Entry {
  id: string;
  at: number;
  heard: string;
  level: Level;
  guide?: Guide;
  data: EntryData;
}

export interface Home {
  id: string;           // the owner's secret key: whoever has it can write
  code: string;         // the family's read-only code: /f/<code>
  name: string;         // the person keeping the diary ("Ramesh")
  lang: Lang;
  phone?: string;       // their own number, so the family can call back
  familyName?: string;  // who gets the alerts ("Rohan")
  familyPhone?: string; // their WhatsApp number, digits with country code ("919812345678")
  tracks?: ('sugar' | 'bp')[]; // what they keep an eye on (kept on the phone)
}
