// Motifs are evaluated in bind space. Edges, cuffs and seams follow the original skin weights.
import {runwayCuts} from './runway-cuts.mjs';
import {runway} from './runway.mjs';
const designs = [
  ...runwayCuts,
  [
    'poppy',
    'Gelincik',
    'Kruvaze bluz',
    'Keten kapri',
    'Mercan babet',
    'bc253e fbe2c1 332541',
    0.68,
    0.24,
    0.008,
    'abs(y-.80+.65*q.x)<.016 || abs(y-.66)<.022 || (q.x>.03 && length(vec2(q.x-.07,y-.75))<.021)',
    'abs(q.z)<.005 || abs(y-.505-.28*ax)<.006',
    'abs(q.z-.04)<.012',
  ],
  [
    'slalom',
    'Kutup Koşusu',
    'Buzul kayak montu',
    'Termal tayt',
    'Kar botu',
    '397eca bdfaff 12234c',
    0.53,
    0.105,
    0.019,
    'abs(y-.715-.57*ax)<.032 || abs(y-.786-.57*ax)<.009 || ax<.005',
    'abs(q.z)<.013 || abs(y-.27)<.024',
    'q.y>.08 || abs(q.z)<.016',
  ],
  [
    'opera',
    'Gece Operası',
    'Saten yaka ceket',
    'İnci çizgili pantolon',
    'Lake iskarpin',
    '20172c e6ae59 493055',
    0.56,
    0.115,
    0.005,
    'abs(ax-.34*(.94-y))<.013 || (abs(ax-.035)<.006 && cos(y*145.)>.7 && y<.77)',
    'abs(q.z)<.004 || abs(y-.535)<.011',
    'q.z>.095 || q.z<-.045',
  ],
  [
    'match',
    'Kort Kulübü',
    'Polo yaka forma',
    'Çift şerit şort',
    'Kort ayakkabısı',
    'f9eedb 238b74 16473a',
    0.77,
    0.37,
    0.009,
    'abs(y-.72)<.026 || abs(y-.675)<.006 || (y>.81 && ax<.018)',
    'abs(q.z)<.012 || abs(edge-.04)<.009',
    'abs(q.z+q.y-.113)<.008',
  ],
  [
    'orchid',
    'Düş Bahçesi',
    'Orkide örgü',
    'Yaprak desenli tayt',
    'Menekşe patik',
    '87479f ffc5d6 472470',
    0.61,
    0.14,
    0.013,
    'abs(y-.79-.026*cos(q.x*62.))<.013 || (y<.68 && sin(ax*120.)>.7)',
    'cos(y*66.+ax*40.)>.48 && abs(q.z)<.024',
    'cos(q.z*115.)>.25',
  ],
  [
    'rally',
    'Ralli 07',
    'Damalı yarış ceketi',
    'Dizlikli yarış pantolonu',
    'Pit botu',
    'd83e17 f5f3dc 222631',
    0.53,
    0.1,
    0.012,
    '(y>.68 && y<.79 && mod(floor(q.x*32.)+floor(y*32.),2.)<1.) || ax<.007',
    'abs(y-.30)<.034 && q.z>.02 || abs(q.z)<.008',
    'q.z<-.02 || q.y<.064',
  ],
  [
    'tundra',
    'Kuzey Yolu',
    'Jakarlı kazak',
    'Fitilli kadife',
    'Tarçın bot',
    '783625 f6cf83 42302b',
    0.55,
    0.1,
    0.016,
    'abs(abs(y-.765)+abs(fract(q.x*13.)-.5)*.13-.052)<.01 || abs(y-.675)<.006',
    'abs(y-.51)<.013 || abs(q.z)<.004',
    'abs(q.y-.088)<.009',
  ],
  [
    'pulse',
    'Frekans',
    'Devre baskılı tişört',
    'Modüler kargo',
    'Akım sneaker',
    '22263f 61f4ac 353758',
    0.73,
    0.29,
    0.014,
    'abs(y-.755-.08*clamp(1.-ax*19.,0.,1.))<.009 || (y>.81 && abs(ax-.106)<.007)',
    '(abs(y-.389)<.009 && ax>.094) || abs(q.z-.04)<.004',
    'abs(q.z+.76*q.y-.094)<.01',
  ],
  [
    'riviera',
    'Riviera',
    'Çizgili marin triko',
    'Kum rengi bermuda',
    'Güverte loafer',
    '142f60 fff5d2 bb885a',
    0.69,
    0.33,
    0.007,
    'y<.83 && sin(y*119.)>.12 || (q.x>.07 && y>.83 && y<.862)',
    'abs(y-.54)<.008 || abs(edge-.025)<.012',
    'q.y>.078 && q.z>.02',
  ],
  [
    'eclipse',
    'Tutulma',
    'Güneş mühürlü tunik',
    'Kuşaklı pantolon',
    'Bakır çizme',
    '14434a f4a548 0d2332',
    0.58,
    0.11,
    0.01,
    'abs(length(vec2(q.x,y-.776))-.064)<.011 || (ax<.005 && y<.717) || abs(y-.59)<.015',
    'abs(y-.52+.15*q.x)<.017 || (abs(q.z)<.009 && y<.28)',
    'abs(q.y-.08-.18*q.z)<.009',
  ],
];
export const season = Object.fromEntries(
  designs.map(([id, label, top, bottom, shoes, palette], i) => [
    id,
    {
      character: i % 10 < 5 ? 'gece' : 'golge',
      label,
      slots: ['top', 'bottom', 'shoes','clip'],
      names: { top, bottom, shoes, clip:runway[id].pin },
      palette,
    },
  ]),
);
const linear = (hex) =>
  'vec3(' +
  hex
    .match(/../g)
    .map((s) => (parseInt(s, 16) / 255) ** 2.2)
    .map((n) => n.toFixed(4))
    .join(',') +
  ')';
