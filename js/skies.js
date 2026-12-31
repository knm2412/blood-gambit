// Ready-made skies, light and weather. A map starts from one of these and changes what it likes.
export const MOON = [.42, .36, -.83, .105];
const R = { kind: 1, stars: 0, sun: [-.42, .84, .34], env: .9, space: 1, fall: 0, rays: 0 }, X = { kind: 1, zen: [.001, .001, .004], hor: [.003, .004, .010], stars: 1.7, sun: [-.60, .56, .50], light: 0xfff4e4, power: 4.6, env: 1.4, fog: [.003, .004, .009], thick: .0010, space: 1, fall: 0, rays: 0, mote: [.3, .3, .35], floor: [.12, .12, .13] };
export const SKY = {
  day: { kind: 0, pic: 1, tint: [.98, 1.0, 1.03], sun: [-.55, .66, .50], light: 0xfff0d0, power: 4.2, env: .65, fog: [.60, .68, .78], thick: .0040, mote: [.9, .9, .75], fall: 0, rays: .3 },
  noon: { pic: 1, kind: 0, tint: [.98, 1.0, 1.04], sun: [.42, .82, .38], light: 0xfff4de, power: 4.4, env: .72, fog: [.62, .71, .82], thick: .0036, mote: [1, 1, .9], fall: 0, rays: .3 },
  sunset: { pic: 0, kind: 0, tint: [1.08, .95, .92], sun: [-.80, .47, -.22], light: 0xffc27a, power: 4.2, env: .64, fog: [.62, .45, .40], thick: .0046, mote: [1.5, .9, .4], fall: 0, rays: 1 },
  dawn: { kind: 1, zen: [.20, .27, .52], hor: [1.0, .56, .42], sun: [.66, .42, .52], light: 0xffd2b4, power: 3.7, env: .8, fog: [.60, .44, .47], thick: .0062, mote: [1.4, 1.0, .8], fall: 0, rays: 0 },
  night: { kind: 1, zen: [.010, .019, .052], hor: [.07, .105, .19], stars: 1.3, planet: 2, at: MOON, sun: [-.58, .62, .50], light: 0xc2d2fc, power: 3.1, env: 1.0, fog: [.055, .078, .13], thick: .0058, mote: [.7, .8, 1.1], fall: 0, rays: 0, panel: [.5, .6, .9] },
  aurora: { kind: 1, zen: [.008, .022, .055], hor: [.045, .15, .17], stars: 1.4, aurora: 1.1, sun: [-.58, .62, .50], light: 0xc4ecee, power: 3.0, env: 1.0, fog: [.038, .095, .115], thick: .0062, mote: [.4, 1.5, 1.2], fall: .15, rays: 0, panel: [.2, .9, .7] },
  blood: { kind: 1, zen: [.040, .008, .016], hor: [.32, .060, .045], stars: .7, planet: 2, at: [.36, .34, -.87, .15], sun: [-.56, .60, .54], light: 0xffb6a0, power: 3.1, env: 1.0, fog: [.135, .036, .034], thick: .0070, mote: [2.2, .35, .2], fall: .3, rays: 0, panel: [1.3, .3, .2] },
  storm: { kind: 1, zen: [.034, .044, .060], hor: [.13, .16, .19], sun: [-.50, .74, .44], light: 0xc8d8ec, power: 2.9, env: 1.0, fog: [.095, .120, .145], thick: .0085, mote: [.7, .85, 1.05], fall: -9, rays: 0 },
  mist: { kind: 1, zen: [.40, .46, .52], hor: [.60, .64, .67], sun: [-.50, .66, .52], light: 0xfff0dc, power: 2.7, env: .8, fog: [.50, .54, .57], thick: .0150, mote: [.9, .95, 1], fall: .05, rays: 0 },
  snow: { pic: 1, kind: 0, tint: [.86, .96, 1.10], sun: [-.60, .52, .52], light: 0xeef4ff, power: 3.3, env: .8, fog: [.62, .70, .81], thick: .0088, mote: [1.1, 1.15, 1.3], fall: -1.1, rays: .2, grip: .7, cover: [.70, .77, .86, 1], pale: 1.2 },
  sand: { kind: 1, zen: [.46, .31, .17], hor: [.76, .52, .29], sun: [.56, .62, .46], light: 0xffd49c, power: 3.4, env: .8, fog: [.58, .40, .225], thick: .0125, mote: [1.1, .75, .4], fall: -.5, rays: 0, cover: [.52, .36, .19, .85] },
  ash: { kind: 1, zen: [.055, .045, .050], hor: [.30, .135, .085], sun: [.58, .56, .50], light: 0xffbe98, power: 3.3, env: .9, fog: [.150, .092, .075], thick: .0082, mote: [.75, .7, .68], fall: -.6, rays: 0, cover: [.085, .080, .082, .9] },
  wild: { pic: 1, kind: 0, tint: [.80, .97, .78], sun: [-.46, .74, .48], light: 0xfff0bc, power: 4.3, env: .66, fog: [.37, .47, .33], thick: .0080, mote: [1.2, 1.5, .5], fall: -.1, rays: .9, cover: [.075, .145, .028, .80] },
  gloom: { kind: 1, zen: [.10, .13, .17], hor: [.34, .37, .39], sun: [-.52, .66, .50], light: 0xe0e8f0, power: 3.0, env: .95, fog: [.25, .28, .31], thick: .0075, mote: [.7, .75, .8], fall: 0, rays: 0 },
  toxic: { kind: 1, zen: [.05, .085, .03], hor: [.30, .42, .10], sun: [-.52, .66, .50], light: 0xe4f4a8, power: 3.1, env: .9, fog: [.17, .24, .07], thick: .0088, mote: [1.1, 1.8, .3], fall: .3, rays: 0 },
  candy: { kind: 1, zen: [.34, .50, .92], hor: [1.02, .70, .84], sun: [.48, .72, .46], light: 0xfff0ea, power: 3.6, env: .8, fog: [.90, .66, .80], thick: .0044, mote: [1.6, 1.1, 1.4], fall: -.2, rays: 0 },
  violet: { kind: 1, zen: [.06, .025, .15], hor: [.42, .16, .46], stars: 1.0, sun: [-.55, .58, .54], light: 0xe2c6ff, power: 3.0, env: 1.0, fog: [.17, .075, .21], thick: .0066, mote: [1.4, .7, 1.9], fall: .2, rays: 0, panel: [1.0, .5, 1.5] },
  neon: { kind: 1, zen: [.012, .008, .032], hor: [.17, .055, .16], stars: .3, sun: [-.58, .62, .50], light: 0xb4b0ff, power: 2.3, env: 1.0, fog: [.075, .032, .095], thick: .0080, panel: [1.6, .3, 1.5], mote: [.6, .8, 1.5], fall: 0, rays: 0 },
  deep: { kind: 1, zen: [.03, .24, .36], hor: [.02, .15, .25], stars: 0, sun: [-.20, .94, .26], light: 0xbdf2ff, power: 3.4, env: .9, fog: [.02, .16, .25], thick: .0145, mote: [.6, 1.1, 1.2], fall: .5, rays: .9, grav: 9, space: 1 },
  space: X, mars: { kind: 1, zen: [.30, .19, .14], hor: [.70, .42, .27], sun: [.56, .52, .50], light: 0xffe0c4, power: 4.2, env: .8, fog: [.56, .32, .20], thick: .0052, mote: [.9, .5, .3], fall: 0, rays: 0, grav: 10 },
  // Indoors and underground.
  warm: { ...R, zen: [.14, .09, .055], hor: [.24, .15, .085], light: 0xffdcaa, power: 3.3, fog: [.115, .072, .042], thick: .0050, panel: [2.5, 1.6, .8], mote: [1.3, .95, .5] },
  bright: { ...R, zen: [.44, .48, .54], hor: [.46, .46, .45], light: 0xfff2dc, power: 3.6, fog: [.44, .47, .50], thick: .0016, panel: [2.2, 2.2, 2.2], mote: [.5, .5, .45] },
  cool: { ...R, zen: [.17, .21, .27], hor: [.25, .30, .36], light: 0xe8f2ff, power: 3.0, fog: [.12, .155, .19], thick: .0050, panel: [1.6, 1.9, 2.3], mote: [.5, .6, .75] },
  murk: { ...R, zen: [.055, .06, .07], hor: [.11, .115, .125], light: 0xdce4f0, power: 2.8, fog: [.055, .060, .070], thick: .0070, panel: [1.0, 1.1, 1.3], mote: [.5, .55, .6] },
  club: { ...R, zen: [.05, .025, .11], hor: [.12, .045, .20], light: 0xc8b8ff, power: 2.5, fog: [.045, .020, .085], thick: .0050, panel: [1.8, .3, 1.6], mote: [.8, .6, 1.6] },
  icy: { ...R, zen: [.16, .34, .48], hor: [.20, .44, .60], light: 0xe0f4ff, power: 3.0, fog: [.11, .27, .38], thick: .0075, panel: [.8, 1.6, 2.2], mote: [.9, 1.2, 1.4], fall: -.3 },
  magma: { ...R, zen: [.07, .025, .015], hor: [.22, .065, .025], light: 0xffcdb0, power: 3.2, fog: [.10, .036, .022], thick: .0062, panel: [2.4, .6, .1], mote: [4, .9, .12], fall: .9 },
};
// maker(list) gives plan(name, sky, changes, build): build(k) gets the box of parts from kit.js.
export const maker = list => (name, sky, o, build) => { if (!SKY[sky]) throw Error('no sky ' + sky); list.push({ floor: [.15, .145, .13], ...SKY[sky], ...o, name, build }); };
// more(list) gives more(name, changes, build): adds to a place already in the list, after its own parts.
export const more = list => (name, o, build) => { const m = list.find(q => q.name === name), was = m.build; Object.assign(m, o); if (build) m.build = k => { was(k); build(k); }; };
