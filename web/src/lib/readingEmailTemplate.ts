import type { FiveElement } from '../utils/baziCalculator.js';

export interface ReadingEmailData {
  email: string;
  archetypeName: string;
  chartSlug: string;
  wallpaperSlug: string;
  primaryElement: FiveElement;
  secondaryElement: FiveElement;
  missingElement: FiveElement;
  dayMasterStem?: string;
  dayMasterPolarity?: 'Yang' | 'Yin';
  fourPillars?: string;
  elementPercentages: {
    wood: number;
    fire: number;
    earth: number;
    metal: number;
    water: number;
  };
  birthDate?: string;
  birthTime?: string;
  siteUrl: string;
  unsubscribeUrl?: string;
  businessPostalAddress?: string;
}

const PRIMARY_RHYTHM_NOTES: Record<FiveElement, string> = {
  Wood: 'Wood moves like an unhurried vertical rise—curious, generative, and most alive when given clear sightlines and room to initiate. When balanced, your cadence turns raw sketches into durable seasons of growth; when compressed by clutter or rigid schedules, that same upward momentum turns restless.',
  Fire: 'Fire brings warmth, visibility, and immediate presence to every room you enter. At its best, your rhythm illuminates people and craft with clarity; left running past dusk without a quiet transition, bright focus can burn through its own reserves.',
  Earth: 'Earth anchors a space through steadiness, tactility, and quiet dependability. People instinctively slow down around your pace because you trust what is tangible and built to last—yet even the strongest stone needs open air and fresh movement to stay light.',
  Metal: 'Metal values precision, discernment, and clean architectural edges. You cut smoothly through visual and mental noise to preserve what truly matters; when paired with warmth and unscripted softness, your clarity becomes deeply restorative rather than stark.',
  Water: 'Water operates through depth, listening, and unhurried continuity. Rather than forcing outcomes head-on, you sense the subtle current beneath a room and find the natural seam around resistance—thriving whenever stillness has a clear vessel to hold it.',
};

const MISSING_ELEMENT_PRESCRIPTIONS: Record<
  FiveElement,
  ReadonlyArray<{ title: string; detail: string }>
> = {
  Wood: [
    {
      title: 'Introduce One Living Vertical Anchor',
      detail: 'Place a tall, architectural indoor plant (olive, ficus, or slender bamboo palm) near natural morning light to bring quiet upward movement into your primary room.',
    },
    {
      title: 'Favor Oiled Timber Over Sealed Laminate',
      detail: 'Anchor your desk or bedside with raw walnut, hinoki, or white oak trays so everyday touchpoints carry living grain rather than synthetic polish.',
    },
    {
      title: 'Protect an Unhurried Morning Window',
      detail: 'Open a window for fresh air during the first ten minutes after waking—giving your day an organic start before screens narrow your attention.',
    },
  ],
  Fire: [
    {
      title: 'Layer Low 2700K Dusk Lighting',
      detail: 'Shut off overhead cool LEDs after sunset and rely on a single warm amber table lamp or beeswax taper to soften the room’s temperature.',
    },
    {
      title: 'Add Terracotta & Warm Clay Accents',
      detail: 'Set an unglazed terracotta vessel, matte sienna ceramic mug, or warm cognac leather catch-all where afternoon light naturally lands.',
    },
    {
      title: 'Mark the Transition Into Evening',
      detail: 'Light a quiet candle or steep roasted oolong tea at dusk—a tactile cue that shifts focus from output into restoration.',
    },
  ],
  Earth: [
    {
      title: 'Ground Surfaces With Honed Stone',
      detail: 'Place a solid travertine coaster, matte limestone bowl, or heavy stoneware mug on your desk so your hands meet physical weight during busy hours.',
    },
    {
      title: 'Bring In Woven Raw Textiles',
      detail: 'Layer unbleached linen throws, ochre cotton cushions, or a dense wool rug underfoot to quiet sharp acoustics and anchor the room.',
    },
    {
      title: 'Edit Surfaces Down to Three Objects',
      detail: 'Clear visual clutter from your bedside and work table until only three honest, tactile objects remain—steadiness begins with calm negative space.',
    },
  ],
  Metal: [
    {
      title: 'Edit for Clean Architectural Negative Space',
      detail: 'Leave one shelf or wall section deliberately empty; Metal restores clarity through crisp breathing room rather than adding more decor.',
    },
    {
      title: 'Incorporate Brushed Brass, Pewter, or Steel',
      detail: 'Choose a single quiet metallic detail—a brushed brass desk lamp, pewter incense holder, or fine matte-steel tray—to sharpen light reflection.',
    },
    {
      title: 'Close the Day With a Three-Minute Reset',
      detail: 'Align your notebook, clear stray cups, and return tools to their place at dusk so clean physical boundaries carry effortlessly into tomorrow.',
    },
  ],
  Water: [
    {
      title: 'Soften Corners With Glass & Still Reflection',
      detail: 'Keep a clear hand-blown glass carafe on your table or desk—a quiet visual cue for fluidity, hydration, and reflective calm.',
    },
    {
      title: 'Weave Cool Indigo or Slate Undertones',
      detail: 'Introduce a muted mineral slate throw, washed indigo linen pillow, or smoked glass vase to cool down overheated, high-contrast rooms.',
    },
    {
      title: 'Build a Quiet Acoustic Buffer at Night',
      detail: 'Protect the final thirty minutes before sleep from notifications and rapid feeds so your nervous system can settle like still water.',
    },
  ],
};

