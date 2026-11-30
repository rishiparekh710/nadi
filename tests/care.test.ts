import { describe, expect, test } from 'vitest';
import { careFor, parsePlaces, placesUrl } from '../src/lib/care';
import { judge } from '../src/lib/judge';
import { hear } from '../src/lib/parse';
import type { Entry, EntryData, Lang } from '../src/lib/types';

const NOW = new Date(2026, 10, 30, 12).getTime();
let n = 0;
const e = (hoursAgo: number, data: EntryData): Entry => ({ id: `c_${String(n++).padStart(16, '0')}`, at: NOW - hoursAgo * 3600e3, heard: '', ...judge(data), data });
const sugar = (v: number, h = 1) => e(h, { kind: 'sugar', value: v, when: 'random' });

describe('what care the readings call for', () => {
  test.each<[string, Entry[], string]>([
    ['good', [sugar(120)], 'routine'],
    ['nothing yet', [], 'routine'],
    ['BP a little high', [e(1, { kind: 'bp', sys: 134, dia: 84 })], 'discuss'],
    ['high sugar', [sugar(210)], 'soon'],
    ['low sugar', [sugar(62)], 'emergency'],
    ['very high sugar', [sugar(320)], 'emergency'],
    ['BP crisis', [e(1, { kind: 'bp', sys: 190, dia: 120 })], 'emergency'],
    ['chest pain', [e(1, { kind: 'symptom', symptom: 'chest' })], 'emergency'],
    ['yesterday\'s emergency still needs a doctor', [sugar(320, 30)], 'soon'],
    ['low, treated and checked again', [sugar(62, 2), sugar(110, 1)], 'routine'],
  ])('%s', (_, list, level) => {
    expect(careFor(list, NOW)).toBe(level);
  });
});

describe('nearby places', () => {
  const at = (name: string | undefined, kind: string, lat: number, lon: number) => ({ properties: { name, osm_value: kind }, geometry: { coordinates: [lon, lat] } });
  const json = { features: [
    at('Sai Clinic', 'clinic', 22.57, 72.93), at('City Hospital', 'hospital', 22.60, 72.95), at('Smile Dental Clinic', 'clinic', 22.561, 72.921),
    at('Aaradhana Maternity Home', 'hospital', 22.562, 72.921), at(undefined, 'clinic', 22.562, 72.922),
  ] };
  test('named and relevant only, nearest first', () => {
    const p = parsePlaces(json, 22.56, 72.92, false);
    expect(p.map((x) => x.name)).toEqual(['Sai Clinic', 'City Hospital']);
    expect(p[0].km).toBeLessThan(p[1].km);
  });
  test('hospitals first in an emergency, only hospitals asked for, location rounded', () => {
    expect(parsePlaces(json, 22.56, 72.92, true)[0].name).toBe('City Hospital');
    const url = placesUrl(22.564512, 72.928934, 5, true);
    expect(url).toContain('lat=22.565&lon=72.929');
    expect(url).toContain('amenity:hospital');
    expect(url).not.toContain('amenity:clinic');
  });
});

describe('asking for a doctor by voice', () => {
  test.each<[string, Lang]>([['નજીકનો ડૉક્ટર બતાવો', 'gu'], ['મારે દવાખાને જવું છે', 'gu'], ['पास का डॉक्टर बताओ', 'hi'], ['अस्पताल कहाँ है', 'hi'], ['find a doctor near me', 'en'], ['nearest hospital', 'en']])('%s', (t, l) => {
    expect(hear(t, l).intent).toBe('doctor');
  });
});
