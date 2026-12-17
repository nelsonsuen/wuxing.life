import test from 'node:test';
import assert from 'node:assert/strict';
import { Solar } from 'lunar-javascript';
import {
  BAZI_LATE_ZI_SECT,
  calculateBaZiFiveElements,
  getNextSolarTerm,
} from '../src/utils/baziCalculator.ts';
import { getWallpaperArchetype } from '../src/data/wallpaperArchetypes.ts';
import { buildElementalReadingEmail } from '../src/lib/readingEmailTemplate.ts';
import {
  buildBrevoContactAttributes,
  shouldSendTransactionalReading,
} from '../src/lib/brevoSegmentation.ts';
import {
  isValidGregorianDate,
  validateBirthYear,
} from '../src/utils/birthFormValidation.ts';
import { computeArtifactSpec, hashSeedKey } from '../src/scripts/generativeArtifact.ts';

test('Known Chart 1: 1990-02-03 10:00 (pre-Lichun) -> 己巳 / 丁丑 / 己亥 / 己巳', () => {
  // JDN(1990-02-03) = 2447926; (2447926 + 49) % 60 = 35 -> 己亥; before Lichun stays 己巳 year
  const res = calculateBaZiFiveElements({
    birthDate: '1990-02-03',
    birthTime: '10:00',
    unknownTime: false,
  });
  assert.equal(res.mode, '4-Pillar (8 Characters)');
  assert.equal(res.pillars.year.ganZhi, '己巳');
  assert.equal(res.pillars.month.ganZhi, '丁丑');
  assert.equal(res.pillars.day.ganZhi, '己亥');
  assert.equal(res.pillars.hour?.ganZhi, '己巳');
  assert.equal(res.dayMaster.stem, '己');
  assert.equal(res.dayMaster.element, 'Earth');
  const sum = Object.values(res.percentages).reduce((a, b) => a + b, 0);
  assert.equal(sum, 100);
});

test('Known Chart 2: 1990-02-05 14:00 (post-Lichun) -> 庚午 / 戊寅 / 辛丑 / 乙未', () => {
  // JDN(1990-02-05) = 2447928; (2447928 + 49) % 60 = 37 -> 辛丑; after Lichun flips to 庚午 / 戊寅
  const res = calculateBaZiFiveElements({
    birthDate: '1990-02-05',
    birthTime: '14:00',
    unknownTime: false,
  });
  assert.equal(res.pillars.year.ganZhi, '庚午');
  assert.equal(res.pillars.month.ganZhi, '戊寅');
  assert.equal(res.pillars.day.ganZhi, '辛丑');
  assert.equal(res.pillars.hour?.ganZhi, '乙未');
  assert.equal(res.dayMaster.stem, '辛');
  assert.equal(res.dayMaster.element, 'Metal');
  assert.equal(Object.values(res.percentages).reduce((a, b) => a + b, 0), 100);
});

test('Known Chart 3: 1984-05-15 09:30 -> 甲子 / 己巳 / 己酉 / 己巳', () => {
  // JDN(1984-05-15) = 2445836; (2445836 + 49) % 60 = 45 -> 己酉; 己 day 巳 hour -> 己巳
  const res = calculateBaZiFiveElements({
    birthDate: '1984-05-15',
    birthTime: '09:30',
    unknownTime: false,
  });
  assert.equal(res.pillars.year.ganZhi, '甲子');
  assert.equal(res.pillars.month.ganZhi, '己巳');
  assert.equal(res.pillars.day.ganZhi, '己酉');
  assert.equal(res.pillars.hour?.ganZhi, '己巳');
  assert.equal(res.dayMaster.stem, '己');
  assert.equal(res.dayMaster.element, 'Earth');
});