export function tailor(cuts, look, ch) {
  const scale = ch === 'gece' ? 1 : 1.19;
  for (const [id, , , , , palette, wrist, hem, volume, chest, leg, foot] of designs) {
    if (![look.top, look.bottom, look.shoes].includes(id)) continue;
    const [base, trim, dark] = palette.split(' ').map(linear);
    const pattern = (body, test) =>
      'float y=q.y/' +
      scale.toFixed(2) +
      '; vec3 fabric=' +
      body +
      '; if(' +
      test +
      ')fabric=' +
      trim +
      '; fabric*=.973+.027*cos(530.*q.x);';
    if (look.top === id) {
      cuts.top = {
        mask: () => 1,
        ease: (x, y) => volume * (y / scale < 0.61 ? 0.55 : 1),
        folds: volume > 0.007,
        pattern: pattern(base, chest) + 'if(y<.593)fabric=' + dark + ';',
      };
      cuts.arms = {
        mask: (x, y) => y / scale - wrist,
        ease: (x,y) => id==='orbit'?.009+.024*Math.exp(-(((y/scale-.68)/.064)**2)):id==='lotus'?.012+.018*Math.max(0,1-(y/scale-wrist)*8):volume*.8,
        folds: true,
        pattern: pattern(base, 'edge<.026 || abs(edge-.04)<.004'),
      };
    }
    if (look.bottom === id) {
      cuts.bottom = {
        mask: (x, y) => y / scale - hem,
        ease: (x,y) => {
          const t=y/scale;
          if(id==='lotus'||id==='dojo')return volume*(.55+1.25*Math.sin(Math.PI*Math.max(0,Math.min(1,(t-hem)/(.56-hem)))));
          if(id==='circuit')return volume*(.6+.7*Math.exp(-(((t-.42)/.065)**2)));
          if(id==='sprint'||id==='orbit')return .003;
          return volume*(t<.34?.55:.85);
        },
        folds: hem > 0.2,
        pattern: pattern(dark, leg) + 'if(edge<.012)fabric=' + base + ';',
      };
      if (ch === 'golge') cuts.legs = cuts.bottom;
    }
    if (look.shoes === id)
      cuts.shoes = {
        mask: () => 1,
        ease: () => volume * 0.38,
        pattern: pattern(base, foot) + 'if(q.y<.049)fabric=' + dark + '; if(abs(q.y-.05)<.003)fabric=' + trim + ';',
      };
  }
}