const ELEMENT_ROWS: ReadonlyArray<{
  key: keyof ReadingEmailData['elementPercentages'];
  label: FiveElement;
  color: string;
}> = [
  { key: 'wood', label: 'Wood', color: '#4F8F6A' },
  { key: 'fire', label: 'Fire', color: '#C95C42' },
  { key: 'earth', label: 'Earth', color: '#C59454' },
  { key: 'metal', label: 'Metal', color: '#8F959E' },
  { key: 'water', label: 'Water', color: '#4E80A6' },
];

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function formatElementBreakdown(
  pct: ReadingEmailData['elementPercentages']
): string {
  return `Wood ${pct.wood}% · Fire ${pct.fire}% · Earth ${pct.earth}% · Metal ${pct.metal}% · Water ${pct.water}%`;
}

export function buildElementalReadingEmail(data: ReadingEmailData): {
  subject: string;
  htmlContent: string;
  textContent: string;
} {
  const baseUrl = data.siteUrl.replace(/\/+$/, '');
  const plateSlug = (data.wallpaperSlug || data.chartSlug).trim().toLowerCase();
  // Strictly non-PII archetype plate URL: never include birthDate, birthTime, or email in outbound links
  const chartUrl = `${baseUrl}/?chart=${encodeURIComponent(plateSlug)}`;
  const wallpaperUrl = `${baseUrl}/wallpapers/${encodeURIComponent(data.wallpaperSlug)}.webp`;
  const privacyUrl = `${baseUrl}/privacy`;
  const unsubscribeUrl =
    data.unsubscribeUrl?.trim() || 'mailto:hello@wuxing.life?subject=Unsubscribe';
  const postalAddress = data.businessPostalAddress?.trim() || '';
  const fourPillars = data.fourPillars?.trim() || '';
  const pillarCount = fourPillars ? fourPillars.split('·').length : 0;
  const pillarLabelsText =
    pillarCount === 3 ? 'Year · Month · Day' : 'Year · Month · Day · Hour';

  const dayMasterLabel = [
    data.dayMasterPolarity,
    data.primaryElement,
    data.dayMasterStem ? `(${data.dayMasterStem})` : '',
  ]
    .filter(Boolean)
    .join(' ');

  const isPureChart = data.primaryElement === data.secondaryElement;
  const presenceClause = isPureChart
    ? `pure ${data.primaryElement} presence`
    : `shaped by strong ${data.secondaryElement} presence`;

  const primaryNote = PRIMARY_RHYTHM_NOTES[data.primaryElement] ?? PRIMARY_RHYTHM_NOTES.Earth;
  const prescriptions =
    MISSING_ELEMENT_PRESCRIPTIONS[data.missingElement] ?? MISSING_ELEMENT_PRESCRIPTIONS.Metal;

  const subject = `Your ${data.archetypeName} Elemental Reading`;

  const breakdownRowsHtml = ELEMENT_ROWS.map((row) => {
    const val = Math.max(0, Math.min(100, Math.round(data.elementPercentages[row.key] || 0)));
    const barWidth = val > 0 ? Math.max(3, val) : 0;
    return `
      <tr>
        <td style="padding:7px 0;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Helvetica,Arial,sans-serif;font-size:13px;color:#2C2C2C;width:72px;vertical-align:middle;">
          <span style="display:inline-block;width:8px;height:8px;border-radius:50%;background-color:${row.color};margin-right:8px;vertical-align:middle;"></span>${row.label}
        </td>
        <td style="padding:7px 14px;vertical-align:middle;">
          <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color:#EAE4DA;border-radius:999px;overflow:hidden;">
            <tr>
              <td style="height:6px;width:${barWidth}%;background-color:${row.color};font-size:0;line-height:0;">&nbsp;</td>
              <td style="height:6px;font-size:0;line-height:0;">&nbsp;</td>
            </tr>
          </table>
        </td>
        <td align="right" style="padding:7px 0;font-family:'SFMono-Regular',Consolas,'Liberation Mono',Menlo,monospace;font-size:12px;color:#5E5A54;width:44px;vertical-align:middle;">
          ${val}%
        </td>
      </tr>`;
  }).join('');

  const prescriptionsHtml = prescriptions
    .map(
      (item, idx) => `
      <tr>
        <td style="padding:${idx === 0 ? '0' : '16px'} 0 0 0;">
          <p style="margin:0 0 4px 0;font-family:Georgia,'Times New Roman',serif;font-size:16px;line-height:1.35;color:#2C2C2C;font-weight:normal;">
            <span style="color:#B76E79;font-family:'SFMono-Regular',Consolas,monospace;font-size:11px;letter-spacing:0.12em;margin-right:8px;">0${idx + 1}</span>${escapeHtml(item.title)}
          </p>
          <p style="margin:0;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Helvetica,Arial,sans-serif;font-size:14px;line-height:1.68;color:#55514B;">
            ${escapeHtml(item.detail)}
          </p>
        </td>
      </tr>`
    )
    .join('');

  const htmlContent = `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>${escapeHtml(subject)}</title>
  </head>
  <body style="margin:0;padding:0;background-color:#F2EDE5;color:#2C2C2C;-webkit-font-smoothing:antialiased;">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color:#F2EDE5;padding:32px 16px;">
      <tr>
        <td align="center">
          <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:600px;background-color:#F9F7F4;border:1px solid #E4DDD0;border-radius:4px;">
            <!-- Header -->
            <tr>
              <td style="padding:40px 36px 28px 36px;border-bottom:1px solid #EAE3D7;">
                <p style="margin:0 0 14px 0;font-family:'SFMono-Regular',Consolas,Menlo,monospace;font-size:11px;letter-spacing:0.22em;text-transform:uppercase;color:#B76E79;">
                  WUXING LIFE · ELEMENTAL READING
                </p>
                <h1 style="margin:0 0 10px 0;font-family:Georgia,'Times New Roman',serif;font-size:30px;line-height:1.2;font-weight:normal;color:#2C2C2C;">
                  Your ${escapeHtml(data.archetypeName)} Elemental Reading
                </h1>
                <p style="margin:0;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Helvetica,Arial,sans-serif;font-size:14px;line-height:1.6;color:#6A655E;">
                  Day Master: <strong style="color:#2C2C2C;font-weight:600;">${escapeHtml(dayMasterLabel)}</strong> &middot; ${escapeHtml(presenceClause)}${data.birthDate ? ` &middot; Born ${escapeHtml(data.birthDate)}` : ''}.
                </p>
                ${
                  fourPillars
                    ? `<p style="margin:10px 0 0 0;font-family:'SFMono-Regular',Consolas,Menlo,monospace;font-size:11.5px;line-height:1.5;color:#5E5A54;">
                  Four Pillars: <strong style="color:#2C2C2C;font-weight:600;">${escapeHtml(fourPillars)}</strong> <span style="color:#8A847A;">(${escapeHtml(pillarLabelsText)})</span>
                </p>`
                    : ''
                }
              </td>
            </tr>

            <!-- 5-Element Visual Breakdown -->
            <tr>
              <td style="padding:28px 36px;border-bottom:1px solid #EAE3D7;">
                <p style="margin:0 0 14px 0;font-family:'SFMono-Regular',Consolas,Menlo,monospace;font-size:10.5px;letter-spacing:0.18em;text-transform:uppercase;color:#7C766D;">
                  Five-Element Composition &middot; Weighted With Hidden Stems
                </p>
                <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
                  ${breakdownRowsHtml}
                </table>
              </td>
            </tr>

            <!-- Day Master Core Rhythm -->
            <tr>
              <td style="padding:28px 36px;border-bottom:1px solid #EAE3D7;">
                <p style="margin:0 0 10px 0;font-family:'SFMono-Regular',Consolas,Menlo,monospace;font-size:10.5px;letter-spacing:0.18em;text-transform:uppercase;color:#B76E79;">
                  Your Day Master &middot; ${escapeHtml(dayMasterLabel)}
                </p>
                ${
                  isPureChart
                    ? ''
                    : `<p style="margin:0 0 12px 0;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Helvetica,Arial,sans-serif;font-size:13.5px;line-height:1.6;color:#6A655E;">
                  While <strong style="color:#2C2C2C;font-weight:600;">${escapeHtml(data.secondaryElement)}</strong> is the strongest presence across your elemental proportions, your core identity is anchored by your <strong style="color:#2C2C2C;font-weight:600;">${escapeHtml(dayMasterLabel)}</strong> Day Master:
                </p>`
                }
                <p style="margin:0;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Helvetica,Arial,sans-serif;font-size:15px;line-height:1.72;color:#3A3733;">
                  ${escapeHtml(primaryNote)}
                </p>
              </td>
            </tr>

            <!-- 3 Tactile Home & Material Balancing Notes for Missing Element -->
            <tr>
              <td style="padding:28px 36px;border-bottom:1px solid #EAE3D7;">
                <p style="margin:0 0 6px 0;font-family:'SFMono-Regular',Consolas,Menlo,monospace;font-size:10.5px;letter-spacing:0.18em;text-transform:uppercase;color:#B76E79;">
                  Quiet Counterweight · Inviting More ${escapeHtml(data.missingElement)}
                </p>
                <p style="margin:0 0 18px 0;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Helvetica,Arial,sans-serif;font-size:13.5px;line-height:1.6;color:#6A655E;">
                  Because ${escapeHtml(data.missingElement)} sits quietest in your blueprint, small tactile cues in your room create effortless balance:
                </p>
                <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
                  ${prescriptionsHtml}
                </table>
              </td>
            </tr>

            <!-- Direct CTA back to Chart & 1290x2796 Lockscreen -->
            <tr>
              <td align="center" style="padding:32px 36px;border-bottom:1px solid #EAE3D7;">
                <a
                  href="${escapeHtml(chartUrl)}"
                  style="display:inline-block;background-color:#2C2C2C;color:#F9F7F4;text-decoration:none;font-family:'SFMono-Regular',Consolas,Menlo,monospace;font-size:11.5px;letter-spacing:0.14em;text-transform:uppercase;padding:14px 26px;border-radius:4px;"
                >
                  Open Your ${escapeHtml(data.archetypeName)} Chart &rarr;
                </a>
                <p style="margin:14px 0 0 0;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Helvetica,Arial,sans-serif;font-size:12.5px;line-height:1.5;color:#7C766D;">
                  Or view your high-resolution
                  <a href="${escapeHtml(wallpaperUrl)}" style="color:#2C2C2C;text-decoration:underline;">1290&times;2796 lockscreen artwork</a> directly.
                </p>
              </td>
            </tr>

            <!-- Reply Cue & Compliant Footer -->
            <tr>
              <td style="padding:26px 36px 34px 36px;">
                <p style="margin:0 0 18px 0;font-family:Georgia,'Times New Roman',serif;font-style:italic;font-size:15px;line-height:1.6;color:#3A3733;">
                  Hit reply if this resonated&mdash;every note lands directly in our inbox.
                </p>
                <p style="margin:0;font-family:'SFMono-Regular',Consolas,Menlo,monospace;font-size:10.5px;line-height:1.75;color:#8A847A;">
                  WUXING LIFE &middot; <a href="${escapeHtml(baseUrl)}" style="color:#8A847A;text-decoration:underline;">wuxing.life</a> &middot;
                  <a href="${escapeHtml(privacyUrl)}" style="color:#8A847A;text-decoration:underline;">Privacy</a> &middot;
                  <a href="${escapeHtml(unsubscribeUrl)}" style="color:#2C2C2C;text-decoration:underline;">Unsubscribe</a><br />
                  You received this reading because you requested it on wuxing.life.
                  ${postalAddress ? `<br />${escapeHtml(postalAddress)}` : ''}
                </p>
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  </body>
</html>`;

  const textContent = [
    `WUXING LIFE — ${subject}`,
    `Day Master: ${dayMasterLabel} · ${presenceClause}${data.birthDate ? ` (Born ${data.birthDate})` : ''}`,
    ...(fourPillars ? [`Four Pillars: ${fourPillars} (${pillarLabelsText})`] : []),
    '',
    `FIVE-ELEMENT COMPOSITION (WEIGHTED WITH HIDDEN STEMS)`,
    formatElementBreakdown(data.elementPercentages),
    '',
    `YOUR DAY MASTER (${dayMasterLabel})`,
    ...(isPureChart
      ? []
      : [
          `While ${data.secondaryElement} is the strongest presence across your elemental proportions, your core identity is anchored by your ${dayMasterLabel} Day Master.`,
        ]),
    primaryNote,
    '',
    `QUIET COUNTERWEIGHT — INVITING MORE ${data.missingElement.toUpperCase()}`,
    ...prescriptions.map((p, i) => `${i + 1}. ${p.title}: ${p.detail}`),
    '',
    `Open your chart & 1290x2796 lockscreen: ${chartUrl}`,
    `Direct artwork link: ${wallpaperUrl}`,
    '',
    'Hit reply if this resonated—every note lands directly in our inbox.',
    `wuxing.life · Privacy: ${privacyUrl}`,
    `Unsubscribe: ${unsubscribeUrl}`,
    ...(postalAddress ? [postalAddress] : []),
  ].join('\n');

  return { subject, htmlContent, textContent };
}