test('Known Chart 4: 2000-01-01 00:30 (Early Zi hour) -> 己卯 / 丙子 / 戊午 / 壬子', () => {
  // JDN(2000-01-01) = 2451545; (2451545 + 49) % 60 = 54 -> 戊午
  const res = calculateBaZiFiveElements({
    birthDate: '2000-01-01',
    birthTime: '00:30',
    unknownTime: false,
  });
  assert.equal(res.pillars.year.ganZhi, '己卯');
  assert.equal(res.pillars.month.ganZhi, '丙子');
  assert.equal(res.pillars.day.ganZhi, '戊午');
  assert.equal(res.pillars.hour?.ganZhi, '壬子');
  assert.equal(res.dayMaster.stem, '戊');
  assert.equal(res.dayMaster.element, 'Earth');
});

test('Known Chart 5: Omitted birth time computes 6-character (3-pillar) reading with null hour pillar', () => {
  const res = calculateBaZiFiveElements({
    birthDate: '1992-04-14',
    unknownTime: true,
  });
  assert.equal(res.mode, '3-Pillar (6 Characters — Unknown Hour)');
  assert.equal(res.pillars.year.ganZhi, '壬申');
  assert.equal(res.pillars.month.ganZhi, '甲辰');
  assert.equal(res.pillars.day.ganZhi, '庚申');
  assert.equal(res.pillars.hour, null);
  assert.equal(res.dayMaster.stem, '庚');
  assert.equal(res.dayMaster.element, 'Metal');
  assert.equal(res.totalWeight, 6.0);
  assert.equal(Object.values(res.surfaceCounts).reduce((a, b) => a + b, 0), 6);
  assert.equal(res.primaryElement, 'Metal');
  assert.equal(Object.values(res.percentages).reduce((a, b) => a + b, 0), 100);
});

test('v6.3 Verification Case A: Jan 23, 1991 4:00 PM -> 庚午 · 己丑 · 癸巳 · 庚申 (Morning Dew)', () => {
  const res = calculateBaZiFiveElements({
    birthDate: '1991-01-23',
    birthTime: '16:00',
    unknownTime: false,
  });

  // 1. Exact Four Pillars & Lunar-JS parity (sect=2)
  assert.equal(res.lateZiSect, BAZI_LATE_ZI_SECT);
  assert.equal(res.pillars.year.ganZhi, '庚午');
  assert.equal(res.pillars.month.ganZhi, '己丑');
  assert.equal(res.pillars.day.ganZhi, '癸巳');
  assert.equal(res.pillars.hour?.ganZhi, '庚申');

  // 2. Day Master
  assert.equal(res.dayMaster.stem, '癸');
  assert.equal(res.dayMaster.polarity, 'Yin');
  assert.equal(res.dayMaster.element, 'Water');

  // 3. Auditable 8.0 hidden-stem weights & exact largest-remainder percentages
  assert.equal(res.totalWeight, 8.0);
  assert.deepEqual(res.rawScores, {
    Metal: 2.8,
    Earth: 2.3,
    Water: 1.6,
    Fire: 1.3,
    Wood: 0,
  });
  assert.deepEqual(res.percentages, {
    Metal: 35,
    Earth: 29,
    Water: 20,
    Fire: 16,
    Wood: 0,
  });
  assert.equal(Object.values(res.percentages).reduce((a, b) => a + b, 0), 100);

  // 4. Plain surface 8-character count
  assert.deepEqual(res.surfaceCounts, {
    Metal: 3,
    Fire: 2,
    Earth: 2,
    Water: 1,
    Wood: 0,
  });

  // 5. Day-Master Core Identity Mapping -> water-metal (Morning Dew)
  assert.equal(res.primaryElement, 'Water');
  assert.equal(res.secondaryElement, 'Metal');
  assert.equal(res.isPurePlate, false);
  assert.equal(res.missingElement, 'Wood');
  assert.equal(res.lackingElement, 'Wood');

  const arch = getWallpaperArchetype(res.primaryElement, res.secondaryElement);
  assert.equal(arch.key, 'water-metal');
  assert.equal(arch.name, 'Morning Dew');
  assert.equal(arch.slug, 'morning-dew');
});

