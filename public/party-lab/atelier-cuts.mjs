// Motifs are evaluated in bind space. Edges, cuffs and seams follow the original skin weights.
import {runwayCuts} from './runway-cuts.mjs';
import {runway} from './runway.mjs';
import {nocturne} from './nocturne.mjs';
const designs = [
  ...nocturne,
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
      character: runway[id].character,
      label,
      slots: ['top', 'bottom', 'shoes','clip',...(runway[id].glasses?['glasses']:[])],
      names: { top, bottom, shoes, clip:runway[id].pin, glasses:runway[id].glasses },
      palette,
    },
  ]),
);
export const mantles=Object.fromEntries(Object.values(runway).filter(p=>p.coat).map(p=>[
  p.collection+'Mantle',{character:p.character,label:season[p.collection].label,slots:['top'],
    names:{top:p.coat},parent:p.collection,palette:season[p.collection].palette}
]));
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
  const parent=mantles[look.top]?.parent;
  if(parent){
    const n=runway[parent].design, wrist=[.53,.62,.52,.56,.57,.54,.61,.55,.52,.66,.59,.81,.55,.54,.56,.61,.77,.58,.54,.67,.63,.57,.73,.55,.69][n];
    const ease=[16,22,24,21,11,13,17,22,25,18,14,17,13,24,15,21,16,14,11,20,18,19,9,16,19][n]/1000;
    const [panel,trim,body]=season[parent].palette.split(' ').map(linear);
    const y='float y=q.y/'+scale.toFixed(2)+';';
    const seam=[
      'ax<.008||abs(y-.67-.33*ax)<.011','abs(y-.823+.65*ax)<.013||abs(y-.72+.45*ax)<.011',
      'ax<.019||abs(y-.89+1.05*ax)<.037','abs(y-.73+.33*q.x)<.029||ax<.01&&y>.75',
      'abs(ax-.28*(.918-y))<.014||abs(y-.655)<.018','abs(q.x+.03+.58*(y-.76))<.009||q.x>.039&&cos(y*97.)>.69',
      'abs(ax-.068)<.035&&abs(y-.72)<.027||ax<.008','abs(length(vec2(ax-.067,y-.777))-.026)<.009||y<.638',
      'cos(y*72.)>.68||abs(ax-.044)<.007','abs(y-.65)<.021||abs(y-.84+.85*q.x)<.009',
      'abs(y-.786-.65*ax)<.011||abs(y-.749-.65*ax)<.009','sin((ax+y)*79.)*sin((ax-y)*79.)>.68',
      'abs(y-.793+.76*q.x)<.011||abs(q.x-.045)<.006&&y<.76','ax<.016||cos(ax*112.)+cos(y*106.)>1.35',
      'abs(ax-.079+.23*(y-.622))<.009||cos(y*141.)>.6&&ax<.011',
      'abs(y-.726)<.021&&ax<.084||cos(ax*151.)>.12&&y>.8','y<.708+.102*abs(fract(ax*29.)-.5)',
      'abs(y-.741+.96*ax)<.024||abs(y-.81+.96*ax)<.017','abs(ax-.036)<.009&&y<.794||abs(y-.797)<.012',
      'cos(y*107.+2.4*sin(q.x*54.))>.34','abs(abs(y-.78)+ax*.81-.062)<.011||abs(y-.628)<.028',
      'abs(y-.717+.42*ax)<.02||sin(y*91.)>.28&&y>.798','abs(y-.79-.64*q.x+.024*cos(ax*76.))<.022',
      'abs(length(vec2(ax-.044,y-.807))-.055)<.011','abs(y-.686-.94*q.x)<.021||ax>.045&&y>.78'
    ][n];
    const block=['y>.82-.21*ax','y<.68+.19*ax','ax<.23*(y-.64)','q.x<-.034','ax>.084'][n%5];
    cuts.top={mask:()=>1,folds:true,
      ease:(x,h)=>ease*(.74+.47*Math.exp(-(((h/scale-(n%2?.68:.79))/.078)**2))),
      pattern:y+'vec3 fabric='+body+'; if('+block+')fabric='+panel+'; if('+seam+')fabric='+trim+';'};
    cuts.arms={mask:(x,h)=>h/scale-wrist,folds:true,
      ease:(x,h)=>ease*(.59+.47*Math.sin(Math.PI*Math.max(0,Math.min(1,(h/scale-wrist)/(.92-wrist))))),
      pattern:y+'vec3 fabric='+panel+'; if(edge<.044||y>.828)fabric='+body+'; if(abs(edge-.046)<.006)fabric='+trim+';'};
  }
  for (const [id, , , , , palette, wrist, hem, volume, chest, leg, foot] of designs) {
    if (![look.top, look.bottom, look.shoes].includes(id)) continue;
    const design = runway[id].design;
    const profile = (t, region) => {
      const u = Math.max(0,Math.min(1,t));
      switch((design+region)%6){
        case 0:return .55+u*.6;
        case 1:return 1.35-u*.83;
        case 2:return .54+.86*Math.sin(Math.PI*u);
        case 3:return .7+.58*Math.exp(-(((u-.25)/.22)**2));
        case 4:return .8+.33*Math.cos(u*6.28);
        default:return .75+.43*u*u;
      }
    };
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
        ease: (x, y) => design!=null ? volume*profile((y/scale-.58)/.31,0) : volume * (y / scale < 0.61 ? 0.55 : 1),
        folds: volume > 0.007,
        pattern: pattern(base, chest) + 'if(y<.593)fabric=' + dark + ';',
      };
      cuts.arms = {
        mask: (x, y) => y / scale - wrist,
        ease: (x,y) => design!=null ? volume*.83*profile((y/scale-wrist)/(.91-wrist),2) : id==='orbit'?.009+.024*Math.exp(-(((y/scale-.68)/.064)**2)):id==='lotus'?.012+.018*Math.max(0,1-(y/scale-wrist)*8):volume*.8,
        folds: true,
        pattern: pattern(base, 'edge<.026 || abs(edge-.04)<.004'),
      };
    }
    if (look.bottom === id) {
      cuts.bottom = {
        mask: (x, y) => y / scale - hem,
        ease: (x,y) => {
          const t=y/scale;
          if(design!=null)return volume*.78*profile((t-hem)/(.56-hem),4);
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
        ease: (x,y,z) => design!=null ? volume*.43*profile((z+.05)/.18,1) : volume * 0.38,
        pattern: pattern(base, foot) + 'if(q.y<.049)fabric=' + dark + '; if(abs(q.y-.05)<.003)fabric=' + trim + ';',
      };
  }
}
