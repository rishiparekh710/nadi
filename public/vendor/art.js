// Tabiyat: flat fallback scenes for phones without WebGL, adapted from my earlier prototype (8-10 Nov 2026).
// Animated scenes for each guide step (inline SVG, animated with CSS): one outline colour,
// warm skin, gold for energy, red for blood. Each loops while the voice explains the step, and short labels say
// what is happening in the scene.
//
// Hands are built from simple rounded shapes, drawn twice: once thick in cypress (the outline), once in skin on top,
// so overlapping parts merge into one clean silhouette.
window.HX_ART = (() => {
  const C = '#123A5A', SKIN = '#D9AE92', NAIL = '#FCEBDD', GOLD = '#F2A93B', RED = '#B4442F', PAPER = '#FFFDF6';
  const line = `stroke="${C}" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"`;
  const crease = `stroke="${C}" stroke-width="2" stroke-linecap="round" fill="none" opacity=".32"`;
  const txt = (cls, x, y, s, anchor = 'middle') => `<text class="lbl ${cls}" x="${x}" y="${y}" text-anchor="${anchor}">${s}</text>`;
  const solid = (shapes) => `<g fill="${C}" stroke="${C}" stroke-width="6" stroke-linejoin="round">${shapes}</g><g fill="${SKIN}">${shapes}</g>`;

  // an open hand, palm towards you, fingers up; wrist centre at (0,0)
  const HAND = solid(`
    <rect x="-38" y="-150" width="17" height="84" rx="8.5"/><rect x="-19.5" y="-160" width="17" height="94" rx="8.5"/>
    <rect x="-1" y="-152" width="17" height="86" rx="8.5"/><rect x="17.5" y="-134" width="15" height="70" rx="7.5"/>
    <rect x="-40" y="-94" width="74" height="80" rx="20"/>
    <rect x="-9" y="-31" width="18" height="62" rx="9" transform="translate(-47 -58) rotate(-32)"/>
    <rect x="-28" y="-26" width="52" height="60" rx="8"/>`) +
    `<path d="M-30 -60q8 6 18 4M6 -58q10 4 20 -2" ${crease}/>`;

  // a hand pointing one finger up (seen from the back, so you see the nail); fingertip at (0,-160)
  const POINT = solid(`
    <rect x="-22" y="-160" width="44" height="200" rx="22"/>
    <rect x="-34" y="-66" width="116" height="120" rx="30"/>
    <rect x="18" y="-80" width="30" height="56" rx="15"/><rect x="46" y="-72" width="28" height="52" rx="14"/>
    <rect x="68" y="-60" width="24" height="44" rx="12"/>
    <rect x="-15" y="-40" width="30" height="80" rx="15" transform="translate(-34 -6) rotate(-16)"/>`) +
    `<rect x="-11" y="-152" width="22" height="30" rx="10" fill="${NAIL}" stroke="${C}" stroke-width="2"/>
    <path d="M-9 -98q9 4 18 0M-7 -92q7 3 14 0M-9 -44q9 4 18 0" ${crease}/><path d="M47 -66v22M72 -56v20M-24 -22q4 10 2 22" ${crease}/>`;

  // one finger on its own, tip at (0,-160) (for the circle step, turned upside down)
  const FINGER = solid(`<rect x="-22" y="-160" width="44" height="240" rx="22"/>`) +
    `<rect x="-11" y="-152" width="22" height="30" rx="10" fill="${NAIL}" stroke="${C}" stroke-width="2"/><path d="M-9 -98q9 4 18 0M-7 -92q7 3 14 0" ${crease}/>`;

  return {
    hello: `<svg class="sc sc-hello" viewBox="0 0 300 220"><g fill="none" ${line}><circle class="r1" cx="150" cy="110" r="74"/><circle class="r2" cx="150" cy="110" r="52"/><circle class="r3" cx="153" cy="112" r="31"/></g><path class="dropc" d="M153 90c-10 14-14 22-14 28a14 14 0 0 0 28 0c0-6-4-14-14-28z" fill="${RED}"/></svg>`,

    warm: `<svg class="sc sc-warm fade-b" viewBox="0 0 300 220">
      <g class="heat" fill="none" stroke="${GOLD}" stroke-width="3.5" stroke-linecap="round"><path class="h1" d="M84 132c-6-8 6-14 0-22s6-14 0-22"/><path class="h2" d="M150 56c-6-8 6-14 0-22s6-14 0-22"/><path class="h3" d="M216 132c-6-8 6-14 0-22s6-14 0-22"/></g>
      <g class="handL"><g transform="translate(136 236) scale(-.88 .88) rotate(-10)">${HAND}</g></g>
      <g class="handR"><g transform="translate(164 236) scale(.88) rotate(-10)">${HAND}</g></g>
      ${txt('on', 16, 30, 'rub them together', 'start')}</svg>`,

    wipe: `<svg class="sc sc-wipe fade-b" viewBox="0 0 300 220"><g transform="translate(150 214)">${POINT}</g>
      <g transform="translate(140 64) rotate(-14)"><g class="swabm"><rect x="0" y="0" width="70" height="42" rx="9" fill="${PAPER}" ${line}/><path d="M12 13h46M12 23h46M12 33h30" stroke="${GOLD}" stroke-width="3" stroke-linecap="round"/></g></g>
      <g class="spark" fill="${GOLD}"><path class="s1" d="M98 52l3 9 9 3-9 3-3 9-3-9-9-3 9-3z"/><path class="s2" d="M222 40l2.5 7 7 2.5-7 2.5-2.5 7-2.5-7-7-2.5 7-2.5z"/><path class="s3" d="M104 112l2 6 6 2-6 2-2 6-2-6-6-2 6-2z"/></g>
      ${txt('on', 16, 30, 'side of the fingertip', 'start')}${txt('on', 16, 48, 'then let it dry', 'start')}</svg>`,

    lancet: `<svg class="sc sc-lancet fade-b" viewBox="0 0 300 220"><g transform="translate(150 214)">${POINT}</g><circle class="prick" cx="173" cy="88" r="4.5" fill="${RED}"/>
      <g class="burst" stroke="${GOLD}" stroke-width="3.5" stroke-linecap="round"><path d="M186 68l9-10M192 88h13M186 108l9 10"/><text class="lbl pop" x="200" y="50" stroke="none">click</text></g>
      <g transform="translate(180 72) rotate(-4)"><g class="lan"><rect x="0" y="0" width="78" height="32" rx="11" fill="${PAPER}" ${line}/><rect x="74" y="8" width="16" height="16" rx="4" fill="${GOLD}" ${line}/><path d="M18 11v10M28 11v10" stroke="${C}" stroke-width="2" opacity=".4" stroke-linecap="round"/><path d="M-6 16h7" stroke="${C}" stroke-width="3" stroke-linecap="round"/></g></g>
      ${txt('on', 16, 30, 'press firmly,', 'start')}${txt('on', 16, 48, 'on the side', 'start')}</svg>`,

    squeeze: `<svg class="sc sc-squeeze fade-t" viewBox="0 0 300 220"><g transform="translate(150 4) rotate(180)">${HAND}</g>
      <g class="chev" fill="none" stroke="${GOLD}" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"><path class="c1" d="M152 70l9 9 9-9"/><path class="c2" d="M152 98l9 9 9-9"/><path class="c3" d="M152 126l9 9 9-9"/></g>
      <path class="drop" d="M161 168c-9 12-12 19-12 24a12 12 0 0 0 24 0c0-5-3-12-12-24z" fill="${RED}"/>
      <g stroke="${C}" stroke-width="2.5" stroke-linecap="round" fill="none" opacity=".5"><path d="M238 50v92M230 132l8 10 8-10"/></g>
      ${txt('on', 248, 46, 'palm', 'start')}${txt('on', 248, 160, 'tip', 'start')}${txt('on', 60, 122, 'hand down,')}${txt('on', 60, 140, 'squeeze gently')}</svg>`,

    fill: `<svg class="sc sc-fill fade-t" viewBox="0 0 300 220"><rect x="48" y="122" width="204" height="92" rx="12" fill="${PAPER}" ${line}/><circle class="fillc" cx="150" cy="168" r="26" fill="${RED}"/><circle cx="150" cy="168" r="29" fill="none" stroke="${C}" stroke-width="2.5" stroke-dasharray="5 6"/><path class="chk" d="M136 168l10 10 20-22" fill="none" stroke="${PAPER}" stroke-width="5" stroke-linecap="round" stroke-linejoin="round" stroke-dasharray="60" stroke-dashoffset="60"/>
      <g transform="translate(150 -86) rotate(180)">${FINGER}</g><path class="fall" d="M150 80c-7 9-9 14-9 18a9 9 0 0 0 18 0c0-4-2-9-9-18z" fill="${RED}"/>
      ${txt('f1', 214, 173, '1 drop')}${txt('f2', 214, 173, '2 drops')}${txt('f3', 214, 173, 'full ✓')}${txt('on', 20, 86, 'touch the drop', 'start')}${txt('on', 20, 104, 'to the circle', 'start')}</svg>`,

    post: `<svg class="sc sc-post" viewBox="0 0 300 220"><g><rect x="232" y="64" width="54" height="150" rx="22" fill="${C}"/><rect x="243" y="94" width="32" height="7" rx="3.5" fill="#FBF3DE"/></g>
      <g class="env"><rect x="58" y="112" width="124" height="84" rx="9" fill="#F3E6C4" ${line}/><path class="flapb" d="M58 113l62-40 62 40" fill="#EADBB4" ${line}/><g class="crd"><rect x="80" y="40" width="80" height="56" rx="7" fill="${PAPER}" ${line}/><circle cx="120" cy="68" r="13" fill="${RED}"/></g><path d="M58 132l62 34 62-34v55a9 9 0 0 1-9 9H67a9 9 0 0 1-9-9z" fill="#F7EBCD" ${line}/><path class="flap" d="M58 113l62 40 62-40" fill="#EADBB4" ${line}/></g>
      <g class="dry" fill="none" stroke="${GOLD}" stroke-width="3" stroke-linecap="round"><path d="M100 30c-5-6 5-11 0-17"/><path d="M120 26c-5-6 5-11 0-17"/><path d="M140 30c-5-6 5-11 0-17"/></g>
      ${txt('p1', 52, 214, 'dry 10 min', 'start')}${txt('p2', 140, 214, 'seal')}${txt('p3', 200, 214, 'post')}</svg>`,
  };
})();