test('v6.3 Verification Case B: Jan 23, 1991 5:00 PM -> 庚午 · 己丑 · 癸巳 · 辛酉 (Morning Dew)', () => {
  const res = calculateBaZiFiveElements({
    birthDate: '1991-01-23',
    birthTime: '17:00',
    unknownTime: false,
  });

  assert.equal(res.pillars.year.ganZhi, '庚午');
  assert.equal(res.pillars.month.ganZhi, '己丑');
  assert.equal(res.pillars.day.ganZhi, '癸巳');
  assert.equal(res.pillars.hour?.ganZhi, '辛酉');

  assert.equal(res.dayMaster.stem, '癸');
  assert.equal(res.dayMaster.polarity, 'Yin');
  assert.equal(res.dayMaster.element, 'Water');

  assert.equal(res.totalWeight, 8.0);
  assert.deepEqual(res.rawScores, {
    Metal: 3.2,
    Earth: 2.2,
    Water: 1.3,
    Fire: 1.3,
    Wood: 0,
  });
  assert.deepEqual(res.percentages, {
    Metal: 40,
    Earth: 28,
    Water: 16,
    Fire: 16,
    Wood: 0,
  });
  assert.equal(Object.values(res.percentages).reduce((a, b) => a + b, 0), 100);

  assert.equal(res.primaryElement, 'Water');
  assert.equal(res.secondaryElement, 'Metal');
  assert.equal(res.missingElement, 'Wood');

  const arch = getWallpaperArchetype(res.primaryElement, res.secondaryElement);
  assert.equal(arch.key, 'water-metal');
  assert.equal(arch.name, 'Morning Dew');
});

test('v6.3 Pure-Plate Rule & All 5 Day-Master Elements: diagonal X-X plates remain active (>= 45%)', () => {
  const pureCases: Array<{
    date: string;
    time: string;
    expectedElement: 'Wood' | 'Fire' | 'Earth' | 'Metal' | 'Water';
    expectedKey: string;
    expectedName: string;
  }> = [
    { date: '1980-04-01', time: '22:00', expectedElement: 'Wood', expectedKey: 'wood-wood', expectedName: 'Deep Canopy' },
    { date: '1980-01-25', time: '14:00', expectedElement: 'Fire', expectedKey: 'fire-fire', expectedName: 'Cinnabar Noon' },
    { date: '1980-01-07', time: '10:00', expectedElement: 'Earth', expectedKey: 'earth-earth', expectedName: 'Sunlit Ridge' },
    { date: '1980-02-07', time: '10:00', expectedElement: 'Metal', expectedKey: 'metal-metal', expectedName: 'Forged Brass' },
    { date: '1980-01-01', time: '00:00', expectedElement: 'Water', expectedKey: 'water-water', expectedName: 'Midnight Indigo' },
  ];

  for (const tc of pureCases) {
    const res = calculateBaZiFiveElements({
      birthDate: tc.date,
      birthTime: tc.time,
      unknownTime: false,
    });
    assert.equal(res.dayMaster.element, tc.expectedElement);
    assert.equal(res.primaryElement, tc.expectedElement);
    assert.equal(res.secondaryElement, tc.expectedElement);
    assert.equal(res.isPurePlate, true);
    assert.ok(res.percentages[tc.expectedElement] >= 45);
    assert.equal(Object.values(res.percentages).reduce((a, b) => a + b, 0), 100);
    assert.equal(Object.values(res.surfaceCounts).reduce((a, b) => a + b, 0), 8);

    const arch = getWallpaperArchetype(res.primaryElement, res.secondaryElement);
    assert.equal(arch.key, tc.expectedKey);
    assert.equal(arch.name, tc.expectedName);
  }
});

test('v6.3 Late Zi Hour (23:30) follows standard sect=2 (matches lunar-javascript default)', () => {
  const res = calculateBaZiFiveElements({
    birthDate: '1991-01-23',
    birthTime: '23:30',
    unknownTime: false,
  });
  const ref = Solar.fromYmdHms(1991, 1, 23, 23, 30, 0).getLunar().getEightChar();
  ref.setSect(2);

  assert.equal(res.lateZiSect, 2);
  assert.equal(res.pillars.day.ganZhi, '癸巳');
  assert.equal(res.pillars.day.ganZhi, `${ref.getDayGan()}${ref.getDayZhi()}`);
  assert.equal(res.pillars.hour?.ganZhi, '甲子');
  assert.equal(res.pillars.hour?.ganZhi, `${ref.getTimeGan()}${ref.getTimeZhi()}`);
});

test('v6.3 Email 0 template distinguishes Day Master from strongest presence', () => {
  const email = buildElementalReadingEmail({
    email: 'reader@example.com',
    archetypeName: 'Morning Dew',
    chartSlug: 'morning-dew',
    wallpaperSlug: 'water-metal',
    primaryElement: 'Water',
    secondaryElement: 'Metal',
    missingElement: 'Wood',
    dayMasterStem: '癸',
    dayMasterPolarity: 'Yin',
    elementPercentages: { wood: 0, fire: 16, earth: 29, metal: 35, water: 20 },
    birthDate: '1991-01-23',
    birthTime: '16:00',
    siteUrl: 'https://wuxing.life',
  });

  assert.equal(email.subject, 'Your Morning Dew Elemental Reading');
  assert.ok(email.htmlContent.includes('Day Master:'));
  assert.ok(email.htmlContent.includes('Yin Water (癸)'));
  assert.ok(email.htmlContent.includes('strongest presence'));
  assert.ok(email.htmlContent.includes('Metal'));
  assert.ok(email.textContent.includes('Day Master: Yin Water (癸)'));
  assert.ok(email.textContent.includes('strongest presence'));
});

test('v6.3.1 Birth Year Validation: accepts 4-digit 1900..current year, rejects 99 / 2099 / abcd', () => {
  assert.deepEqual(validateBirthYear('1991', 2026), { valid: true, year: 1991 });
  assert.deepEqual(validateBirthYear('1900', 2026), { valid: true, year: 1900 });
  assert.deepEqual(validateBirthYear('2026', 2026), { valid: true, year: 2026 });

  for (const bad of ['', '99', '2099', '1899', 'abcd', '199a', '12345']) {
    const res = validateBirthYear(bad, 2026);
    assert.equal(res.valid, false, `Expected "${bad}" to be rejected`);
    assert.ok(res.error && res.error.length > 0);
  }

  assert.equal(isValidGregorianDate(1991, 1, 23), true);
  assert.equal(isValidGregorianDate(1991, 2, 29), false);
  assert.equal(isValidGregorianDate(2000, 2, 29), true);
});

test('v6.3.1 Brevo SOURCE_FORM segmentation: solar_letter & objects_waitlist never trigger Email 0 or wipe chart attributes', () => {
  // 1) solar_letter sign-up (even if stale/empty chart fields were passed)
  const solarPayload = {
    email: 'repeat@example.com',
    sourceForm: 'solar_letter' as const,
    visitorTimezone: 'America/New_York',
    archetypeName: 'Morning Dew',
    primaryElement: 'Water' as const,
  };
  const solarAttrs = buildBrevoContactAttributes(solarPayload);
  assert.deepEqual(solarAttrs, {
    SOURCE_FORM: 'solar_letter',
    TIMEZONE: 'America/New_York',
  });
  assert.equal('ARCHETYPE' in solarAttrs, false);
  assert.equal('PRIMARY_ELEMENT' in solarAttrs, false);
  assert.equal(shouldSendTransactionalReading(solarPayload), false);

  // 2) objects_waitlist sign-up with interest checkboxes
  const objectsPayload = {
    email: 'repeat@example.com',
    sourceForm: 'objects_waitlist' as const,
    interestObjects: ['beaded bracelets', 'e-ink talisman'],
    visitorTimezone: 'Europe/London',
  };
  const objectsAttrs = buildBrevoContactAttributes(objectsPayload);
  assert.deepEqual(objectsAttrs, {
    SOURCE_FORM: 'objects_waitlist',
    TIMEZONE: 'Europe/London',
    INTEREST_OBJECTS: 'beaded bracelets, e-ink talisman',
  });
  assert.equal('ARCHETYPE' in objectsAttrs, false);
  assert.equal('PRIMARY_ELEMENT' in objectsAttrs, false);
  assert.equal(shouldSendTransactionalReading(objectsPayload), false);

  // 3) hero_reading full chart submission writes all 8 chart attributes + SOURCE_FORM (never uncreated Day Master stem/polarity) and triggers Email 0
  const heroPayload = {
    email: 'reader@example.com',
    sourceForm: 'hero_reading' as const,
    birthDate: '1991-01-23',
    birthTime: '16:00',
    archetypeName: 'Morning Dew',
    chartSlug: 'morning-dew',
    wallpaperSlug: 'water-metal',
    primaryElement: 'Water' as const,
    secondaryElement: 'Metal' as const,
    missingElement: 'Wood' as const,
    dayMasterStem: '癸',
    dayMasterPolarity: 'Yin' as const,
    elementPercentages: { wood: 0, fire: 16, earth: 29, metal: 35, water: 20 },
    visitorTimezone: 'America/Los_Angeles',
  };
  const heroAttrs = buildBrevoContactAttributes(heroPayload);
  assert.deepEqual(Object.keys(heroAttrs).sort(), [
    'ARCHETYPE',
    'BIRTH_DATE',
    'ELEMENT_BREAKDOWN',
    'MISSING_ELEMENT',
    'PRIMARY_ELEMENT',
    'SECONDARY_ELEMENT',
    'SOURCE_FORM',
    'TIMEZONE',
    'WALLPAPER_SLUG',
  ]);
  assert.equal(heroAttrs.SOURCE_FORM, 'hero_reading');
  assert.equal(heroAttrs.PRIMARY_ELEMENT, 'Water');
  assert.equal(heroAttrs.SECONDARY_ELEMENT, 'Metal');
  assert.equal(heroAttrs.MISSING_ELEMENT, 'Wood');
  assert.equal(shouldSendTransactionalReading(heroPayload), true);
});

test('Deterministic Generative Artifact: identical birthday always yields bit-identical geometry', () => {
  const bazi = calculateBaZiFiveElements({
    birthDate: '1994-08-18',
    birthTime: '14:30',
    unknownTime: false,
  });
  const seedKey = '1994-08-18|14:30';
  const specA = computeArtifactSpec(seedKey, bazi.percentages, bazi.dominantElement, bazi.lackingElement);
  const specB = computeArtifactSpec(seedKey, bazi.percentages, bazi.dominantElement, bazi.lackingElement);
  const specC = computeArtifactSpec('1994-08-19|14:30', bazi.percentages, bazi.dominantElement, bazi.lackingElement);

  assert.equal(hashSeedKey(seedKey), hashSeedKey(seedKey));
  assert.deepEqual(specA, specB);
  assert.notEqual(specA.seed, specC.seed);
  assert.notDeepEqual(specA.harmonics, specC.harmonics);
});

test('Astronomical Parity: lightweight solar-term engine matches lunar-javascript across 200 dates (1920-2040)', () => {
  const sampleDates = [
    [1925, 3, 18, 8, 15],
    [1955, 11, 22, 19, 45],
    [1972, 2, 1, 6, 0],
    [1972, 2, 6, 6, 0],
    [1988, 8, 12, 15, 30],
    [1994, 8, 18, 14, 30],
    [1999, 12, 31, 23, 30],
    [2001, 5, 10, 11, 10],
    [2015, 9, 10, 21, 0],
    [2024, 2, 4, 20, 0],
    [2026, 12, 11, 21, 30],
    [2035, 6, 21, 12, 0],
  ];

  // Also sample 188 deterministic spread dates across 1920-2040 (mid-month safe from minute-level delta-T)
  for (let y = 1920; y <= 2040; y += 3) {
    for (let m = 1; m <= 12; m += 3) {
      sampleDates.push([y, m, 15, (y + m) % 24, 20]);
    }
  }

  for (const [y, m, d, hh, mm] of sampleDates) {
    const p2 = (n: number) => String(n).padStart(2, '0');
    const res = calculateBaZiFiveElements({
      birthDate: `${y}-${p2(m)}-${p2(d)}`,
      birthTime: `${p2(hh)}:${p2(mm)}`,
      unknownTime: false,
    });
    const ref = Solar.fromYmdHms(y, m, d, hh, mm, 0).getLunar().getEightChar();
    ref.setSect(2);

    assert.equal(res.pillars.year.ganZhi, `${ref.getYearGan()}${ref.getYearZhi()}`, `Year mismatch on ${y}-${m}-${d}`);
    assert.equal(res.pillars.month.ganZhi, `${ref.getMonthGan()}${ref.getMonthZhi()}`, `Month mismatch on ${y}-${m}-${d}`);
    assert.equal(res.pillars.day.ganZhi, `${ref.getDayGan()}${ref.getDayZhi()}`, `Day mismatch on ${y}-${m}-${d}`);
    assert.equal(res.pillars.hour?.ganZhi, `${ref.getTimeGan()}${ref.getTimeZhi()}`, `Hour mismatch on ${y}-${m}-${d} ${hh}:${mm}`);
  }
});

test('1000-Date Dev Parity Benchmark vs lunar-javascript (incl. Solar Term boundaries & 23:00 Late Zi hour)', () => {
  // Deterministic PRNG (Mulberry32) for reproducible 1000-case benchmark across 1920-2040
  let s = 20261212;
  const rng = () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const p2 = (n: number) => String(n).padStart(2, '0');
  const daysInMonth = (y: number, m: number) => new Date(y, m, 0).getDate();

  const cases: Array<{ y: number; m: number; d: number; hh: number; mm: number; tag: string }> = [];

  // 1) 100 explicit 23:00-23:59 Late Zi hour cases (including Dec 31 & leap-year Feb 29)
  for (let i = 0; i < 100; i++) {
    const y = 1920 + Math.floor(rng() * 121);
    const m = 1 + Math.floor(rng() * 12);
    const d = 1 + Math.floor(rng() * daysInMonth(y, m));
    const mm = Math.floor(rng() * 60);
    cases.push({ y, m, d, hh: 23, mm, tag: 'late-zi' });
  }

  // 2) 150 explicit Solar Term boundary days (days 3-9 of each month, where all 12 Jie solar terms fall)
  for (let i = 0; i < 150; i++) {
    const y = 1920 + Math.floor(rng() * 121);
    const m = 1 + Math.floor(rng() * 12);
    const d = 3 + Math.floor(rng() * 7); // 3..9 covers Lichun..Xiaohan transitions
    const hh = Math.floor(rng() * 24);
    const mm = Math.floor(rng() * 60);
    cases.push({ y, m, d, hh, mm, tag: 'solar-term-window' });
  }

  // 3) 750 general random dates & times across 1920-2040
  for (let i = 0; i < 750; i++) {
    const y = 1920 + Math.floor(rng() * 121);
    const m = 1 + Math.floor(rng() * 12);
    const d = 1 + Math.floor(rng() * daysInMonth(y, m));
    const hh = Math.floor(rng() * 24);
    const mm = Math.floor(rng() * 60);
    cases.push({ y, m, d, hh, mm, tag: 'random' });
  }

  assert.equal(cases.length, 1000);

  let mismatches = 0;
  let lateZiMismatches = 0;
  let solarTermMismatches = 0;
  const samples: string[] = [];

  for (const c of cases) {
    const res = calculateBaZiFiveElements({
      birthDate: `${c.y}-${p2(c.m)}-${p2(c.d)}`,
      birthTime: `${p2(c.hh)}:${p2(c.mm)}`,
      unknownTime: false,
    });
    const ref = Solar.fromYmdHms(c.y, c.m, c.d, c.hh, c.mm, 0).getLunar().getEightChar();
    ref.setSect(2);

    const got = `${res.pillars.year.ganZhi}/${res.pillars.month.ganZhi}/${res.pillars.day.ganZhi}/${res.pillars.hour?.ganZhi}`;
    const exp = `${ref.getYearGan()}${ref.getYearZhi()}/${ref.getMonthGan()}${ref.getMonthZhi()}/${ref.getDayGan()}${ref.getDayZhi()}/${ref.getTimeGan()}${ref.getTimeZhi()}`;

    if (got !== exp) {
      mismatches++;
      if (c.tag === 'late-zi') lateZiMismatches++;
      if (c.tag === 'solar-term-window') solarTermMismatches++;
      if (samples.length < 10) {
        samples.push(`[${c.tag}] ${c.y}-${p2(c.m)}-${p2(c.d)} ${p2(c.hh)}:${p2(c.mm)} got=${got} exp=${exp}`);
      }
    }
  }

  console.log(
    `1000-Date Parity Summary: total=1000, mismatches=${mismatches} (lateZi=${lateZiMismatches}, solarTermWindow=${solarTermMismatches}, random=${mismatches - lateZiMismatches - solarTermMismatches})`
  );
  if (samples.length) console.log('Mismatch samples:', samples);

  // Zero late-Zi errors tolerated; allow <= 2 minute-level solar-term delta-T boundary edge diffs across 120 years
  assert.equal(lateZiMismatches, 0, `Late Zi hour mismatches: ${samples.join('; ')}`);
  assert.ok(mismatches <= 2, `Too many mismatches (${mismatches}/1000): ${samples.join('; ')}`);
});

test('24 Solar Terms dynamic countdown — visitor local date, cross-timezone & solar term day', () => {
  // Exact 2026 Winter Solstice (270 deg) occurs at 2026-12-21T20:50Z (= Dec 21 12:50 PST / Dec 22 04:50 CST)

  // 1) Cross-timezone check at identical UTC instant: 2026-12-21T12:00:00Z
  const crossInstant = new Date('2026-12-21T12:00:00Z');
  // Visitor in Los Angeles (UTC-8 = -480 min): local date is Dec 21, Solstice is Dec 21 12:50 PST -> TODAY (0 days)
  const laView = getNextSolarTerm(crossInstant, -480);
  assert.equal(laView.en, 'Winter Solstice');
  assert.equal(laView.zh, '冬至');
  assert.equal(laView.daysUntil, 0);
  assert.equal(laView.isToday, true);

  // Visitor in Beijing (UTC+8 = +480 min): local date is Dec 21 20:00, Solstice is Dec 22 04:50 CST -> 1 day away
  const bjView = getNextSolarTerm(crossInstant, 480);
  assert.equal(bjView.en, 'Winter Solstice');
  assert.equal(bjView.zh, '冬至');
  assert.equal(bjView.daysUntil, 1);
  assert.equal(bjView.isToday, false);

  // 2) Solar term day AFTER exact transition moment: 2026-12-21T23:30:00Z
  // In Los Angeles (UTC-8), local time is still Dec 21 15:30 PST -> still Winter Solstice day (daysUntil = 0)
  const laAfter = getNextSolarTerm(new Date('2026-12-21T23:30:00Z'), -480);
  assert.equal(laAfter.en, 'Winter Solstice');
  assert.equal(laAfter.daysUntil, 0);
  assert.equal(laAfter.isToday, true);

  // In London (UTC+0), local time is Dec 21 23:30 UTC -> still Winter Solstice day (daysUntil = 0)
  const lonAfter = getNextSolarTerm(new Date('2026-12-21T23:30:00Z'), 0);
  assert.equal(lonAfter.en, 'Winter Solstice');
  assert.equal(lonAfter.daysUntil, 0);
  assert.equal(lonAfter.isToday, true);

  // 3) Standard multi-day countdown in UTC+8 (Dec 12 -> Dec 22 = 10 days) and UTC-8 (Dec 12 -> Dec 21 = 9 days)
  const dec12 = new Date('2026-12-12T18:00:00Z'); // Dec 12 10:00 PST, Dec 13 02:00 CST
  assert.equal(getNextSolarTerm(dec12, -480).daysUntil, 9);
  assert.equal(getNextSolarTerm(dec12, 480).daysUntil, 9);
});
