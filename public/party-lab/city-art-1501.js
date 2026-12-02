/* KEKIP City Premium integration 10 – release diagnostics and recovery; compatible with city.html 15.2.
   Art only: world coordinates, collision, game/account systems remain untouched. */
(function(root){'use strict';
const records=new Map(),sources=new Map(),queue=[],tiles=new Map();let active=0,installed=false;const RELEASE="18.0.2.5";
const base='city-art/';const path=(category,id)=>base+category+'/'+id+'.webp';

const facadeBuildings=['house-blue','house-red','shop','games','cafe','atelier','library','townhall'];
const facadeDirections=['south','east','north','west'];
let facadeManifest=null,facadeState='not-requested';
function validateFacadeManifest(data){
 if(!data||data.schema!==1||data.version!=='16.0.6'||!data.assets||Object.keys(data.assets).length!==32)return null;
 const result={};
 for(const building of facadeBuildings)for(const facing of facadeDirections){
  const key=building+'-'+facing,m=data.assets[key];
  if(!m||!Number.isInteger(m.width)||!Number.isInteger(m.height)||m.width<64||m.width>2048||m.height<64||m.height>2048||!Number.isFinite(m.anchorX)||m.anchorX<.35||m.anchorX>.65||!Number.isFinite(m.groundRatio)||m.groundRatio<.15||m.groundRatio>.35||!/^([0-9a-f]{64})$/.test(m.sha256))return null;
  result[key]={width:m.width,height:m.height,anchorX:m.anchorX,groundRatio:m.groundRatio};
 }return result;
}
function setFacadeManifest(data,world){const valid=validateFacadeManifest(data);if(!valid)return false;facadeManifest=valid;facadeState='available';if(world)bindWorld(world);return true;}
async function requestFacades(){if(facadeState!=='not-requested'||typeof root.fetch!=='function')return;facadeState='checking';try{const res=await root.fetch(base+'buildings/facades/manifest.json',{cache:'no-cache',credentials:'same-origin'});if(!res.ok){facadeState='missing';return;}const data=await res.json();if(!setFacadeManifest(data,root.KekipCity))facadeState='invalid';}catch(_){facadeState='unavailable';}}

/* 17.0.1: measured alpha bounds from the original 32 verified facade WebPs.
   Ground width is estimated from lower 30% of the sprite at alpha >=96.
   Preserve native aspect ratios: never squash a facade to fit its lot. */
const facadeMeasurements=Object.freeze({"house-blue-south":[0.4991,0.969,0.9855],"house-blue-east":[0.5,0.971,0.9863],"house-blue-north":[0.5,0.8869,0.9842],"house-blue-west":[0.5,0.8812,0.9843],"house-red-south":[0.4991,0.9982,0.9984],"house-red-east":[0.5,0.9964,0.9983],"house-red-north":[0.5,0.91,0.9983],"house-red-west":[0.5048,0.9135,1],"shop-south":[0.5,0.981,0.9914],"shop-east":[0.501,0.9828,0.9931],"shop-north":[0.4913,0.9671,0.9911],"shop-west":[0.5068,0.9669,0.993],"games-east":[0.5,1,1],"games-south":[0.5,1,1],"games-north":[0.5,1,1],"games-west":[0.5,1,1],"cafe-east":[0.5026,0.9702,0.9874],"cafe-south":[0.4923,0.9605,0.9874],"cafe-north":[0.5162,0.9423,0.9894],"cafe-west":[0.4964,0.968,0.9878],"atelier-east":[0.509,0.9656,0.991],"atelier-south":[0.4902,0.9672,0.991],"atelier-north":[0.5,0.9862,0.9913],"atelier-west":[0.4991,0.9846,0.993],"library-south":[0.4924,0.9475,0.9908],"library-east":[0.5076,0.9475,0.9926],"library-north":[0.4966,0.9287,0.991],"library-west":[0.5051,0.9287,0.991],"townhall-east":[0.5,0.9963,1],"townhall-south":[0.4991,0.9981,0.9983],"townhall-north":[0.501,0.9981,0.9983],"townhall-west":[0.5,1,0.9983]});
const architectureProfiles=Object.freeze({"shop":[0.96,"commercial"],"games":[0.98,"entertainment"],"atelier":[0.92,"workshop"],"library":[0.96,"culture"],"cafe":[0.88,"cafe"],"townhall":[0.98,"landmark"],"house1":[0.9,"residential"],"house2":[0.94,"residential"],"house3":[0.86,"residential"],"house4":[0.92,"residential"],"house5":[0.88,"residential"],"house6":[0.94,"residential"],"house7":[0.87,"residential"],"house8":[0.91,"residential"]});
function architectureFit(o,key,meta){
 const values=facadeMeasurements[key];if(!values)return null;
 const [anchorX,baseSpan,bottom]=values;
 const [fill,category]=architectureProfiles[o.id]||[.9,'residential'];
 const plotWidth=48*(o.w+o.h),baseWidth=plotWidth*fill;
 const width=Math.min(plotWidth*1.07,baseWidth/baseSpan);
 const groundWidth=width*baseSpan,height=width*meta.height/meta.width;
 const anchorY=bottom-groundWidth*.25/height;
 if(!Number.isFinite(anchorY)||anchorY<.5||anchorY>1)return null;
 return {width,anchorX,anchorY,ratio:meta.height/meta.width,groundWidth,groundBottom:bottom,category};
}


// 18.0.2.1: independently authored vector storefronts with exact plot anchors.
const premiumShopMeta={"south":{"lights":[{"kind":"window","poly":[[0.55,0.81],[0.61,0.78],[0.61,0.86],[0.55,0.89]]},{"kind":"window","poly":[[0.64,0.76],[0.7,0.73],[0.7,0.81],[0.64,0.84]]},{"kind":"window","poly":[[0.73,0.72],[0.8,0.69],[0.8,0.76],[0.73,0.79]]},{"kind":"window","poly":[[0.83,0.67],[0.89,0.64],[0.89,0.72],[0.83,0.75]]},{"kind":"window","poly":[[0.14,0.63],[0.26,0.69],[0.26,0.77],[0.14,0.71]]},{"kind":"window","poly":[[0.37,0.75],[0.48,0.8],[0.48,0.88],[0.37,0.83]]},{"kind":"door","poly":[[0.28,0.7],[0.34,0.73],[0.34,0.81],[0.28,0.78]]},{"kind":"lamp","poly":[[0.25,0.7],[0.25,0.71],[0.25,0.72],[0.25,0.71]]},{"kind":"lamp","poly":[[0.37,0.76],[0.38,0.77],[0.38,0.78],[0.37,0.77]]}],"awnings":[{"side":"south","anchor":[0.31,0.7],"width":0.3802083333333333}]},"east":{"lights":[{"kind":"window","poly":[[0.58,0.8],[0.66,0.76],[0.66,0.84],[0.58,0.88]]},{"kind":"window","poly":[[0.78,0.7],[0.86,0.66],[0.86,0.74],[0.78,0.78]]},{"kind":"door","poly":[[0.69,0.75],[0.75,0.72],[0.75,0.8],[0.69,0.83]]},{"kind":"lamp","poly":[[0.65,0.78],[0.66,0.78],[0.66,0.79],[0.65,0.79]]},{"kind":"lamp","poly":[[0.78,0.72],[0.79,0.72],[0.79,0.73],[0.78,0.73]]},{"kind":"window","poly":[[0.12,0.61],[0.18,0.64],[0.18,0.72],[0.12,0.69]]},{"kind":"window","poly":[[0.23,0.67],[0.29,0.7],[0.29,0.78],[0.23,0.74]]},{"kind":"window","poly":[[0.34,0.72],[0.4,0.75],[0.4,0.83],[0.34,0.8]]},{"kind":"window","poly":[[0.44,0.78],[0.51,0.81],[0.51,0.88],[0.44,0.85]]}],"awnings":[{"side":"east","anchor":[0.72,0.72],"width":0.3177083333333333}]},"north":{"lights":[{"kind":"window","poly":[[0.55,0.81],[0.61,0.78],[0.61,0.86],[0.55,0.89]]},{"kind":"window","poly":[[0.64,0.76],[0.7,0.73],[0.7,0.81],[0.64,0.84]]},{"kind":"window","poly":[[0.73,0.72],[0.8,0.69],[0.8,0.76],[0.73,0.79]]},{"kind":"window","poly":[[0.83,0.67],[0.89,0.64],[0.89,0.72],[0.83,0.75]]},{"kind":"window","poly":[[0.14,0.63],[0.19,0.66],[0.19,0.73],[0.14,0.71]]},{"kind":"window","poly":[[0.29,0.7],[0.34,0.73],[0.34,0.81],[0.29,0.78]]},{"kind":"window","poly":[[0.43,0.78],[0.48,0.8],[0.48,0.88],[0.43,0.85]]}],"awnings":[]},"west":{"lights":[{"kind":"window","poly":[[0.57,0.81],[0.62,0.78],[0.62,0.86],[0.57,0.88]]},{"kind":"window","poly":[[0.69,0.74],[0.74,0.72],[0.74,0.8],[0.69,0.82]]},{"kind":"window","poly":[[0.82,0.68],[0.87,0.66],[0.87,0.73],[0.82,0.76]]},{"kind":"window","poly":[[0.12,0.61],[0.18,0.64],[0.18,0.72],[0.12,0.69]]},{"kind":"window","poly":[[0.23,0.67],[0.29,0.7],[0.29,0.78],[0.23,0.74]]},{"kind":"window","poly":[[0.34,0.72],[0.4,0.75],[0.4,0.83],[0.34,0.8]]},{"kind":"window","poly":[[0.44,0.78],[0.51,0.81],[0.51,0.88],[0.44,0.85]]}],"awnings":[]}};
const premiumGamesMeta={"south":{"lights":[{"kind":"window","color":"255,204,155","poly":[[0.576,0.774],[0.634,0.744],[0.634,0.817],[0.576,0.847]]},{"kind":"window","color":"255,204,155","poly":[[0.666,0.727],[0.724,0.697],[0.724,0.77],[0.666,0.8]]},{"kind":"window","color":"255,204,155","poly":[[0.756,0.68],[0.814,0.65],[0.814,0.723],[0.756,0.753]]},{"kind":"window","color":"255,204,155","poly":[[0.846,0.633],[0.904,0.604],[0.904,0.676],[0.846,0.706]]},{"kind":"neon","color":"150,173,246","poly":[[0.628,0.71],[0.69,0.679],[0.69,0.681],[0.628,0.713]]},{"kind":"neon","color":"150,173,246","poly":[[0.708,0.669],[0.769,0.637],[0.769,0.64],[0.708,0.672]]},{"kind":"neon","color":"150,173,246","poly":[[0.787,0.628],[0.848,0.596],[0.848,0.599],[0.787,0.631]]},{"kind":"door","color":"165,230,255","poly":[[0.271,0.676],[0.313,0.698],[0.313,0.78],[0.271,0.758]]},{"kind":"door","color":"165,230,255","poly":[[0.328,0.706],[0.369,0.727],[0.369,0.809],[0.328,0.788]]},{"kind":"window","color":"255,204,155","poly":[[0.124,0.601],[0.228,0.655],[0.228,0.707],[0.124,0.653]]},{"kind":"neon","color":"126,207,250","poly":[[0.126,0.545],[0.225,0.596],[0.225,0.599],[0.126,0.548]]},{"kind":"window","color":"255,204,155","poly":[[0.413,0.751],[0.516,0.805],[0.516,0.857],[0.413,0.803]]},{"kind":"neon","color":"126,207,250","poly":[[0.415,0.695],[0.514,0.747],[0.514,0.749],[0.415,0.698]]},{"kind":"neon","color":"177,130,255","poly":[[0.21,0.56],[0.43,0.674],[0.43,0.677],[0.21,0.563]]},{"kind":"neon","color":"105,224,232","poly":[[0.21,0.598],[0.43,0.712],[0.43,0.715],[0.21,0.6]]},{"kind":"neon","color":"179,126,255","poly":[[0.239,0.623],[0.243,0.625],[0.243,0.737],[0.239,0.735]]},{"kind":"neon","color":"179,126,255","poly":[[0.399,0.706],[0.403,0.708],[0.403,0.82],[0.399,0.818]]},{"kind":"marquee","color":"194,150,255","poly":[[0.254,0.64],[0.26,0.643],[0.26,0.647],[0.254,0.644]]},{"kind":"marquee","color":"106,226,239","poly":[[0.269,0.648],[0.275,0.651],[0.275,0.655],[0.269,0.652]]},{"kind":"marquee","color":"194,150,255","poly":[[0.284,0.656],[0.29,0.659],[0.29,0.663],[0.284,0.66]]},{"kind":"marquee","color":"106,226,239","poly":[[0.299,0.663],[0.305,0.667],[0.305,0.671],[0.299,0.667]]},{"kind":"marquee","color":"194,150,255","poly":[[0.314,0.671],[0.32,0.674],[0.32,0.678],[0.314,0.675]]},{"kind":"marquee","color":"106,226,239","poly":[[0.329,0.679],[0.335,0.682],[0.335,0.686],[0.329,0.683]]},{"kind":"marquee","color":"194,150,255","poly":[[0.344,0.687],[0.35,0.69],[0.35,0.694],[0.344,0.691]]},{"kind":"marquee","color":"106,226,239","poly":[[0.359,0.695],[0.365,0.698],[0.365,0.702],[0.359,0.699]]},{"kind":"marquee","color":"194,150,255","poly":[[0.374,0.702],[0.38,0.706],[0.38,0.71],[0.374,0.706]]},{"kind":"window","color":"185,215,248","poly":[[0.33,0.455],[0.356,0.468],[0.356,0.445],[0.33,0.431]]},{"kind":"window","color":"185,215,248","poly":[[0.367,0.474],[0.393,0.488],[0.393,0.464],[0.367,0.451]]},{"kind":"window","color":"185,215,248","poly":[[0.405,0.494],[0.43,0.507],[0.43,0.484],[0.405,0.47]]},{"kind":"window","color":"185,215,248","poly":[[0.442,0.513],[0.468,0.526],[0.468,0.503],[0.442,0.49]]},{"kind":"window","color":"185,215,248","poly":[[0.479,0.532],[0.505,0.546],[0.505,0.522],[0.479,0.509]]},{"kind":"neon","color":"171,133,255","poly":[[0.205,0.663],[0.366,0.747],[0.366,0.751],[0.205,0.667]]}],"flags":[{"side":"south","anchor":[0.32,0.616],"length":0.2375}]},"east":{"lights":[{"kind":"door","color":"165,230,255","poly":[[0.691,0.758],[0.733,0.737],[0.733,0.819],[0.691,0.84]]},{"kind":"door","color":"165,230,255","poly":[[0.748,0.729],[0.789,0.708],[0.789,0.79],[0.748,0.811]]},{"kind":"window","color":"255,204,155","poly":[[0.604,0.805],[0.648,0.783],[0.648,0.835],[0.604,0.857]]},{"kind":"neon","color":"126,207,250","poly":[[0.606,0.747],[0.645,0.727],[0.645,0.729],[0.606,0.749]]},{"kind":"window","color":"255,204,155","poly":[[0.833,0.686],[0.876,0.663],[0.876,0.715],[0.833,0.738]]},{"kind":"neon","color":"126,207,250","poly":[[0.835,0.628],[0.874,0.607],[0.874,0.61],[0.835,0.63]]},{"kind":"neon","color":"177,130,255","poly":[[0.63,0.706],[0.85,0.591],[0.85,0.594],[0.63,0.708]]},{"kind":"neon","color":"105,224,232","poly":[[0.63,0.743],[0.85,0.629],[0.85,0.632],[0.63,0.746]]},{"kind":"neon","color":"179,126,255","poly":[[0.659,0.739],[0.663,0.737],[0.663,0.849],[0.659,0.851]]},{"kind":"neon","color":"179,126,255","poly":[[0.819,0.656],[0.823,0.654],[0.823,0.766],[0.819,0.768]]},{"kind":"marquee","color":"194,150,255","poly":[[0.674,0.74],[0.68,0.737],[0.68,0.741],[0.674,0.744]]},{"kind":"marquee","color":"106,226,239","poly":[[0.689,0.732],[0.695,0.729],[0.695,0.733],[0.689,0.736]]},{"kind":"marquee","color":"194,150,255","poly":[[0.704,0.725],[0.71,0.721],[0.71,0.725],[0.704,0.729]]},{"kind":"marquee","color":"106,226,239","poly":[[0.719,0.717],[0.725,0.714],[0.725,0.717],[0.719,0.721]]},{"kind":"marquee","color":"194,150,255","poly":[[0.734,0.709],[0.74,0.706],[0.74,0.71],[0.734,0.713]]},{"kind":"marquee","color":"106,226,239","poly":[[0.749,0.701],[0.755,0.698],[0.755,0.702],[0.749,0.705]]},{"kind":"marquee","color":"194,150,255","poly":[[0.764,0.693],[0.77,0.69],[0.77,0.694],[0.764,0.697]]},{"kind":"marquee","color":"106,226,239","poly":[[0.779,0.686],[0.785,0.682],[0.785,0.686],[0.779,0.689]]},{"kind":"marquee","color":"194,150,255","poly":[[0.794,0.678],[0.8,0.674],[0.8,0.678],[0.794,0.682]]},{"kind":"window","color":"255,204,155","poly":[[0.111,0.549],[0.169,0.579],[0.169,0.652],[0.111,0.622]]},{"kind":"window","color":"255,204,155","poly":[[0.231,0.611],[0.289,0.641],[0.289,0.714],[0.231,0.684]]},{"kind":"window","color":"255,204,155","poly":[[0.351,0.674],[0.409,0.704],[0.409,0.777],[0.351,0.747]]},{"kind":"window","color":"255,204,155","poly":[[0.471,0.736],[0.529,0.766],[0.529,0.839],[0.471,0.809]]},{"kind":"neon","color":"150,173,246","poly":[[0.171,0.544],[0.253,0.586],[0.253,0.589],[0.171,0.546]]},{"kind":"neon","color":"150,173,246","poly":[[0.277,0.599],[0.358,0.641],[0.358,0.644],[0.277,0.601]]},{"kind":"neon","color":"150,173,246","poly":[[0.382,0.654],[0.464,0.696],[0.464,0.699],[0.382,0.656]]},{"kind":"window","color":"185,215,248","poly":[[0.33,0.455],[0.356,0.468],[0.356,0.445],[0.33,0.431]]},{"kind":"window","color":"185,215,248","poly":[[0.367,0.474],[0.393,0.488],[0.393,0.464],[0.367,0.451]]},{"kind":"window","color":"185,215,248","poly":[[0.405,0.494],[0.43,0.507],[0.43,0.484],[0.405,0.47]]},{"kind":"window","color":"185,215,248","poly":[[0.442,0.513],[0.468,0.526],[0.468,0.503],[0.442,0.49]]},{"kind":"window","color":"185,215,248","poly":[[0.479,0.532],[0.505,0.546],[0.505,0.522],[0.479,0.509]]},{"kind":"neon","color":"171,133,255","poly":[[0.694,0.778],[0.855,0.695],[0.855,0.699],[0.694,0.782]]}],"flags":[{"side":"east","anchor":[0.74,0.647],"length":0.2375}]},"north":{"lights":[{"kind":"window","color":"255,204,155","poly":[[0.576,0.774],[0.634,0.744],[0.634,0.817],[0.576,0.847]]},{"kind":"window","color":"255,204,155","poly":[[0.666,0.727],[0.724,0.697],[0.724,0.77],[0.666,0.8]]},{"kind":"window","color":"255,204,155","poly":[[0.756,0.68],[0.814,0.65],[0.814,0.723],[0.756,0.753]]},{"kind":"window","color":"255,204,155","poly":[[0.846,0.633],[0.904,0.604],[0.904,0.676],[0.846,0.706]]},{"kind":"neon","color":"150,173,246","poly":[[0.628,0.71],[0.69,0.679],[0.69,0.681],[0.628,0.713]]},{"kind":"neon","color":"150,173,246","poly":[[0.708,0.669],[0.769,0.637],[0.769,0.64],[0.708,0.672]]},{"kind":"neon","color":"150,173,246","poly":[[0.787,0.628],[0.848,0.596],[0.848,0.599],[0.787,0.631]]},{"kind":"window","color":"255,204,155","poly":[[0.136,0.562],[0.184,0.587],[0.184,0.66],[0.136,0.634]]},{"kind":"window","color":"255,204,155","poly":[[0.296,0.645],[0.344,0.67],[0.344,0.743],[0.296,0.718]]},{"kind":"window","color":"255,204,155","poly":[[0.456,0.728],[0.504,0.754],[0.504,0.826],[0.456,0.801]]},{"kind":"window","color":"185,215,248","poly":[[0.33,0.455],[0.356,0.468],[0.356,0.445],[0.33,0.431]]},{"kind":"window","color":"185,215,248","poly":[[0.367,0.474],[0.393,0.488],[0.393,0.464],[0.367,0.451]]},{"kind":"window","color":"185,215,248","poly":[[0.405,0.494],[0.43,0.507],[0.43,0.484],[0.405,0.47]]},{"kind":"window","color":"185,215,248","poly":[[0.442,0.513],[0.468,0.526],[0.468,0.503],[0.442,0.49]]},{"kind":"window","color":"185,215,248","poly":[[0.479,0.532],[0.505,0.546],[0.505,0.522],[0.479,0.509]]}],"flags":[]},"west":{"lights":[{"kind":"window","color":"255,204,155","poly":[[0.596,0.764],[0.644,0.739],[0.644,0.812],[0.596,0.837]]},{"kind":"window","color":"255,204,155","poly":[[0.716,0.701],[0.764,0.676],[0.764,0.749],[0.716,0.774]]},{"kind":"window","color":"255,204,155","poly":[[0.836,0.639],[0.884,0.614],[0.884,0.687],[0.836,0.712]]},{"kind":"window","color":"255,204,155","poly":[[0.111,0.549],[0.169,0.579],[0.169,0.652],[0.111,0.622]]},{"kind":"window","color":"255,204,155","poly":[[0.231,0.611],[0.289,0.641],[0.289,0.714],[0.231,0.684]]},{"kind":"window","color":"255,204,155","poly":[[0.351,0.674],[0.409,0.704],[0.409,0.777],[0.351,0.747]]},{"kind":"window","color":"255,204,155","poly":[[0.471,0.736],[0.529,0.766],[0.529,0.839],[0.471,0.809]]},{"kind":"neon","color":"150,173,246","poly":[[0.171,0.544],[0.253,0.586],[0.253,0.589],[0.171,0.546]]},{"kind":"neon","color":"150,173,246","poly":[[0.277,0.599],[0.358,0.641],[0.358,0.644],[0.277,0.601]]},{"kind":"neon","color":"150,173,246","poly":[[0.382,0.654],[0.464,0.696],[0.464,0.699],[0.382,0.656]]},{"kind":"window","color":"185,215,248","poly":[[0.33,0.455],[0.356,0.468],[0.356,0.445],[0.33,0.431]]},{"kind":"window","color":"185,215,248","poly":[[0.367,0.474],[0.393,0.488],[0.393,0.464],[0.367,0.451]]},{"kind":"window","color":"185,215,248","poly":[[0.405,0.494],[0.43,0.507],[0.43,0.484],[0.405,0.47]]},{"kind":"window","color":"185,215,248","poly":[[0.442,0.513],[0.468,0.526],[0.468,0.503],[0.442,0.49]]},{"kind":"window","color":"185,215,248","poly":[[0.479,0.532],[0.505,0.546],[0.505,0.522],[0.479,0.509]]}],"flags":[]}};
const premiumCafeMeta={"south":{"lights":[{"kind":"window","color":"255,214,151","poly":[[0.544,0.807],[0.609,0.774],[0.609,0.819],[0.544,0.851]]},{"kind":"window","color":"255,214,151","poly":[[0.655,0.751],[0.72,0.718],[0.72,0.763],[0.655,0.796]]},{"kind":"window","color":"255,214,151","poly":[[0.766,0.696],[0.831,0.663],[0.831,0.708],[0.766,0.74]]},{"kind":"window","color":"255,214,151","poly":[[0.167,0.667],[0.259,0.713],[0.259,0.756],[0.167,0.71]]},{"kind":"window","color":"255,214,151","poly":[[0.366,0.766],[0.458,0.812],[0.458,0.855],[0.366,0.809]]},{"kind":"door","color":"255,215,155","poly":[[0.3,0.742],[0.325,0.755],[0.325,0.783],[0.3,0.77]]},{"kind":"lamp","color":"255,206,124","poly":[[0.197,0.619],[0.206,0.623],[0.206,0.634],[0.197,0.63]]},{"kind":"lamp","color":"255,206,124","poly":[[0.419,0.73],[0.428,0.734],[0.428,0.745],[0.419,0.741]]}],"canopies":[{"a":[0.142,0.652],"b":[0.166,0.664],"color":"#7d9d87"},{"a":[0.166,0.664],"b":[0.191,0.676],"color":"#f3dec3"},{"a":[0.191,0.676],"b":[0.215,0.689],"color":"#7d9d87"},{"a":[0.215,0.689],"b":[0.239,0.701],"color":"#f3dec3"},{"a":[0.239,0.701],"b":[0.263,0.713],"color":"#7d9d87"},{"a":[0.263,0.713],"b":[0.288,0.725],"color":"#f3dec3"},{"a":[0.288,0.725],"b":[0.312,0.737],"color":"#7d9d87"},{"a":[0.312,0.737],"b":[0.336,0.749],"color":"#f3dec3"},{"a":[0.336,0.749],"b":[0.361,0.761],"color":"#7d9d87"},{"a":[0.361,0.761],"b":[0.385,0.773],"color":"#f3dec3"},{"a":[0.385,0.773],"b":[0.409,0.786],"color":"#7d9d87"},{"a":[0.409,0.786],"b":[0.433,0.798],"color":"#f3dec3"}],"chimney":[0.56,0.422]},"east":{"lights":[{"kind":"window","color":"255,214,151","poly":[[0.542,0.812],[0.634,0.766],[0.634,0.809],[0.542,0.855]]},{"kind":"window","color":"255,214,151","poly":[[0.741,0.713],[0.833,0.667],[0.833,0.71],[0.741,0.756]]},{"kind":"door","color":"255,215,155","poly":[[0.675,0.755],[0.7,0.742],[0.7,0.77],[0.675,0.783]]},{"kind":"lamp","color":"255,206,124","poly":[[0.572,0.734],[0.581,0.73],[0.581,0.741],[0.572,0.745]]},{"kind":"lamp","color":"255,206,124","poly":[[0.794,0.623],[0.803,0.619],[0.803,0.63],[0.794,0.634]]},{"kind":"window","color":"255,214,151","poly":[[0.169,0.663],[0.234,0.696],[0.234,0.74],[0.169,0.708]]},{"kind":"window","color":"255,214,151","poly":[[0.28,0.718],[0.345,0.751],[0.345,0.796],[0.28,0.763]]},{"kind":"window","color":"255,214,151","poly":[[0.391,0.774],[0.456,0.807],[0.456,0.851],[0.391,0.819]]}],"canopies":[{"a":[0.567,0.798],"b":[0.591,0.786],"color":"#7d9d87"},{"a":[0.591,0.786],"b":[0.615,0.773],"color":"#f3dec3"},{"a":[0.615,0.773],"b":[0.64,0.761],"color":"#7d9d87"},{"a":[0.64,0.761],"b":[0.664,0.749],"color":"#f3dec3"},{"a":[0.664,0.749],"b":[0.688,0.737],"color":"#7d9d87"},{"a":[0.688,0.737],"b":[0.712,0.725],"color":"#f3dec3"},{"a":[0.712,0.725],"b":[0.737,0.713],"color":"#7d9d87"},{"a":[0.737,0.713],"b":[0.761,0.701],"color":"#f3dec3"},{"a":[0.761,0.701],"b":[0.785,0.689],"color":"#7d9d87"},{"a":[0.785,0.689],"b":[0.809,0.676],"color":"#f3dec3"},{"a":[0.809,0.676],"b":[0.834,0.664],"color":"#7d9d87"},{"a":[0.834,0.664],"b":[0.858,0.652],"color":"#f3dec3"}],"chimney":[0.56,0.422]},"north":{"lights":[{"kind":"window","color":"255,214,151","poly":[[0.544,0.807],[0.609,0.774],[0.609,0.819],[0.544,0.851]]},{"kind":"window","color":"255,214,151","poly":[[0.655,0.751],[0.72,0.718],[0.72,0.763],[0.655,0.796]]},{"kind":"window","color":"255,214,151","poly":[[0.766,0.696],[0.831,0.663],[0.831,0.708],[0.766,0.74]]},{"kind":"window","color":"255,214,151","poly":[[0.164,0.665],[0.297,0.731],[0.297,0.775],[0.164,0.708]]},{"kind":"window","color":"255,214,151","poly":[[0.328,0.747],[0.461,0.813],[0.461,0.857],[0.328,0.791]]},{"kind":"lamp","color":"255,206,124","poly":[[0.197,0.619],[0.206,0.623],[0.206,0.634],[0.197,0.63]]},{"kind":"lamp","color":"255,206,124","poly":[[0.419,0.73],[0.428,0.734],[0.428,0.745],[0.419,0.741]]}],"canopies":[{"a":[0.142,0.652],"b":[0.166,0.664],"color":"#7d9d87"},{"a":[0.166,0.664],"b":[0.191,0.676],"color":"#f3dec3"},{"a":[0.191,0.676],"b":[0.215,0.689],"color":"#7d9d87"},{"a":[0.215,0.689],"b":[0.239,0.701],"color":"#f3dec3"},{"a":[0.239,0.701],"b":[0.263,0.713],"color":"#7d9d87"},{"a":[0.263,0.713],"b":[0.288,0.725],"color":"#f3dec3"},{"a":[0.288,0.725],"b":[0.312,0.737],"color":"#7d9d87"},{"a":[0.312,0.737],"b":[0.336,0.749],"color":"#f3dec3"},{"a":[0.336,0.749],"b":[0.361,0.761],"color":"#7d9d87"},{"a":[0.361,0.761],"b":[0.385,0.773],"color":"#f3dec3"},{"a":[0.385,0.773],"b":[0.409,0.786],"color":"#7d9d87"},{"a":[0.409,0.786],"b":[0.433,0.798],"color":"#f3dec3"}],"chimney":[0.56,0.422]},"west":{"lights":[{"kind":"window","color":"255,214,151","poly":[[0.539,0.813],[0.672,0.747],[0.672,0.791],[0.539,0.857]]},{"kind":"window","color":"255,214,151","poly":[[0.703,0.731],[0.836,0.665],[0.836,0.708],[0.703,0.775]]},{"kind":"lamp","color":"255,206,124","poly":[[0.572,0.734],[0.581,0.73],[0.581,0.741],[0.572,0.745]]},{"kind":"lamp","color":"255,206,124","poly":[[0.794,0.623],[0.803,0.619],[0.803,0.63],[0.794,0.634]]},{"kind":"window","color":"255,214,151","poly":[[0.169,0.663],[0.234,0.696],[0.234,0.74],[0.169,0.708]]},{"kind":"window","color":"255,214,151","poly":[[0.28,0.718],[0.345,0.751],[0.345,0.796],[0.28,0.763]]},{"kind":"window","color":"255,214,151","poly":[[0.391,0.774],[0.456,0.807],[0.456,0.851],[0.391,0.819]]}],"canopies":[{"a":[0.567,0.798],"b":[0.591,0.786],"color":"#7d9d87"},{"a":[0.591,0.786],"b":[0.615,0.773],"color":"#f3dec3"},{"a":[0.615,0.773],"b":[0.64,0.761],"color":"#7d9d87"},{"a":[0.64,0.761],"b":[0.664,0.749],"color":"#f3dec3"},{"a":[0.664,0.749],"b":[0.688,0.737],"color":"#7d9d87"},{"a":[0.688,0.737],"b":[0.712,0.725],"color":"#f3dec3"},{"a":[0.712,0.725],"b":[0.737,0.713],"color":"#7d9d87"},{"a":[0.737,0.713],"b":[0.761,0.701],"color":"#f3dec3"},{"a":[0.761,0.701],"b":[0.785,0.689],"color":"#7d9d87"},{"a":[0.785,0.689],"b":[0.809,0.676],"color":"#f3dec3"},{"a":[0.809,0.676],"b":[0.834,0.664],"color":"#7d9d87"},{"a":[0.834,0.664],"b":[0.858,0.652],"color":"#f3dec3"}],"chimney":[0.56,0.422]}};
const premiumAtelierMeta={"south":{"lights":[{"kind":"window","color":"255,211,181","poly":[[0.53,0.772],[0.595,0.742],[0.595,0.752],[0.53,0.782]]},{"kind":"window","color":"255,211,181","poly":[[0.655,0.715],[0.72,0.685],[0.72,0.695],[0.655,0.725]]},{"kind":"window","color":"255,211,181","poly":[[0.78,0.658],[0.845,0.629],[0.845,0.638],[0.78,0.668]]},{"kind":"window","color":"255,211,181","poly":[[0.167,0.644],[0.255,0.684],[0.255,0.694],[0.167,0.654]]},{"kind":"window","color":"255,211,181","poly":[[0.37,0.737],[0.458,0.776],[0.458,0.786],[0.37,0.746]]},{"kind":"door","color":"255,211,182","poly":[[0.297,0.7],[0.328,0.714],[0.328,0.787],[0.297,0.773]]},{"kind":"lamp","color":"255,210,145","poly":[[0.175,0.612],[0.184,0.616],[0.184,0.626],[0.175,0.622]]},{"kind":"lamp","color":"255,210,145","poly":[[0.441,0.733],[0.45,0.737],[0.45,0.747],[0.441,0.743]]},{"kind":"window","color":"255,217,179","poly":[[0.267,0.493],[0.296,0.506],[0.296,0.485],[0.267,0.472]]},{"kind":"window","color":"255,217,179","poly":[[0.406,0.556],[0.434,0.569],[0.434,0.547],[0.406,0.534]]}],"signs":[{"anchor":[0.427,0.74],"side":"south","tilt":0.5}]},"east":{"lights":[{"kind":"window","color":"255,211,181","poly":[[0.542,0.776],[0.63,0.737],[0.63,0.746],[0.542,0.786]]},{"kind":"window","color":"255,211,181","poly":[[0.745,0.684],[0.833,0.644],[0.833,0.654],[0.745,0.694]]},{"kind":"door","color":"255,211,182","poly":[[0.672,0.714],[0.703,0.7],[0.703,0.773],[0.672,0.787]]},{"kind":"lamp","color":"255,210,145","poly":[[0.55,0.737],[0.559,0.733],[0.559,0.743],[0.55,0.747]]},{"kind":"lamp","color":"255,210,145","poly":[[0.816,0.616],[0.825,0.612],[0.825,0.622],[0.816,0.626]]},{"kind":"window","color":"255,211,181","poly":[[0.155,0.629],[0.22,0.658],[0.22,0.668],[0.155,0.638]]},{"kind":"window","color":"255,211,181","poly":[[0.28,0.685],[0.345,0.715],[0.345,0.725],[0.28,0.695]]},{"kind":"window","color":"255,211,181","poly":[[0.405,0.742],[0.47,0.772],[0.47,0.782],[0.405,0.752]]},{"kind":"window","color":"255,217,179","poly":[[0.267,0.493],[0.296,0.506],[0.296,0.485],[0.267,0.472]]},{"kind":"window","color":"255,217,179","poly":[[0.406,0.556],[0.434,0.569],[0.434,0.547],[0.406,0.534]]}],"signs":[{"anchor":[0.874,0.604],"side":"east","tilt":-0.5}]},"north":{"lights":[{"kind":"window","color":"255,211,181","poly":[[0.53,0.772],[0.595,0.742],[0.595,0.752],[0.53,0.782]]},{"kind":"window","color":"255,211,181","poly":[[0.655,0.715],[0.72,0.685],[0.72,0.695],[0.655,0.725]]},{"kind":"window","color":"255,211,181","poly":[[0.78,0.658],[0.845,0.629],[0.845,0.638],[0.78,0.668]]},{"kind":"window","color":"255,211,181","poly":[[0.174,0.637],[0.263,0.678],[0.263,0.688],[0.174,0.647]]},{"kind":"window","color":"255,208,171","poly":[[0.197,0.68],[0.24,0.7],[0.24,0.748],[0.197,0.728]]},{"kind":"window","color":"255,211,181","poly":[[0.362,0.723],[0.451,0.763],[0.451,0.773],[0.362,0.733]]},{"kind":"window","color":"255,208,171","poly":[[0.385,0.765],[0.428,0.785],[0.428,0.833],[0.385,0.813]]},{"kind":"window","color":"255,217,179","poly":[[0.267,0.493],[0.296,0.506],[0.296,0.485],[0.267,0.472]]},{"kind":"window","color":"255,217,179","poly":[[0.406,0.556],[0.434,0.569],[0.434,0.547],[0.406,0.534]]}],"signs":[{"anchor":[0.123,0.586],"side":"south","tilt":0.5}]},"west":{"lights":[{"kind":"window","color":"255,211,181","poly":[[0.549,0.763],[0.638,0.723],[0.638,0.733],[0.549,0.773]]},{"kind":"window","color":"255,208,171","poly":[[0.572,0.785],[0.615,0.765],[0.615,0.813],[0.572,0.833]]},{"kind":"window","color":"255,211,181","poly":[[0.737,0.678],[0.826,0.637],[0.826,0.647],[0.737,0.688]]},{"kind":"window","color":"255,208,171","poly":[[0.76,0.7],[0.803,0.68],[0.803,0.728],[0.76,0.748]]},{"kind":"window","color":"255,211,181","poly":[[0.155,0.629],[0.22,0.658],[0.22,0.668],[0.155,0.638]]},{"kind":"window","color":"255,211,181","poly":[[0.28,0.685],[0.345,0.715],[0.345,0.725],[0.28,0.695]]},{"kind":"window","color":"255,211,181","poly":[[0.405,0.742],[0.47,0.772],[0.47,0.782],[0.405,0.752]]},{"kind":"window","color":"255,217,179","poly":[[0.267,0.493],[0.296,0.506],[0.296,0.485],[0.267,0.472]]},{"kind":"window","color":"255,217,179","poly":[[0.406,0.556],[0.434,0.569],[0.434,0.547],[0.406,0.534]]}],"signs":[{"anchor":[0.57,0.725],"side":"east","tilt":-0.5}]}};
const premiumLibraryMeta={"south":{"lights":[{"kind":"window","color":"255,220,158","poly":[[0.522,0.777],[0.576,0.75],[0.576,0.757],[0.522,0.784]]},{"kind":"window","color":"255,212,145","poly":[[0.522,0.859],[0.576,0.832],[0.576,0.844],[0.522,0.871]]},{"kind":"window","color":"255,220,158","poly":[[0.62,0.728],[0.674,0.701],[0.674,0.708],[0.62,0.735]]},{"kind":"window","color":"255,212,145","poly":[[0.62,0.81],[0.674,0.783],[0.674,0.795],[0.62,0.822]]},{"kind":"window","color":"255,220,158","poly":[[0.717,0.679],[0.772,0.652],[0.772,0.659],[0.717,0.686]]},{"kind":"window","color":"255,212,145","poly":[[0.717,0.761],[0.772,0.734],[0.772,0.746],[0.717,0.773]]},{"kind":"window","color":"255,220,158","poly":[[0.815,0.63],[0.87,0.603],[0.87,0.61],[0.815,0.637]]},{"kind":"window","color":"255,212,145","poly":[[0.815,0.712],[0.87,0.685],[0.87,0.697],[0.815,0.724]]},{"kind":"window","color":"255,220,158","poly":[[0.158,0.635],[0.234,0.674],[0.234,0.68],[0.158,0.642]]},{"kind":"window","color":"255,212,145","poly":[[0.158,0.704],[0.234,0.742],[0.234,0.754],[0.158,0.716]]},{"kind":"window","color":"255,220,158","poly":[[0.375,0.744],[0.451,0.782],[0.451,0.789],[0.375,0.751]]},{"kind":"window","color":"255,212,145","poly":[[0.375,0.813],[0.451,0.851],[0.451,0.863],[0.375,0.825]]},{"kind":"door","color":"255,218,165","poly":[[0.281,0.703],[0.296,0.711],[0.296,0.777],[0.281,0.77]]},{"kind":"door","color":"255,218,165","poly":[[0.313,0.719],[0.327,0.726],[0.327,0.793],[0.313,0.785]]},{"kind":"lamp","color":"255,213,140","poly":[[0.24,0.656],[0.249,0.66],[0.249,0.672],[0.24,0.668]]},{"kind":"lamp","color":"255,213,140","poly":[[0.36,0.715],[0.368,0.719],[0.368,0.732],[0.36,0.728]]},{"kind":"window","color":"255,219,158","poly":[[0.434,0.381],[0.489,0.408],[0.489,0.388],[0.434,0.36]]},{"kind":"window","color":"255,219,158","poly":[[0.566,0.381],[0.511,0.408],[0.511,0.388],[0.566,0.36]]}],"banners":[{"a":[0.124,0.562],"b":[0.148,0.574],"color":"#657f73","trim":"#d4c9a2"},{"a":[0.461,0.73],"b":[0.485,0.743],"color":"#657f73","trim":"#d4c9a2"}]},"east":{"lights":[{"kind":"window","color":"255,220,158","poly":[[0.549,0.782],[0.625,0.744],[0.625,0.751],[0.549,0.789]]},{"kind":"window","color":"255,212,145","poly":[[0.549,0.851],[0.625,0.813],[0.625,0.825],[0.549,0.863]]},{"kind":"window","color":"255,220,158","poly":[[0.766,0.674],[0.842,0.635],[0.842,0.642],[0.766,0.68]]},{"kind":"window","color":"255,212,145","poly":[[0.766,0.742],[0.842,0.704],[0.842,0.716],[0.766,0.754]]},{"kind":"door","color":"255,218,165","poly":[[0.673,0.726],[0.688,0.719],[0.688,0.785],[0.673,0.793]]},{"kind":"door","color":"255,218,165","poly":[[0.704,0.711],[0.719,0.703],[0.719,0.77],[0.704,0.777]]},{"kind":"lamp","color":"255,213,140","poly":[[0.632,0.719],[0.64,0.715],[0.64,0.728],[0.632,0.732]]},{"kind":"lamp","color":"255,213,140","poly":[[0.751,0.66],[0.76,0.656],[0.76,0.668],[0.751,0.672]]},{"kind":"window","color":"255,220,158","poly":[[0.13,0.603],[0.185,0.63],[0.185,0.637],[0.13,0.61]]},{"kind":"window","color":"255,212,145","poly":[[0.13,0.685],[0.185,0.712],[0.185,0.724],[0.13,0.697]]},{"kind":"window","color":"255,220,158","poly":[[0.228,0.652],[0.283,0.679],[0.283,0.686],[0.228,0.659]]},{"kind":"window","color":"255,212,145","poly":[[0.228,0.734],[0.283,0.761],[0.283,0.773],[0.228,0.746]]},{"kind":"window","color":"255,220,158","poly":[[0.326,0.701],[0.38,0.728],[0.38,0.735],[0.326,0.708]]},{"kind":"window","color":"255,212,145","poly":[[0.326,0.783],[0.38,0.81],[0.38,0.822],[0.326,0.795]]},{"kind":"window","color":"255,220,158","poly":[[0.424,0.75],[0.478,0.777],[0.478,0.784],[0.424,0.757]]},{"kind":"window","color":"255,212,145","poly":[[0.424,0.832],[0.478,0.859],[0.478,0.871],[0.424,0.844]]},{"kind":"window","color":"255,219,158","poly":[[0.434,0.381],[0.489,0.408],[0.489,0.388],[0.434,0.36]]},{"kind":"window","color":"255,219,158","poly":[[0.566,0.381],[0.511,0.408],[0.511,0.388],[0.566,0.36]]}],"banners":[{"a":[0.515,0.743],"b":[0.539,0.73],"color":"#657f73","trim":"#d4c9a2"},{"a":[0.852,0.574],"b":[0.876,0.562],"color":"#657f73","trim":"#d4c9a2"}]},"north":{"lights":[{"kind":"window","color":"255,220,158","poly":[[0.522,0.777],[0.576,0.75],[0.576,0.757],[0.522,0.784]]},{"kind":"window","color":"255,212,145","poly":[[0.522,0.859],[0.576,0.832],[0.576,0.844],[0.522,0.871]]},{"kind":"window","color":"255,220,158","poly":[[0.62,0.728],[0.674,0.701],[0.674,0.708],[0.62,0.735]]},{"kind":"window","color":"255,212,145","poly":[[0.62,0.81],[0.674,0.783],[0.674,0.795],[0.62,0.822]]},{"kind":"window","color":"255,220,158","poly":[[0.717,0.679],[0.772,0.652],[0.772,0.659],[0.717,0.686]]},{"kind":"window","color":"255,212,145","poly":[[0.717,0.761],[0.772,0.734],[0.772,0.746],[0.717,0.773]]},{"kind":"window","color":"255,220,158","poly":[[0.815,0.63],[0.87,0.603],[0.87,0.61],[0.815,0.637]]},{"kind":"window","color":"255,212,145","poly":[[0.815,0.712],[0.87,0.685],[0.87,0.697],[0.815,0.724]]},{"kind":"window","color":"255,220,158","poly":[[0.142,0.614],[0.206,0.646],[0.206,0.652],[0.142,0.62]]},{"kind":"window","color":"255,212,145","poly":[[0.142,0.691],[0.206,0.722],[0.206,0.735],[0.142,0.703]]},{"kind":"window","color":"255,220,158","poly":[[0.272,0.679],[0.336,0.711],[0.336,0.718],[0.272,0.686]]},{"kind":"window","color":"255,212,145","poly":[[0.272,0.756],[0.336,0.788],[0.336,0.8],[0.272,0.768]]},{"kind":"window","color":"255,220,158","poly":[[0.403,0.744],[0.467,0.776],[0.467,0.783],[0.403,0.751]]},{"kind":"window","color":"255,212,145","poly":[[0.403,0.821],[0.467,0.853],[0.467,0.865],[0.403,0.833]]},{"kind":"window","color":"255,219,158","poly":[[0.434,0.381],[0.489,0.408],[0.489,0.388],[0.434,0.36]]},{"kind":"window","color":"255,219,158","poly":[[0.566,0.381],[0.511,0.408],[0.511,0.388],[0.566,0.36]]}],"banners":[]},"west":{"lights":[{"kind":"window","color":"255,220,158","poly":[[0.533,0.776],[0.597,0.744],[0.597,0.751],[0.533,0.783]]},{"kind":"window","color":"255,212,145","poly":[[0.533,0.853],[0.597,0.821],[0.597,0.833],[0.533,0.865]]},{"kind":"window","color":"255,220,158","poly":[[0.664,0.711],[0.728,0.679],[0.728,0.686],[0.664,0.718]]},{"kind":"window","color":"255,212,145","poly":[[0.664,0.788],[0.728,0.756],[0.728,0.768],[0.664,0.8]]},{"kind":"window","color":"255,220,158","poly":[[0.794,0.646],[0.858,0.614],[0.858,0.62],[0.794,0.652]]},{"kind":"window","color":"255,212,145","poly":[[0.794,0.722],[0.858,0.691],[0.858,0.703],[0.794,0.735]]},{"kind":"window","color":"255,220,158","poly":[[0.13,0.603],[0.185,0.63],[0.185,0.637],[0.13,0.61]]},{"kind":"window","color":"255,212,145","poly":[[0.13,0.685],[0.185,0.712],[0.185,0.724],[0.13,0.697]]},{"kind":"window","color":"255,220,158","poly":[[0.228,0.652],[0.283,0.679],[0.283,0.686],[0.228,0.659]]},{"kind":"window","color":"255,212,145","poly":[[0.228,0.734],[0.283,0.761],[0.283,0.773],[0.228,0.746]]},{"kind":"window","color":"255,220,158","poly":[[0.326,0.701],[0.38,0.728],[0.38,0.735],[0.326,0.708]]},{"kind":"window","color":"255,212,145","poly":[[0.326,0.783],[0.38,0.81],[0.38,0.822],[0.326,0.795]]},{"kind":"window","color":"255,220,158","poly":[[0.424,0.75],[0.478,0.777],[0.478,0.784],[0.424,0.757]]},{"kind":"window","color":"255,212,145","poly":[[0.424,0.832],[0.478,0.859],[0.478,0.871],[0.424,0.844]]},{"kind":"window","color":"255,219,158","poly":[[0.434,0.381],[0.489,0.408],[0.489,0.388],[0.434,0.36]]},{"kind":"window","color":"255,219,158","poly":[[0.566,0.381],[0.511,0.408],[0.511,0.388],[0.566,0.36]]}],"banners":[]}};
function premiumSpec(o,world){
 if(o.kind==='building'&&o.id==='library'){const facing=world?.parcelForBuilding?.(o.id)?.front?.facing,m=premiumLibraryMeta[facing];if(!m||o.w!==6||o.h!==6)return null;return {src:'city-art/buildings/premium/library-'+facing+'.svg',width:736,ratio:1,anchorX:.5,anchorY:.75,expectedWidth:736,expectedHeight:736,groundWidth:576,category:'culture',facing,facadeBuilding:'library',premium:true,...m};}
 if(o.kind!=='building'||!['shop','games','cafe','atelier'].includes(o.id))return null;
 const facing=world?.parcelForBuilding?.(o.id)?.front?.facing,isGames=o.id==='games',isCafe=o.id==='cafe',isAtelier=o.id==='atelier',small=isCafe||isAtelier,m=(isAtelier?premiumAtelierMeta:isCafe?premiumCafeMeta:isGames?premiumGamesMeta:premiumShopMeta)[facing],w=small?640:isGames?800:768,h=isAtelier?704:isCafe?640:768;
 if(!m||o.w!==(small?5:isGames?8:7)||o.h!==(small?5:6))return null;
 return {src:'city-art/buildings/premium/'+o.id+'-'+facing+'.svg',width:w,ratio:h/w,anchorX:.5,anchorY:isAtelier?535/704:isCafe?.75:570/768,expectedWidth:w,expectedHeight:h,groundWidth:48*(o.w+o.h),category:isAtelier?'workshop':isCafe?'cafe':isGames?'entertainment':'commercial',facing,facadeBuilding:o.id,premium:true,...m};
}
function premiumReady(a,s){return !!(a?.premium&&s?.state==='ready'&&s.image.naturalWidth===a.premium.expectedWidth&&s.image.naturalHeight===a.premium.expectedHeight);}
function premiumLightLevel(t,night,seed,kind,reduced=false){
 const neon=kind==='neon'||kind==='marquee',base=neon?.48:kind==='lamp'?.42:kind==='door'?.22:.29;
 const pulse=reduced?1:neon?.86+.14*Math.sin(t/(kind==='marquee'?1250:2100)+seed%53):.94+.06*Math.sin(t/1300+seed%53);
 return Math.max(0,Math.min(.72,((neon?.16:.04)+night*base)*pulse));
}
function paintPremiumLights(ctx,a,r,id){
 if(!a.premium||!a.lights)return;
 ctx.save();ctx.globalCompositeOperation='screen';
 for(let i=0;i<a.lights.length;i++){const q=a.lights[i],v=premiumLightLevel(fxTime,fxNight,hash(id)+i,q.kind,fxReduced);if(v<.01)continue;
 ctx.fillStyle='rgba('+(q.color||'255,206,127')+','+v+')';ctx.beginPath();q.poly.forEach(([x,y],j)=>{const X=r.x+x*r.w,Y=r.y+y*r.h;j?ctx.lineTo(X,Y):ctx.moveTo(X,Y);});ctx.closePath();ctx.fill();}
 ctx.restore();
}


/* 18.0.2.3: independent awning hems and chimney smoke, aligned in sprite space. */
function cafeValance(t,index,wind,reduced=false){
 const wave=reduced?0:Math.sin(t/340-index*.42)*(0.7+1.7*wind);
 return {drop:5+wave,scallop:2.5+(reduced?0:.5*Math.sin(t/490-index*.31)*wind)};
}
function paintPremiumCafeMotion(ctx,a,r,id){
 if(!a.canopies)return;
 const scale=r.w/640;
 ctx.save();ctx.lineWidth=.55*scale;ctx.strokeStyle='#8c806a';
 for(let i=0;i<a.canopies.length;i++){const v=a.canopies[i],p=cafeValance(fxTime,i,weatherFrame.wind,fxReduced),x=r.x+v.a[0]*r.w,y=r.y+v.a[1]*r.h,X=r.x+v.b[0]*r.w,Y=r.y+v.b[1]*r.h;
  ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(X,Y);ctx.lineTo(X,Y+p.drop*scale);ctx.quadraticCurveTo((x+X)/2,(y+Y)/2+(p.drop+p.scallop)*scale,x,y+p.drop*scale);ctx.closePath();ctx.fillStyle=v.color;ctx.fill();ctx.stroke();}
 if(a.chimney&&!fxReduced&&weatherFrame.rain<.55&&weatherFrame.snow<.65){
  const count=quality===2?4:2;
  for(let i=0;i<count;i++){const p=smokeSample(fxTime,hash(id),i,weatherFrame.wind),x=r.x+(a.chimney[0]+p.dx)*r.w,y=r.y+(a.chimney[1]+p.dy)*r.h,rad=r.w*p.radius*.72;
   if(rad<=0)continue;const grad=ctx.createRadialGradient(x,y,0,x,y,rad);grad.addColorStop(0,'rgba(227,224,218,'+p.alpha*.9+')');grad.addColorStop(1,'rgba(227,224,218,0)');ctx.fillStyle=grad;ctx.fillRect(x-rad,y-rad,rad*2,rad*2);}
 }
 ctx.restore();
}


/* 18.0.2.4: physically attached hanging atelier signs; no whole-building motion. */
function atelierSwing(t,wind,seed,reduced=false){
 const w=Math.max(0,Math.min(1,wind));
 return reduced?0:(.018+.105*w)*Math.sin(t/720+seed%53)+.018*w*Math.sin(t/310+seed%17);
}
function paintPremiumAtelierMotion(ctx,a,r,id){
 if(!a.signs)return;
 const scale=r.w/a.expectedWidth;
 for(let i=0;i<a.signs.length;i++){
  const q=a.signs[i],x=r.x+q.anchor[0]*r.w,y=r.y+q.anchor[1]*r.h;
  ctx.save();ctx.translate(x,y);ctx.scale(scale,scale);ctx.rotate(atelierSwing(fxTime,weatherFrame.wind,hash(id)+i,fxReduced));
  ctx.lineWidth=1.4;ctx.strokeStyle='#77647b';ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(0,7);ctx.stroke();
  ctx.beginPath();ctx.ellipse(0,19,10,12,0,0,Math.PI*2);ctx.fillStyle='#c7adca';ctx.fill();ctx.strokeStyle='#8a758e';ctx.stroke();
  ctx.beginPath();ctx.ellipse(0,19,8,10,0,0,Math.PI*2);ctx.fillStyle='#655278';ctx.fill();
  // A small clothing emblem drawn as a single silhouette.
  ctx.beginPath();ctx.moveTo(-4,13);ctx.lineTo(-1.5,12);ctx.lineTo(0,15);ctx.lineTo(1.5,12);ctx.lineTo(4,13);ctx.lineTo(2.5,17);ctx.lineTo(1.5,18);ctx.lineTo(5,24);ctx.lineTo(-5,24);ctx.lineTo(-1.5,18);ctx.lineTo(-2.5,17);ctx.closePath();
  ctx.fillStyle='#eed6bc';ctx.fill();ctx.restore();
 }
}


/* 18.0.2.5: small fabric banners on fixed stone-facade rods. */
function libraryBanner(t,i,wind,reduced=false){
 const w=Math.max(0,Math.min(1,wind)),phase=t/760+i*1.3;
 const sway=reduced?0:(.8+3.1*w)*Math.sin(phase);
 return {sway,drop:33+(reduced?0:Math.sin(phase*.83)*w*1.8)};
}
function paintPremiumLibraryMotion(ctx,a,r,id){
 if(!a.banners?.length)return;const scale=r.w/a.expectedWidth;
 ctx.save();ctx.lineWidth=.8*scale;
 for(let i=0;i<a.banners.length;i++){
  const q=a.banners[i],p=libraryBanner(fxTime,i,weatherFrame.wind,fxReduced),x=r.x+q.a[0]*r.w,y=r.y+q.a[1]*r.h,X=r.x+q.b[0]*r.w,Y=r.y+q.b[1]*r.h,dx=p.sway*scale,d=p.drop*scale;
  ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(X,Y);ctx.quadraticCurveTo(X+dx*.35,Y+d*.55,X+dx,Y+d);ctx.lineTo((x+X)/2+dx,(y+Y)/2+d-5*scale);ctx.lineTo(x+dx,y+d);ctx.quadraticCurveTo(x+dx*.35,y+d*.55,x,y);ctx.closePath();ctx.fillStyle=q.color;ctx.fill();ctx.strokeStyle=q.trim;ctx.stroke();
  const mx=(x+X)/2+dx*.4,my=(y+Y)/2+d*.43;
  ctx.strokeStyle=q.trim;ctx.beginPath();ctx.moveTo(mx-4*scale,my-2*scale);ctx.lineTo(mx,my);ctx.lineTo(mx+4*scale,my-2*scale);ctx.moveTo(mx,my);ctx.lineTo(mx,my+6*scale);ctx.moveTo(mx-4*scale,my-2*scale);ctx.lineTo(mx-4*scale,my+4*scale);ctx.lineTo(mx,my+6*scale);ctx.lineTo(mx+4*scale,my+4*scale);ctx.lineTo(mx+4*scale,my-2*scale);ctx.stroke();
 }
 ctx.restore();
}

function facadeSpec(o,building,width,world){const facing=world?.parcelForBuilding?.(o.id)?.front?.facing;if(!facadeManifest||!facadeDirections.includes(facing))return null;const key=building+'-'+facing,m=facadeManifest[key];if(!m)return null;const fit=architectureFit(o,key,m);return {src:path('buildings/facades',key),...(fit||{width,ratio:m.height/m.width,anchorX:m.anchorX,groundDepth:width*m.groundRatio}),expectedWidth:m.width,expectedHeight:m.height,facing,facadeBuilding:building};}
function facadeReady(a,s){return !!(a?.facade&&s?.state==='ready'&&s.image.naturalWidth===a.facade.expectedWidth&&s.image.naturalHeight===a.facade.expectedHeight);}
function facadeStatus(){return {state:facadeState,planned:[...records.values()].filter(a=>a.facade).length,ready:[...records.values()].filter(a=>facadeReady(a,sources.get(a.facade?.src))).length};}


/* 16.0.9: bounded light masks and water-only reflections. Sprite masks are generated
   once per decoded image, at a maximum 128 px dimension. No per-frame pixel reads. */
const emissionCache=new WeakMap();
let lightStats={masks:0,maskFailures:0,groundLights:0,waterStrips:0};
const lightClamp=v=>Math.max(0,Math.min(1,v));
function emissionPixel(r,g,b,a,u,v,arcade=false){
 if(a<170||v<.30||v>.88||u<.035||u>.965)return 0;
 const warm=r>=185&&g>=104&&r-g>=14&&g-b>=18&&r-b>=55?lightClamp((r-170)/85)*lightClamp((g-b-12)/65):0;
 const neon=arcade&&((b>170&&g>130&&b-r>25)||(r>170&&b>130&&Math.min(r,b)-g>25))?.60:0;
 return Math.round(Math.max(warm,neon)*a*.80);
}
function emissionMask(image,building){
 if(emissionCache.has(image))return emissionCache.get(image);
 let mask=null;
 try{
  if(!root.document||!image.naturalWidth||!image.naturalHeight)throw Error('No canvas');
  const scale=Math.min(1,128/Math.max(image.naturalWidth,image.naturalHeight)),w=Math.max(1,Math.round(image.naturalWidth*scale)),h=Math.max(1,Math.round(image.naturalHeight*scale));
  const cv=root.document.createElement('canvas');cv.width=w;cv.height=h;
  const ctx=cv.getContext('2d',{willReadFrequently:true});if(!ctx)throw Error('No context');
  ctx.drawImage(image,0,0,w,h);const data=ctx.getImageData(0,0,w,h),d=data.data;
  let count=0;
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){const i=4*(y*w+x),a=emissionPixel(d[i],d[i+1],d[i+2],d[i+3],x/w,y/h,building==='games');d[i+3]=a;if(a)count++;}
  if(count){ctx.putImageData(data,0,0);mask=cv;lightStats.masks++;}
 }catch(_){lightStats.maskFailures++;}
 emissionCache.set(image,mask);return mask;
}
function paintFacadeEmission(ctx,a,r,image){
 if(!a.facadeBuilding||fxNight<.035)return;
 const mask=emissionMask(image,a.facadeBuilding);if(!mask)return;
 ctx.save();ctx.globalCompositeOperation='screen';ctx.globalAlpha=.18+.72*fxNight;ctx.drawImage(mask,r.x,r.y,r.w,r.h);ctx.restore();
}
function lightVisible(q,w,h,r){return q[0]>=-r&&q[0]<=w+r&&q[1]>=-r&&q[1]<=h+r;}
function lightingBudget(level,mobile=false){const n=level===0?0:level===1?1:2;return {ground:[5,10,18][n],reflect:[5,12,mobile?18:28][n],rings:[1,2,3][n]};}
function waterOnly(world,x,y,w,h){
 const decks=world.objects.filter(o=>o.kind==='pier');
 return [[0,0],[w,0],[0,h],[w,h],[w*.5,h*.5]].every(([dx,dy])=>{
  const xx=x+dx,yy=y+dy;if(xx<0||yy<0||xx>=world.WIDTH||yy>=world.HEIGHT)return false;
  if(decks.some(o=>Math.abs(xx-o.x)<=o.w/2+.07&&Math.abs(yy-o.y)<=o.h/2+.07))return false;
  return world.isSea?.(xx,yy)||world.objects.some(o=>o.kind==='water'&&Math.abs(xx-o.x)<o.w/2-.12&&Math.abs(yy-o.y)<o.h/2-.12);
 });
}
function reflectionSources(world){
 if(world.sceneId==='forest')return [];
 const out=[];
 for(const o of world.objects){if(o.kind!=='lamp')continue;
  const shore=world.shoreX?.(o.y);
  if(Number.isFinite(shore)&&shore-o.x>=0&&shore-o.x<=7)out.push({id:o.id+'-sea',x:shore+.4,y:o.y,strength:1-(shore-o.x)/10,axis:'x'});
  for(const p of world.objects){if(p.kind!=='water')continue;const x=Math.max(p.x-p.w/2+.4,Math.min(p.x+p.w/2-.4,o.x)),y=Math.max(p.y-p.h/2+.4,Math.min(p.y+p.h/2-.4,o.y)),d=Math.hypot(x-o.x,y-o.y);if(d>.1&&d<=5)out.push({id:o.id+'-pond',x,y,strength:1-d/7,axis:Math.abs(x-o.x)>Math.abs(y-o.y)?'x':'y',sign:Math.sign(Math.abs(x-o.x)>Math.abs(y-o.y)?x-o.x:y-o.y)||1});}
 }return out;
}
function reflectionStrips(world,source,t,amount,limit,reduced=false){
 const arr=[],seed=hash(source.id)%71;amount=lightClamp(amount)*source.strength;const step=reduced?0:t/850;
 for(let i=0;i<Math.min(12,limit);i++){
  const f=i/12,phase=step+i*.73+seed,w=.16+.28*(1-f),h=.045+.035*(1-f),sway=Math.sin(phase)*(.06+.19*f),along=.18+i*.17;
  const x=source.x+(source.axis==='x'?(source.sign||1)*along:sway),y=source.y+(source.axis==='y'?(source.sign||1)*along:sway);
  if(waterOnly(world,x,y,w,h))arr.push({x,y,w,h,alpha:Math.max(0,amount*(1-f)*(.13+.11*(.5+.5*Math.sin(phase))))});
 }return arr;
}
function paintWaterReflections(t,s){
 if(!s||W.sceneId==='forest')return;
 const amount=lightClamp(s.lamps*.95+s.warm*.30);if(amount<.03)return;
 const budget=lightingBudget(quality,width<600).reflect,sources=cachedReflectionSources(W).filter(o=>lightVisible(P(o.x,o.y),width,height,180*zoom)).sort((a,b)=>Math.hypot(a.x-p.x,a.y-p.y)-Math.hypot(b.x-p.x,b.y-p.y));
 let used=0;for(const src of sources){for(const line of reflectionStrips(W,src,t,amount,Math.min(12,budget-used),fxReduced)){if(line.alpha>.005){tile(line.x,line.y,line.w,line.h,'rgba(255,217,151,'+line.alpha+')');used++;}}if(used>=budget)break;}lightStats.waterStrips=used;
}
function softPool(ctx,x,y,rx,ry,color,alpha){
 if(alpha<.005||rx<=0||ry<=0)return;
 ctx.save();ctx.translate(x,y);ctx.scale(rx,ry);
 const gr=ctx.createRadialGradient(0,0,0,0,0,1);gr.addColorStop(0,'rgba('+color+','+alpha+')');gr.addColorStop(.38,'rgba('+color+','+(alpha*.55)+')');gr.addColorStop(1,'rgba('+color+',0)');
 ctx.fillStyle=gr;ctx.fillRect(-1,-1,2,2);ctx.restore();
}
function paintGroundLights(t,s){
 if(!s||s.lamps<.015)return;const budget=lightingBudget(quality,width<600);
 const lamps=sceneView(W).lamps.filter(o=>lightVisible(P(o.x,o.y),width,height,110*zoom)).sort((a,b)=>Math.hypot(a.x-p.x,a.y-p.y)-Math.hypot(b.x-p.x,b.y-p.y)).slice(0,budget.ground);
 g.save();g.globalCompositeOperation='screen';
 for(const o of lamps){const q=P(o.x,o.y),radius=(o.id.startsWith('coast')?76:65)*zoom;softPool(g,q[0],q[1],radius,radius*.48,'255,190,102',s.lamps*.31);if(budget.rings>1)softPool(g,q[0],q[1],radius*.43,radius*.22,'255,231,171',s.lamps*.15);}
 g.restore();lightStats.groundLights=lamps.length;
}
function lightingStatus(){return {...lightStats};}

function architectureStatus(){return [...records].filter(([id,a])=>a.facade?.category).map(([id,a])=>({id,facing:a.facade.facing,width:a.facade.width,groundWidth:a.facade.groundWidth,category:a.facade.category,anchorX:a.facade.anchorX,anchorY:a.facade.anchorY}));}
function register(id,spec){if(!id||!spec.src||!Number.isFinite(spec.width)||spec.width<=0)throw Error('Invalid city asset');const a={anchorX:.5,anchorY:1,...spec};records.set(id,a);return a;}
function pump(){while(active<4&&queue.length){const s=queue.shift();active++;s.state='loading';const im=new Image();let done=false;const timeout=setTimeout(()=>finish(false),15000);function finish(ok){if(done)return;done=true;clearTimeout(timeout);im.onload=im.onerror=null;s.state=ok?'ready':'failed';s.image=ok?im:null;active--;s.resolve(ok);pump();}im.onload=()=>finish(im.naturalWidth>0&&im.naturalHeight>0);im.onerror=()=>finish(false);im.decoding='async';im.src=s.src;}}
function source(src){let s=sources.get(src);if(!s){s={src,state:'queued',image:null};s.promise=new Promise(resolve=>{s.resolve=resolve;});sources.set(src,s);queue.push(s);pump();}return s;}
function releaseStatus(){const result={version:RELEASE,requested:sources.size,ready:0,failed:0,queued:0,loading:0};for(const s of sources.values())result[s.state]++;return result;}
function retryFailed(){let n=0;for(const [src,s] of [...sources]){if(s.state==='failed'){sources.delete(src);source(src);n++;}}return n;}
async function load(id){const a=records.get(id);if(!a)return false;if(a.premium){const candidate=source(a.premium.src);await candidate.promise;if(premiumReady(a,candidate))return true;}if(a.facade){const candidate=source(a.facade.src);await candidate.promise;if(facadeReady(a,candidate))return true;}return source(a.src).promise;}
function geometry(a,im,x,y,zoom){const w=a.width*zoom,h=w*im.naturalHeight/im.naturalWidth;const ay=a.groundDepth!=null?Math.max(.5,Math.min(.98,1-a.groundDepth*zoom/h)):a.anchorY;return {x:x-w*a.anchorX,y:y-h*ay,w,h};}
function draw(ctx,id,x,y,zoom){const original=records.get(id);if(!original||!Number.isFinite(zoom)||zoom<=0)return false;let a=original;const vw=ctx.canvas.clientWidth||ctx.canvas.width,vh=ctx.canvas.clientHeight||ctx.canvas.height,w=Math.max(a.width,a.facade?.width||0,a.premium?.width||0)*zoom,estimateH=w*Math.max(a.ratio||2.9,a.facade?.ratio||0,a.premium?.ratio||0);
if(x+w<-4||x-w>vw+4||y+w*.5<-4||y-estimateH>vh+4)return true;
let s;if(original.premium){const candidate=source(original.premium.src);if(premiumReady(original,candidate)){a=original.premium;s=candidate;}}if(!s&&original.facade){const candidate=source(original.facade.src);if(facadeReady(original,candidate)){a=original.facade;s=candidate;}}if(!s)s=source(original.src);if(s.state!=='ready')return false;const r=geometry(a,s.image,x,y,zoom);if(r.x+r.w<0||r.x>vw||r.y+r.h<0||r.y>vh)return true;if(a.wind&&!fxReduced){const shear=windShear(fxTime,hash(id),a.wind*(1+weatherFrame.wind*1.9));ctx.save();ctx.translate(x,y);ctx.transform(1,0,shear,1,0,0);ctx.drawImage(s.image,r.x-x,r.y-y,r.w,r.h);ctx.restore();}else ctx.drawImage(s.image,r.x,r.y,r.w,r.h);if(a.premium){paintPremiumLights(ctx,a,r,id);paintPremiumCafeMotion(ctx,a,r,id);paintPremiumAtelierMotion(ctx,a,r,id);paintPremiumLibraryMotion(ctx,a,r,id);}else{paintFacadeEmission(ctx,a,r,s.image);paintBuildingFX(ctx,id,a,r);}paintHouseSmoke(ctx,id,a,r);paintWaterFX(ctx,id,a,r);return true;}
// All positions are calibrated against the existing 8 cropped WebP designs.
// No artificial motion of the building footprint, entrance or collision geometry.
const buildingFX=Object.freeze({
 shop:{neon:[.38,.28,.19,.11],door:[.35,.73,.055,.13],windows:[[.21,.68,.08,.12],[.64,.68,.09,.13],[.83,.58,.05,.08]]},
 games:{neon:[.50,.25,.23,.13],door:[.49,.73,.07,.12],windows:[[.23,.68,.08,.13],[.72,.69,.08,.12]]},
 cafe:{neon:[.39,.29,.15,.09],door:[.45,.70,.04,.11],windows:[[.27,.60,.08,.09],[.66,.41,.05,.08]],chimney:[.74,.12]},
 atelier:{neon:[.43,.25,.18,.10],door:[.43,.73,.045,.12],windows:[[.21,.63,.08,.13],[.65,.65,.08,.13]]},
 library:{door:[.45,.66,.05,.12],windows:[[.31,.60,.055,.10],[.56,.60,.055,.10],[.71,.60,.06,.10]],chimney:[.39,.045]},
 townhall:{door:[.48,.73,.055,.105],windows:[[.29,.62,.04,.10],[.67,.62,.04,.10]]},
 'house-blue':{door:[.44,.72,.04,.095],windows:[[.35,.45,.045,.065],[.78,.37,.04,.055],[.76,.62,.05,.07]],chimney:[.69,.035]},
 'house-red':{door:[.22,.72,.045,.10],windows:[[.33,.35,.05,.06],[.45,.66,.055,.075],[.79,.61,.05,.075]],chimney:[.73,.045]}
});
let fxTime=0,fxNight=0,fxPlayer=null,fxDt=0,fxReduced=false;
const proximity=new Map();const reducedQuery=typeof root.matchMedia==='function'?root.matchMedia('(prefers-reduced-motion: reduce)'):null;
function setBuildingFrame(t,night,player,dt,reduced=false){fxTime=Number.isFinite(t)?t:0;fxNight=Math.max(0,Math.min(1,night||0));fxPlayer=player;fxDt=Math.max(0,Math.min(.05,dt||0));fxReduced=!!reduced;}
function effectState(t,night,seed,distance,reduced=false){const phase=(seed%997)/997*Math.PI*2;const pulse=reduced?.68:.64+.22*Math.sin(t/820+phase)+.08*Math.sin(t/310+phase);return {pulse,window:.08+.18*night,near:Math.max(0,Math.min(1,(2.5-distance)/1.5))};}
function paintGlow(ctx,r,q,color,alpha){if(!q||alpha<=.002)return;const [u,v,rx,ry]=q;ctx.save();ctx.translate(r.x+u*r.w,r.y+v*r.h);ctx.scale(rx*r.w,ry*r.h);const grad=ctx.createRadialGradient(0,0,0,0,0,1);grad.addColorStop(0,`rgba(${color},${alpha})`);grad.addColorStop(.4,`rgba(${color},${alpha*.55})`);grad.addColorStop(1,`rgba(${color},0)`);ctx.fillStyle=grad;ctx.fillRect(-1,-1,2,2);ctx.restore();}
function paintBuildingFX(ctx,id,a,r){if(!a.buildingFX)return;const cfg=buildingFX[a.buildingFX];if(!cfg)return;const seed=hash(id),distance=a.entry&&fxPlayer?Math.hypot(fxPlayer.x-a.entry.x,fxPlayer.y-a.entry.y):Infinity,st=effectState(fxTime,fxNight,seed,distance,fxReduced);
 const prev=proximity.get(id)||0,near=fxReduced?st.near:prev+(st.near-prev)*(1-Math.exp(-fxDt*9));proximity.set(id,near);
 ctx.save();ctx.globalCompositeOperation='screen';
 // Very local soft highlights; no flat rectangle or tint over the full artwork.
 for(const q of cfg.windows||[])paintGlow(ctx,r,q,'255,186,89',st.window);
 if(cfg.neon)paintGlow(ctx,r,cfg.neon,a.buildingFX==='games'?'149,74,255':'238,111,231',(.11+.13*fxNight)*st.pulse);
 if(cfg.door&&near>.01)paintGlow(ctx,r,cfg.door,'255,215,145',near*.42);
 ctx.restore();
 // Smoke is bounded, low-opacity and phase-offset per building. Reduced motion disables it.
 if(cfg.chimney&&!fxReduced){const [u,v]=cfg.chimney;for(let j=0;j<4;j++){const age=((fxTime/2100+j*.25+(seed%71)/71)%1+1)%1;const sx=r.x+r.w*(u+.035*age+.009*Math.sin(age*5+j)),sy=r.y+r.h*(v-.15*age),rr=r.w*(.012+.024*age);ctx.save();const grad=ctx.createRadialGradient(sx,sy,0,sx,sy,rr);grad.addColorStop(0,`rgba(227,232,239,${.23*Math.sin(Math.PI*age)})`);grad.addColorStop(1,'rgba(227,232,239,0)');ctx.fillStyle=grad;ctx.fillRect(sx-rr,sy-rr,rr*2,rr*2);ctx.restore();}}
}
const waterFX=Object.freeze({
 fountain:{flows:[[.355,.28,.045,.17],[.61,.28,.047,.17],[.285,.45,.052,.18],[.70,.45,.052,.18]],pool:[.50,.66,.20,.044]},
 waterfall:{flows:[[.40,.22,.15,.30],[.54,.35,.13,.36],[.33,.58,.10,.14]],pool:[.51,.82,.18,.045]}
});
function waterPhase(t,seed=0,reduced=false){return reduced?0:mod(t/1800+seed*.173,1);}
function paintWaterFX(ctx,id,a,r){const cfg=waterFX[a.waterFX];if(!cfg||fxReduced)return;const phase=waterPhase(fxTime,hash(id)%19);ctx.save();ctx.translate(r.x,r.y);ctx.scale(r.w,r.h);ctx.globalCompositeOperation='screen';
 for(const [x,y,w,h] of cfg.flows){ctx.save();ctx.beginPath();ctx.rect(x-w/2,y,w,h);ctx.clip();for(let i=0;i<5;i++){const f=mod(phase+i*.2,1),u=x-w*.35+(i%3)*w*.33,v=y+h*f;ctx.strokeStyle=`rgba(210,250,255,${.16*Math.sin(Math.PI*f)})`;ctx.lineWidth=.0025;ctx.beginPath();ctx.moveTo(u,v);ctx.lineTo(u+w*.06,v+h*.15);ctx.stroke();}ctx.restore();}
 const [x,y,rx,ry]=cfg.pool;for(let i=0;i<2;i++){const f=mod(phase+i*.5,1);ctx.beginPath();ctx.ellipse(x,y,rx*(.3+.7*f),ry*(.3+.7*f),0,0,Math.PI*2);ctx.lineWidth=.002;ctx.strokeStyle=`rgba(189,247,255,${.15*(1-f)})`;ctx.stroke();}ctx.restore();}
// Stateless, deterministic wind and ambient life. No allocations of persistent particles.
function windShear(t,seed,strength=.015,reduced=false){if(reduced)return 0;const p=seed%997/997*Math.PI*2;return strength*(.72*Math.sin(t/1600+p)+.28*Math.sin(t/730+p*.7));}
function natureSample(t,seed,index=0,reduced=false){const k=hash(seed+':'+index),p=k%997/997,age=reduced?0:mod(t/(3600+k%1800)+p,1);return {age,drift:Math.sin(age*6.283+p*6.283),alpha:Math.sin(Math.PI*age),phase:p};}
const butterflyZones=[[7,28],[12,28],[20,26],[23,34],[40,28],[54,42],[78,84],[84,88],[61,23],[34,18]];
const birdZones=[[30,27],[56,43],[61,49],[64,56],[78,84],[89,86],[45,24],[100,124]];
function ambientNature(t,visible){if(fxReduced)return;const mobile=width<600,limit=quality===1?12:mobile?24:48;let used=0;g.save();
// Petals stay near flowering trees; view-space culling and fixed budget.
for(const o of visible){const a=records.get(o.id);if(!a?.petals)continue;const q=P(o.x,o.y),src=sources.get(a.src);if(src?.state!=='ready')continue;const r=geometry(a,src.image,q[0],q[1],zoom);if(r.x+r.w<0||r.x>width||r.y+r.h<0||r.y>height)continue;
 for(let i=0;i<(mobile?2:3)&&used<limit;i++,used++){const n=natureSample(t,o.id,i),x=q[0]+(n.phase-.5)*r.w*.65+n.age*26*zoom+n.drift*8*zoom,y=r.y+r.h*(.24+.72*n.age);if(x<0||x>width||y<0||y>height)continue;g.save();g.translate(x,y);g.rotate(n.age*5+n.phase*6);g.globalAlpha=.72*n.alpha;g.fillStyle=a.src.includes('wisteria')?'#d7b4f5':'#ffc2d8';g.beginPath();g.ellipse(0,0,3.5*zoom,1.8*zoom,0,0,Math.PI*2);g.fill();g.restore();}
 if(used>=limit)break;
}
const allowed=lifeAllowed(weatherFrame,fxNight*.44);
const forest=W.sceneId==='forest',butterflies=forest?[[8,8],[16,16],[24,10]]:butterflyZones,birds=forest?[[10,9],[22,16]]:birdZones;
// Small butterflies travel in short loops around fixed park locations, never change collision.
for(let i=0;i<(allowed.butterflies?butterflies.length:0);i++){const [x,y]=butterflies[i],q=P(x,y),phase=t/1100+i*2.2,bx=q[0]+Math.cos(phase)*28*zoom,by=q[1]-(24+Math.sin(phase*1.3)*10)*zoom;if(bx<-12||bx>width+12||by<-12||by>height+12)continue;const flap=(.35+.65*Math.abs(Math.sin(t/65+i)))*5*zoom;g.save();g.translate(bx,by);g.rotate(Math.sin(phase)*.4);g.fillStyle=['#f8c77c','#d2a4ed','#fff0b7'][i%3];for(const side of [-1,1]){g.beginPath();g.ellipse(side*flap*.62,-1*zoom,flap,3.2*zoom,side*.55,0,Math.PI*2);g.fill();}g.strokeStyle='#6c5361';g.lineWidth=zoom;g.beginPath();g.moveTo(0,-3*zoom);g.lineTo(0,3*zoom);g.stroke();g.restore();}
// Coastal and pond birds: continuous elliptical flights, subtle wing beats.
for(let i=0;i<(allowed.birds?birds.length:0);i++){const [x,y]=birds[i],phase=t/5100+i*1.7,q=P(x+Math.cos(phase)*2.1,y+Math.sin(phase)*1.1,95+Math.sin(phase*2)*7);if(q[0]<-25||q[0]>width+25||q[1]<-25||q[1]>height+25)continue;const flap=Math.sin(t/115+i)*4*zoom;g.strokeStyle='#f8f5e8';g.lineWidth=2.1*zoom;g.lineCap='round';g.beginPath();g.moveTo(q[0]-10*zoom,q[1]-flap);g.quadraticCurveTo(q[0]-5*zoom,q[1]-5*zoom,q[0],q[1]);g.quadraticCurveTo(q[0]+5*zoom,q[1]-5*zoom,q[0]+10*zoom,q[1]-flap);g.stroke();}
g.restore();}
function status(){return Array.from(records,([id,a])=>{const s=sources.get(a.facade?.src),p=sources.get(a.premium?.src),selected=premiumReady(a,p)?a.premium:facadeReady(a,s)?a.facade:a;return {id,src:selected.src,state:sources.get(selected.src)?.state||'idle',facing:selected.facing||a.facade?.facing,facadeState:s?.state||'idle',premiumState:p?.state||'idle'};});}
const buildingAnchors={shop:[.50,.85],games:[.50,.85],cafe:[.50,.85],atelier:[.50,.85],library:[.50,.86],townhall:[.50,.86],'house-blue':[.50,.85],'house-red':[.50,.85]};
const trees=['tree-cherry','tree-wisteria','tree-green','tree-gold','tree-pine','tree-maple'];const flowersList=['shrub-pink','shrub-blue','daisies','shrub-green'];
function hash(id){let h=2166136261;for(const c of String(id))h=Math.imul(h^c.charCodeAt(0),16777619);return h>>>0;}
function specFor(o,world=root.KekipCity){const n=hash(o.id);let category,id,width,groundDepth,ratio;
if(o.kind==='building'){category='buildings';id=['shop','games','cafe','atelier','library','townhall'].includes(o.id)?o.id:o.style==='house'||/^house/.test(o.id)?(n%2?'house-blue':'house-red'):null;width=48*(o.w+o.h)*.88;ratio=1.1;}
else if(o.kind==='tree'){category='nature';id=trees.includes(o.species)?o.species:trees[n%trees.length];const scale=o.visualScale||1;width=(id==='tree-pine'?90:142)*scale;groundDepth=(id==='tree-cherry'||id==='tree-wisteria'?12:3)*scale;ratio=1.6;}
else if(o.kind==='bench'){category='furniture';id=o.id.startsWith('plaza')?'bench-modern':'bench-classic';width=102;groundDepth=10;ratio=.75;}
else if(o.kind==='lamp'){category='furniture';id=o.y>=15&&o.y<=22?'lamp-double':'lamp-single';width=id==='lamp-double'?66:42;groundDepth=3;ratio=3;}
else if(o.kind==='planter'){category='furniture';id='planter';width=o.plazaStyle==='flowers'?68:Math.max(49,(o.w+o.h)*37);groundDepth=7;ratio=.7;}
else if(o.kind==='bin'){category='furniture';id='bin';width=30;groundDepth=3;ratio=1.7;}
else if(o.kind==='bike'){category='furniture';id='bike';width=79;groundDepth=4;ratio=1;}
else if(o.kind==='fountain'){category='social';id='fountain';width=48*(o.w+o.h)*(o.id==='city-fountain'?1.02:.92);groundDepth=o.id==='city-fountain'?34:30;ratio=1.05;}
else if(o.kind==='waterfall'){category='social';id='waterfall';width=250;groundDepth=25;ratio=1;}
else if(o.kind==='cafeTable'){category='social';id='cafe-table';width=110;groundDepth=12;ratio=1.3;}
else if(o.kind==='gazebo'){category='social';id='gazebo';width=265;groundDepth=32;ratio=1.2;}
else if(o.kind==='arch'){category='social';id='garden-arch';width=135;groundDepth=8;ratio=1.3;}
else if(o.kind==='market'){category='social';id='market-stall';width=155;groundDepth=12;ratio=1.3;}
else if(o.kind==='notice'){category='furniture';id='notice';width=88;groundDepth=7;ratio=1.3;}
else if(o.kind==='clock'){category='furniture';id='clock';width=50;groundDepth=3;ratio=3;}
else if(o.kind==='rack'){category='furniture';id='bike-rack';width=123;groundDepth=10;ratio=1;}
// Signs and walkable pier retain original art until aligned with the world.
if(!id)return null;const anchor=category==='buildings'?buildingAnchors[id]:null;return {src:path(category,id),width,groundDepth,ratio,...(category==='buildings'?{buildingFX:id,entry:o.entry,facade:facadeSpec(o,id,width,world),premium:premiumSpec(o,world)}:{}),...(waterFX[id]?{waterFX:id}:{}),...(o.kind==='tree'?{wind:id==='tree-pine'?.009:.015,petals:id==='tree-cherry'||id==='tree-wisteria'}:{}),...(anchor?{anchorX:anchor[0],anchorY:anchor[1]}:{})};}
function bindWorld(world){let count=0;for(const o of world.objects){const a=specFor(o,world);if(a){register(o.id,a);count++;}}for(const b of world.landscapeBeds||[])register(b.id,{src:path('nature',b.species),width:42*b.visualScale,anchorY:.88,ratio:1});for(const id of flowersList)register('flora:'+id,{src:path('nature',id),width:31,anchorY:.88,ratio:1});register('water:lilies',{src:path('nature','water-lilies'),width:48,anchorY:.55,ratio:1});register('water:reeds',{src:path('nature','rocks-reeds'),width:53,anchorY:.90,ratio:1.3});return count;}
const surfaceCache=new Map();
function terrainId(type,x,y){if(root.KekipCity?.surface){if(!Number.isInteger(x)||!Number.isInteger(y))return root.KekipCity.surface(x,y);const key=x+':'+y;if(!surfaceCache.has(key))surfaceCache.set(key,root.KekipCity.surface(x,y));return surfaceCache.get(key);}if(type==='plaza')return 'plaza';if(type==='street')return y>=36&&y<=37?'cobble':'paving';return 'grass';}
const mod=(n,m)=>((n%m)+m)%m;
function terrainTile(type,x,y,override){const id=override||terrainId(type,x,y),span=id==='plaza'?4:id==='grass'?3:4;const s=source(path('terrain',id));if(s.state!=='ready')return null;const u=mod(x,span),v=mod(y,span),key=id+':'+u+':'+v;if(tiles.has(key)){const c=tiles.get(key);tiles.delete(key);tiles.set(key,c);return c;}const c=document.createElement('canvas');c.width=98;c.height=50;const h=c.getContext('2d');h.setTransform(48,24,-48,24,49,1);const im=s.image,sw=im.naturalWidth/span,sh=im.naturalHeight/span;h.drawImage(im,u*sw,v*sh,sw,sh,0,0,1,1);tiles.set(key,c);if(tiles.size>160)tiles.delete(tiles.keys().next().value);return c;}


/* 17.0.2 – connected stone streets. Visual only; the walk grid remains authoritative.
   Render detail in cached tile canvases, not a new per-frame layer. */
const streetDirections=[[0,-1],[1,0],[0,1],[-1,0]];
const streetPalettes=Object.freeze({
 central:{tint:'#b4a89c',joint:'#796d65',curb:'#e5d9c6',shade:'#837467',band:'#d3c0a6'},
 residential:{tint:'#c7af92',joint:'#8a755f',curb:'#e9ddcb',shade:'#95816e',band:'#e0cdb0'},
 waterfront:{tint:'#acb9b6',joint:'#788e8d',curb:'#e8e4d2',shade:'#849697',band:'#e5d4b0'},
 park:{tint:'#c5b18c',joint:'#8b795f',curb:'#ded1b2',shade:'#938565',band:'#d8c69c'}
});
function streetJunctions(world){
 if(typeof world.walkClass!=='function')return [];
 const horizontal=(world.roads||[]).filter(r=>r.w>=r.h*2),vertical=(world.roads||[]).filter(r=>r.h>=r.w*2);
 const out=[];
 for(const a of horizontal)for(const b of vertical){
  const x0=Math.max(a.x,b.x),y0=Math.max(a.y,b.y),x1=Math.min(a.x+a.w,b.x+b.w),y1=Math.min(a.y+a.h,b.y+b.h);
  if(x1-x0<1||y1-y0<1)continue;
  const x=Math.floor((x0+x1)/2),y=Math.floor((y0+y1)/2);
  if(world.walkClass(x+.5,y+.5)!=='road'||world.surface(x+.5,y+.5)!=='paving')continue;
  if(out.some(j=>Math.hypot(j.x-x,j.y-y)<3))continue;
  out.push({x,y,x0,y0,x1,y1});
 }
 return out;
}
let streetWorld=null,streetJunctionList=[],streetProfiles=new Map(),streetTileCache=new Map();
function resetStreetCache(){streetWorld=null;streetJunctionList=[];streetProfiles.clear();streetTileCache.clear();}
function streetProfile(world,x,y,junctions){
 if(!world||typeof world.walkClass!=='function'||!Number.isInteger(x)||!Number.isInteger(y))return null;
 const type=world.walkClass(x+.5,y+.5),surface=world.surface(x+.5,y+.5);
 if(!['road','sidewalk','path'].includes(type)||!['paving','cobble','park-path'].includes(surface))return null;
 const district=world.districtAt?.(x+.5,y+.5);
 const nearWater=y>=32&&typeof world.shoreX==='function'&&world.shoreX(y)-(x+.5)<=7;
 const palette=type==='path'?'park':nearWater?'waterfront':district==='homes'||district==='south-residential'?'residential':'central';
 let inner=0,outer=0,linked=0;
 for(let i=0;i<4;i++){
  const [dx,dy]=streetDirections[i],nx=x+dx+.5,ny=y+dy+.5,other=world.walkClass(nx,ny),s=world.surface(nx,ny);
  const connected=['paving','cobble','park-path','plaza','wood-terrace'].includes(s);
  if(connected)linked|=1<<i;
  if(type==='sidewalk'&&other==='road'&&s==='paving')inner|=1<<i;
  if(!connected)outer|=1<<i;
 }
 const junction=type==='road'?(junctions||streetJunctions(world)).find(j=>x>=j.x0&&x<j.x1&&y>=j.y0&&y<j.y1):null;
 return {type,palette,inner,outer,linked,junction:!!junction,center:!!junction&&x===junction.x&&y===junction.y,parity:(x+y)&1};
}
function currentStreetProfile(world,x,y){
 if(world.objects!==streetWorld){resetStreetCache();streetWorld=world.objects;streetJunctionList=streetJunctions(world);}
 const key=x+':'+y;
 if(!streetProfiles.has(key))streetProfiles.set(key,streetProfile(world,x,y,streetJunctionList));
 return streetProfiles.get(key);
}
function streetSignature(p){return p?[p.type,p.palette,p.inner,p.outer,+p.junction,+p.center,p.parity].join(':'):'';}
function edgeRect(ctx,i,inset,thickness,color){
 ctx.fillStyle=color;
 if(i===0)ctx.fillRect(0,inset,1,thickness);
 else if(i===1)ctx.fillRect(1-inset-thickness,0,thickness,1);
 else if(i===2)ctx.fillRect(0,1-inset-thickness,1,thickness);
 else ctx.fillRect(inset,0,thickness,1);
}
function paintStreetTile(ctx,p){
 if(!p)return;
 const pal=streetPalettes[p.palette]||streetPalettes.central;
 ctx.save();ctx.setTransform(48,24,-48,24,49,1);ctx.beginPath();ctx.rect(0,0,1,1);ctx.clip();
 // Preserve the texture underneath a gentle district-specific material tint.
 ctx.globalAlpha=p.type==='sidewalk'?.29:p.junction?.25:.13;ctx.fillStyle=pal.tint;ctx.fillRect(0,0,1,1);ctx.globalAlpha=1;
 // Staggered cut-stone joints. All seams meet at the same shared tile coordinates.
 ctx.strokeStyle=pal.joint;ctx.globalAlpha=p.type==='sidewalk'?.30:.16;ctx.lineWidth=.009;
 const rows=p.type==='sidewalk'?3:p.type==='path'?2:2;
 ctx.beginPath();for(let j=1;j<rows;j++){ctx.moveTo(0,j/rows);ctx.lineTo(1,j/rows);}
 for(let j=0;j<rows;j++){const offset=(j+p.parity)%2?.25:0;for(let i=0;i<2;i++){const x=.25+i*.5+offset;if(x>=1)continue;ctx.moveTo(x,j/rows);ctx.lineTo(x,(j+1)/rows);}}ctx.stroke();ctx.globalAlpha=1;
 for(let i=0;i<4;i++){
  if(p.inner&(1<<i)){
   edgeRect(ctx,i,0,.14,pal.shade);edgeRect(ctx,i,.025,.10,pal.curb);
   edgeRect(ctx,i,.135,.018,pal.band);
   // Small transverse joints along the curb stones.
   ctx.fillStyle=pal.joint;ctx.globalAlpha=.26;
   if(i===0||i===2){const y=i===0?.025:.875;ctx.fillRect(.33,y,.012,.10);ctx.fillRect(.66,y,.012,.10);}
   else{const x=i===3?.025:.875;ctx.fillRect(x,.33,.10,.012);ctx.fillRect(x,.66,.10,.012);}ctx.globalAlpha=1;
  }else if(p.outer&(1<<i)){
   edgeRect(ctx,i,0,.065,pal.shade);edgeRect(ctx,i,.019,.046,pal.band);
  }
 }
 if(p.junction){
  // A quieter band of paving distinguishes the intersection from ordinary road.
  ctx.globalAlpha=.16;ctx.fillStyle=pal.band;ctx.fillRect(0,0,1,1);ctx.globalAlpha=1;
  if(p.center){
   // Small inlaid stone compass, no lane markings in this pedestrian-only town.
   ctx.fillStyle='#8e7c69';ctx.globalAlpha=.70;ctx.beginPath();ctx.moveTo(.5,.12);ctx.lineTo(.88,.5);ctx.lineTo(.5,.88);ctx.lineTo(.12,.5);ctx.closePath();ctx.fill();
   ctx.fillStyle='#e8dac4';ctx.beginPath();ctx.moveTo(.5,.18);ctx.lineTo(.82,.5);ctx.lineTo(.5,.82);ctx.lineTo(.18,.5);ctx.closePath();ctx.fill();
   ctx.fillStyle='#a99a86';ctx.beginPath();ctx.moveTo(.5,.31);ctx.lineTo(.69,.5);ctx.lineTo(.5,.69);ctx.lineTo(.31,.5);ctx.closePath();ctx.fill();ctx.globalAlpha=1;
  }
 }
 ctx.restore();
}
function streetTerrainTile(baseTile,profile,id,x,y){
 if(!baseTile||!profile)return baseTile;
 const span=id==='grass'?3:4,key=id+':'+mod(x,span)+':'+mod(y,span)+':'+streetSignature(profile);
 if(streetTileCache.has(key)){const c=streetTileCache.get(key);streetTileCache.delete(key);streetTileCache.set(key,c);return c;}
 const cv=root.document.createElement('canvas');cv.width=98;cv.height=50;const ctx=cv.getContext('2d');
 if(!ctx)return baseTile;ctx.drawImage(baseTile,0,0);paintStreetTile(ctx,profile);
 streetTileCache.set(key,cv);if(streetTileCache.size>320)streetTileCache.delete(streetTileCache.keys().next().value);return cv;
}
function streetStatus(){return {profiles:streetProfiles.size,tiles:streetTileCache.size,junctions:streetJunctionList.length};}


/* A continuous inlaid stone courtyard, clipped and cached per tile. */
const plazaTiles=new Map();
function plazaProfile(world,x,y){
 if(!world.plazaTile?.(x,y))return null;
 const p=world.plazaPlan,c=p.center,b=p.bounds,dx=x+.5-c.x,dy=y+.5-c.y;
 const edge=x===b.x||x===b.x+b.w-1||y===b.y||y===b.y+b.h-1;
 return {x,y,dx,dy,edge,axis:(Math.abs(dx)<1||Math.abs(dy)<.55),center:Math.hypot(dx,dy)<2.9};
}
function paintPlazaTile(ctx,p,plan){
 if(!p)return;
 const b=plan.bounds,c=plan.center,pal=plan.palette;
 ctx.save();ctx.setTransform(48,24,-48,24,49,1);ctx.beginPath();ctx.rect(0,0,1,1);ctx.clip();
 ctx.globalAlpha=.55;ctx.fillStyle=pal.stone;ctx.fillRect(0,0,1,1);ctx.globalAlpha=1;
 // World-anchored checker and continuous inlays; adjacent tiles share coordinates.
 ctx.translate(-p.x,-p.y);
 ctx.fillStyle=(p.x+p.y)%2?'#f0dfc8':'#a98f9d';ctx.globalAlpha=.15;ctx.fillRect(p.x,p.y,1,1);ctx.globalAlpha=1;
 ctx.strokeStyle='#aa998b';ctx.lineWidth=.018;ctx.globalAlpha=.50;ctx.strokeRect(p.x+.015,p.y+.015,.97,.97);ctx.globalAlpha=1;
 // Wide inset border, interrupted only at the actual main north/south corridors.
 ctx.strokeStyle=pal.inlay;ctx.lineWidth=.11;ctx.strokeRect(b.x+.16,b.y+.16,b.w-.32,b.h-.32);
 ctx.strokeStyle=pal.gold;ctx.lineWidth=.035;ctx.strokeRect(b.x+.31,b.y+.31,b.w-.62,b.h-.62);
 // North-south avenue and two cross ribbons, below character depth.
 ctx.fillStyle='#eedec9';ctx.globalAlpha=.26;ctx.fillRect(c.x-.65,b.y,.0+1.3,b.h);ctx.fillRect(b.x,c.y-.42,b.w,.84);ctx.globalAlpha=1;
 ctx.strokeStyle=pal.gold;ctx.lineWidth=.035;for(const x of [c.x-.73,c.x+.73]){ctx.beginPath();ctx.moveTo(x,b.y);ctx.lineTo(x,b.y+b.h);ctx.stroke();}
 // A geometric civic medallion in paving around the existing crystal fountain.
 function diamond(radius){ctx.beginPath();ctx.moveTo(c.x,c.y-radius);ctx.lineTo(c.x+radius,c.y);ctx.lineTo(c.x,c.y+radius);ctx.lineTo(c.x-radius,c.y);ctx.closePath();}
 ctx.fillStyle='#a893b0';ctx.globalAlpha=.34;diamond(2.65);ctx.fill();ctx.globalAlpha=1;ctx.strokeStyle=pal.inlay;ctx.lineWidth=.09;diamond(2.65);ctx.stroke();
 ctx.strokeStyle=pal.gold;ctx.lineWidth=.06;diamond(2.40);ctx.stroke();ctx.strokeStyle='#f2e4cf';ctx.lineWidth=.07;diamond(2.15);ctx.stroke();
 // Four accent stone rosettes at diagonal corners outside the central fountain.
 for(const [x,y] of [[12.5,16.5],[22.5,16.5],[12.5,21.5],[22.5,21.5]]){
  ctx.beginPath();ctx.moveTo(x,y-.38);ctx.lineTo(x+.38,y);ctx.lineTo(x,y+.38);ctx.lineTo(x-.38,y);ctx.closePath();ctx.fillStyle='#c5b2c7';ctx.fill();ctx.strokeStyle=pal.gold;ctx.lineWidth=.035;ctx.stroke();
 }
 ctx.restore();
}
function plazaTerrainTile(baseTile,profile,plan){
 if(!baseTile||!profile)return baseTile;
 const key=profile.x+':'+profile.y;
 if(plazaTiles.has(key))return plazaTiles.get(key);
 const cv=root.document.createElement('canvas');cv.width=98;cv.height=50;const ctx=cv.getContext('2d');if(!ctx)return baseTile;ctx.drawImage(baseTile,0,0);paintPlazaTile(ctx,profile,plan);plazaTiles.set(key,cv);if(plazaTiles.size>180)plazaTiles.delete(plazaTiles.keys().next().value);return cv;
}
function plazaStatus(){return {cachedTiles:plazaTiles.size};}


const gardenTiles=new Map();
function gardenProfile(world,x,y){
 if(!world.gardenPathAt?.(x+.5,y+.5))return null;
 let edges=0;for(let i=0;i<4;i++){const [dx,dy]=streetDirections[i];if(!world.gardenPathAt(x+dx+.5,y+dy+.5)&&!world.pedestrianAt?.(x+dx+.5,y+dy+.5))edges|=1<<i;}return {edges};
}
function gardenTerrainTile(baseTile,p,x,y){
 if(!baseTile||!p)return baseTile;
 const key=mod(x,4)+':'+mod(y,4)+':'+p.edges;
 if(gardenTiles.has(key))return gardenTiles.get(key);
 const cv=root.document.createElement('canvas');cv.width=98;cv.height=50;const ctx=cv.getContext('2d');if(!ctx)return baseTile;
 ctx.drawImage(baseTile,0,0);ctx.save();ctx.setTransform(48,24,-48,24,49,1);ctx.beginPath();ctx.rect(0,0,1,1);ctx.clip();
 ctx.globalAlpha=.18;ctx.fillStyle='#c9bd98';ctx.fillRect(0,0,1,1);ctx.globalAlpha=1;
 for(let i=0;i<4;i++)if(p.edges&(1<<i)){edgeRect(ctx,i,0,.09,'#889b6e');edgeRect(ctx,i,.07,.025,'#d2c8a6');}
 ctx.restore();gardenTiles.set(key,cv);if(gardenTiles.size>128)gardenTiles.delete(gardenTiles.keys().next().value);return cv;
}

function depth(o){return o.x+o.y+(o.w||0)/2+(o.h||0)/2;}
function bounds(o){const w=(o.w||0)/2,h=(o.h||0)/2;return {l:o.x-w,r:o.x+w,t:o.y-h,b:o.y+h};}
function relative(a,b){const A=bounds(a),B=bounds(b),e=1e-6;const ab=A.r<=B.l+e||A.b<=B.t+e,ba=B.r<=A.l+e||B.b<=A.t+e;return ab&&!ba?-1:ba&&!ab?1:0;}
function orderScene(items){const list=items.slice().sort((a,b)=>depth(a)-depth(b)||String(a.id||'').localeCompare(String(b.id||''))),n=list.length,edges=Array.from({length:n},()=>[]),ind=new Uint16Array(n),used=new Uint8Array(n),out=[];
// Only compare potentially overlapping horizontal projections. This avoids unrelated long-range constraints.
for(let i=0;i<n;i++)for(let j=i+1;j<n;j++){const a=list[i],b=list[j],reach=((a.w||0)+(a.h||0)+(b.w||0)+(b.h||0))/2+2;if(Math.abs((a.x-a.y)-(b.x-b.y))>reach)continue;const r=relative(a,b);if(!r)continue;const u=r<0?i:j,v=r<0?j:i;edges[u].push(v);ind[v]++;}
for(let k=0;k<n;k++){let i=list.findIndex((_,j)=>!used[j]&&!ind[j]);if(i<0)i=list.findIndex((_,j)=>!used[j]);used[i]=1;out.push(list[i]);for(const j of edges[i])if(ind[j])ind[j]--;}
return out;}
let sceneKey='',sceneOrder=[];
function cachedOrder(items){const actor=items.find(o=>o.id==='@actor');const staticItems=items.filter(o=>o!==actor);const key=staticItems.map(o=>o.id+','+o.x+','+o.y+','+(o.w||0)+','+(o.h||0)).join('|')+'@'+(actor?staticItems.map(o=>{const reach=((o.w||0)+(o.h||0))/2+2;const rel=Math.abs((actor.x-actor.y)-(o.x-o.y))>reach?0:relative(actor,o);const rank=depth(actor)-depth(o)||actor.id.localeCompare(o.id);return (rank<0?'a':'b')+(rel+1);}).join(''):'seat');if(key!==sceneKey){sceneKey=key;sceneOrder=orderScene(items).map(o=>o.id==='@actor'?null:o);}return sceneOrder.map(o=>o===null?actor:o);}

/* Temporary directional bench geometry. Premium sprite families follow in
   18.0.5; four-sided geometry keeps seat and solid bounds aligned now. */
const seatPalettes={park:['#d9b582','#aa8058','#795e49'],square:['#c8b7d2','#9585ac','#665b79'],coast:['#d5c7ae','#a99c85','#637f88'],home:['#c99c79','#9a755c','#655347']};
function benchParts(o){
 const [dx,dy]=({east:[1,0],west:[-1,0],north:[0,-1],south:[0,1]})[o.facing]||[0,1];
 const horizontal=dy!==0,at=(u,v)=>({x:o.x-dy*u+dx*v,y:o.y+dx*u+dy*v}),piece=(u,v,w,h,z,kind)=>({...at(u,v),w:horizontal?w:h,h:horizontal?h:w,z,kind});
 const base=[],back=[];
 for(const u of [-.73,.73])for(const v of [-.23,.23])base.push(piece(u,v,.11,.11,15,'metal'));
 for(let i=0;i<4;i++)base.push(piece(0,-.27+i*.18,1.8,.15,17,'seat'));
 for(const u of [-.73,.73])back.push(piece(u,-.30,.10,.10,38,'metal'));
 for(let i=0;i<3;i++)back.push(piece(0,-.30,1.8,.075,23+i*6,'back'));
 return {base,back,foreground:dx<0||dy<0,anchor:at(0,.10),dir:dy>0||dx<0?'left':'right'};
}
function paintBenchParts(o,parts){
 const pal=seatPalettes[o.seatStyle]||seatPalettes.park;
 for(const q of parts){
  if(q.kind==='metal')box(q,q.z,['#8b898c','#666670','#52535c']);
  else if(q.kind==='seat'){box(q,q.z,pal);tile(q.x-q.w/2,q.y-q.h/2,q.w,q.h,pal[0],q.z+.35);}
  else{const x=q.x-q.w/2,y=q.y-q.h/2,u=x+q.w,v=y+q.h,z=q.z;
   poly([P(x,v,z-4),P(u,v,z-4),P(u,v,z),P(x,v,z)],pal[1]);poly([P(u,y,z-4),P(u,v,z-4),P(u,v,z),P(u,y,z)],pal[2]);tile(x,y,q.w,q.h,pal[0],z);}
 }
}
function paintDirectionalBench(o,t,seated){
 const parts=benchParts(o),q=P(o.x,o.y);
 ellipse(q[0],q[1],48,19,'#33413829');
 if(!parts.foreground)paintBenchParts(o,parts.back);
 paintBenchParts(o,parts.base);
 if(seated)paintActor(t,0,0,0,o);
 if(parts.foreground)paintBenchParts(o,parts.back);
}

function seatPoint(o,x,y,z){const a=records.get(o.id),s=a&&sources.get(a.src);if(s?.state!=='ready')return null;const r=geometry(a,s.image,x,y,z);const modern=a.src.includes('bench-modern');return [r.x+r.w*(modern?.54:.53),r.y+r.h*(modern?.72:.70)];}
function paintActor(t,dx,dy,dt,seat){let [x,y]=seat?P(seat.x,seat.y,16):P(p.x,p.y);if(seat){if(seat.facing){const q=benchParts(seat).anchor;[x,y]=P(q.x,q.y,17);}else{const q=P(seat.x,seat.y),v=seatPoint(seat,q[0],q[1],zoom);if(v)[x,y]=v;}}else ellipse(x,y,17,8,'#273b3688');const im=cityFrame(t,dx,dy,dt);if(im){const w=CITY_SCALE.avatar*zoom,h=w*CITY_SCALE.frameHeight/CITY_SCALE.frameWidth;g.drawImage(im,x-w/2,y-h*CITY_SCALE.foot/CITY_SCALE.frameHeight,w,h);}else{g.fillStyle='#8057b4';g.fillRect(x-12*zoom,y-41*zoom,24*zoom,37*zoom);ellipse(x,y-53*zoom,16,16,'#f1c6a6');}}
function paintPond(o,t){const l=o.x-o.w/2,u=o.y-o.h/2;const center=P(o.x,o.y);if(center[0]<-o.w*96*zoom-100||center[0]>width+o.w*96*zoom+100||center[1]<-o.h*72*zoom-100||center[1]>height+o.h*72*zoom+100)return;
 tile(l-.32,u-.32,o.w+.64,o.h+.64,'#a9a487');tile(l-.18,u-.18,o.w+.36,o.h+.36,'#d9c9a5');tile(l,u,o.w,o.h,'#5799ad');
 for(let x=l;x<l+o.w;x++)for(let y=u;y<u+o.h;y++){const q=P(x,y);if(q[0]<-110||q[0]>width+110||q[1]<-60||q[1]>height+60)continue;const c=terrainTile('grass',x,y,'pond-water');if(c)g.drawImage(c,q[0]-49*zoom,q[1]-zoom,98*zoom,50*zoom);}
 const tt=fxReduced?0:t;for(let i=0;i<(quality===0?10:quality===1?18:30);i++){const xx=l+.35+(i*1.73)%(o.w-.7),yy=u+.35+(i*2.31)%(o.h-.7),f=.5+.5*Math.sin(tt/950+i);tile(xx,yy,.22+.32*f,.025,'rgba(213,248,247,'+(.10+.20*f)+')');}
 for(let i=0;i<7;i++){const xx=l+.8+(i*2.17)%(o.w-1.6),yy=u+1.9+(i*3.19)%(o.h-2.7),q=P(xx,yy),bob=fxReduced?0:Math.sin(t/1100+i)*1.7*zoom;if(!draw(g,'water:lilies',q[0],q[1]+bob,zoom)){ellipse(q[0],q[1],8,4,'#79a879');}if(!fxReduced){const f=waterPhase(t,i);g.beginPath();g.ellipse(q[0],q[1]+bob,(13+f*13)*zoom,(5+f*6)*zoom,0,0,Math.PI*2);g.strokeStyle='rgba(220,250,248,'+(.20*(1-f))+')';g.lineWidth=zoom;g.stroke();}}
 for(let i=0;i<6;i++){const q=P(l+1+i*(o.w-2)/5,u+o.h+.12);if(!draw(g,'water:reeds',q[0],q[1],zoom))ellipse(q[0],q[1],7,4,'#729166');}}
// Water is a cached ground texture; only visible shoreline foam and glints animate.
function paintCoast(t,b){if(W.sceneId==="forest"||!W.isSea)return;if(fxReduced)t=0;const lo=Math.max(0,b.minY),hi=Math.min(W.HEIGHT,b.maxY);for(let y=lo;y<hi;y++){
 const edge=W.shoreX(y);const q=P(edge,y);if(q[0]<-240||q[0]>width+240||q[1]<-150||q[1]>height+150)continue;
 const swell=.12+.08*Math.sin(t/850+y*.5);tile(edge-.10,y,.12+swell,1,'#e5f8e889');tile(edge+.24+swell,y,.07,.94,'#b5e9e788');
}for(let x=Math.max(60,b.minX);x<b.maxX;x+=quality===0?4:2)for(let y=lo;y<hi;y+=quality===0?4:2){if(!W.isSea(x+.3,y+.3))continue;const q=P(x,y);if(q[0]<-100||q[0]>width+100||q[1]<-70||q[1]>height+70)continue;const f=.5+.5*Math.sin(t/1050+x*.7+y*.37);tile(x+.14,y+.24,.34+.48*f,.04,'rgba(217,251,248,'+(.12+.22*f)+')');}}

const coastTiles=new Map();
function coastTerrainTile(baseTile,p,x,y){
 if(!baseTile||!p)return baseTile;
 const key=[p.kind,p.band,p.variation,mod(x,4),mod(y,4)].join(':');
 if(coastTiles.has(key))return coastTiles.get(key);
 const cv=root.document.createElement('canvas');cv.width=98;cv.height=50;const ctx=cv.getContext('2d');if(!ctx)return baseTile;
 ctx.drawImage(baseTile,0,0);ctx.save();ctx.setTransform(48,24,-48,24,49,1);ctx.beginPath();ctx.rect(0,0,1,1);ctx.clip();
 if(p.kind==='sand'){
  ctx.globalAlpha=.23;ctx.fillStyle=p.band===0?'#b6aa89':'#f2dfb4';ctx.fillRect(0,0,1,1);ctx.globalAlpha=1;
  for(let i=0;i<8;i++){const u=((i*19+p.variation*7)%83)/100+.08,v=((i*31+p.variation*13)%83)/100+.08;ctx.fillStyle=i%3?'#c7b28766':'#f9ebccaa';ctx.fillRect(u,v,.025+(i%3)*.01,.018);}
 }else{
  ctx.globalAlpha=.28;ctx.fillStyle='#d8dfd9';ctx.fillRect(0,0,1,1);ctx.globalAlpha=1;ctx.strokeStyle='#9aa9a3';ctx.lineWidth=.018;ctx.strokeRect(.02,.02,.96,.96);
  if(p.band===3){edgeRect(ctx,1,0,.12,'#9f9787');edgeRect(ctx,1,.02,.075,'#f2e6c8');}
  if(p.band===4){ctx.fillStyle='#7eaaa9';ctx.globalAlpha=.4;ctx.fillRect(.44,0,.12,1);ctx.globalAlpha=1;}
 }
 ctx.restore();coastTiles.set(key,cv);if(coastTiles.size>128)coastTiles.delete(coastTiles.keys().next().value);return cv;
}
function coastBoatPose(o,t,reduced=false){const phase=reduced?0:t/1300+hash(o.id)%17;return {x:o.x+.08*Math.sin(phase),y:o.y+.05*Math.cos(phase),bob:reduced?0:2*Math.sin(phase)};}
function coastShape(ctx,pts,color){ctx.beginPath();for(let i=0;i<pts.length;i++){if(i)ctx.lineTo(...pts[i]);else ctx.moveTo(...pts[i]);}ctx.closePath();ctx.fillStyle=color;ctx.fill();}
function coastEllipse(ctx,x,y,rx,ry,color){ctx.beginPath();ctx.ellipse(x,y,rx,ry,0,0,Math.PI*2);ctx.fillStyle=color;ctx.fill();}
function drawBoat(ctx,o){
 coastEllipse(ctx,0,5,42,13,'#466e8655');
 coastShape(ctx,[[-42,-6],[-30,4],[23,13],[40,0],[32,10],[22,21],[-31,12]],'#635147');
 coastShape(ctx,[[-42,-6],[-20,-18],[40,0],[23,13],[-30,4]],o.color);
 coastShape(ctx,[[-32,-5],[-18,-12],[30,1],[20,7],[-25,0]],'#e5c79b');
 ctx.strokeStyle='#7b6356';ctx.lineWidth=2;for(const v of [-18,0,17]){ctx.beginPath();ctx.moveTo(v-7,-7+v*.22);ctx.lineTo(v+3,3+v*.22);ctx.stroke();}
 if(o.sail){ctx.strokeStyle='#7b6653';ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(0,-1);ctx.lineTo(0,-69);ctx.stroke();coastShape(ctx,[[1,-64],[1,-10],[32,-7]],'#fff1d6');coastShape(ctx,[[-3,-57],[-3,-13],[-23,-17]],'#e2d7e2');}
}
function paintCoastBoat(o,t){const b=coastBoatPose(o,t,fxReduced),q=P(b.x,b.y);if(!lightVisible(q,width,height,130*zoom))return;g.save();g.translate(q[0],q[1]-b.bob*zoom);g.scale(zoom,zoom);drawBoat(g,o);g.restore();}
function drawLighthouse(ctx){
 coastEllipse(ctx,0,3,32,15,'#504f4b33');coastEllipse(ctx,0,0,29,13,'#a49a8d');coastEllipse(ctx,0,-5,29,13,'#e5d7bc');
 const bands=[[-9,24,-35,22,'#e6d9c5','#b7a99a'],[-35,22,-60,19,'#b76c65','#884d4c'],[-60,19,-85,17,'#f1e3ce','#c4b4a1'],[-85,17,-107,15,'#b76c65','#884d4c'],[-107,15,-123,14,'#f1e3ce','#c4b4a1']];
 for(const [bottom,br,top,tr,col,shade] of bands){coastShape(ctx,[[-br,bottom],[-tr,top],[tr,top],[br,bottom]],col);coastShape(ctx,[[0,bottom],[0,top],[tr,top],[br,bottom]],shade);coastEllipse(ctx,0,top,tr,5,col);}
 coastShape(ctx,[[-9,-8],[-9,-28],[-5,-33],[4,-33],[9,-28],[9,-8]],'#64564f');coastShape(ctx,[[-6,-10],[-6,-26],[5,-26],[5,-10]],'#92775e');
 coastEllipse(ctx,0,-122,24,8,'#62596c');coastEllipse(ctx,0,-126,24,8,'#e0c69b');coastShape(ctx,[[-16,-128],[-16,-151],[16,-151],[16,-128]],'#45495a');
 coastShape(ctx,[[-12,-130],[-12,-148],[-2,-148],[-2,-130]],'#ffe7a4');coastShape(ctx,[[2,-130],[2,-148],[12,-148],[12,-130]],'#e1b66b');
 coastShape(ctx,[[-22,-151],[0,-169],[22,-151],[0,-145]],'#665778');coastShape(ctx,[[0,-169],[22,-151],[0,-145]],'#50445e');coastEllipse(ctx,0,-169,2.4,3,'#ddc29a');
}
function paintLighthouse(o){const q=P(o.x,o.y);g.save();g.translate(q[0],q[1]);g.scale(zoom,zoom);drawLighthouse(g);g.restore();}
function paintLighthouseLight(s){if(!s||s.lamps<.02)return;const o=W.objects.find(o=>o.kind==='lighthouse');if(!o)return;const q=P(o.x,o.y,139);if(!lightVisible(q,width,height,105*zoom))return;g.save();g.globalCompositeOperation='screen';softPool(g,q[0],q[1],54*zoom,33*zoom,'255,219,136',s.lamps*.55);softPool(g,q[0],q[1],17*zoom,12*zoom,'255,244,191',s.lamps*.70);g.restore();}

function coastalDeck(o){const l=o.x-o.w/2,u=o.y-o.h/2;tile(l-.04,u-.04,o.w+.08,o.h+.08,'#63452e');for(let i=0;i<28;i++)tile(l+i*o.w/28,u,o.w/28-.018,o.h,i%3===0?'#d6ac77':'#b98b5c');for(const dx of [.08,o.w-.08])for(const dy of [.1,o.h-.1])box({x:l+dx,y:u+dy,w:.12,h:.12},25,['#f0c886','#9a6942','#6a4b35']);for(let i=0;i<7;i++)box({x:l+.15+i*(o.w-.3)/6,y:u+.08,w:.12,h:.12},24,['#e6bd82','#a87648','#765137']);tile(l,u+.045,o.w,.10,'#94633e',20);tile(l,u+o.h-.065,o.w,.065,'#e7c591');for(let i=0;i<7;i++){const x=l+.18+i*(o.w-.36)/6;tile(x,u+.23,.035,.045,'#745743');tile(x,u+o.h-.23,.035,.045,'#745743');}}
const qualityNames=['Düşük','Dengeli','Yüksek'];
function qualityGovernor(initial=2){let level=initial,ema=0,interval=0,count=0,bad=0,good=0;return {sample(work,ms){if(!Number.isFinite(work)||!Number.isFinite(ms)||ms<=0||ms>250)return level;ema=count?ema*.95+work*.05:work;interval=count?interval*.95+ms*.05:ms;count++;if(count<60)return level;const slow=ema>17||interval>25,fast=ema<9&&interval<19;bad=slow?bad+1:0;good=fast?good+1:0;if(bad>=60&&level>0){level--;bad=good=count=0;}else if(good>=240&&level<2){level++;bad=good=count=0;}return level;},get level(){return level;},get work(){return ema;},get interval(){return interval;}};}
let governor=null,quality=2,qualityOverride=-1,qualityLabel=null,frameStamp=-1,paintCount=0;
function perfStatus(){return {level:quality,mode:qualityNames[quality],override:qualityOverride,workMs:governor?.work||0,intervalMs:governor?.interval||0,paintCount,terrainVisits,terrainDraws,street:streetStatus(),plaza:plazaStatus(),optimization:optimizationStatus(),tiles:tiles.size,images:[...sources.values()].filter(s=>s.state==='ready').length};}
function applyQuality(t,ms){if(!governor)governor=qualityGovernor(width<600?1:2);quality=qualityOverride<0?governor.level:qualityOverride;const next=Math.min(root.devicePixelRatio||1,[1,1.5,2][quality]);const cw=Math.round(width*next),ch=Math.round(height*next);if(dpr!==next||g.canvas.width!==cw||g.canvas.height!==ch){dpr=next;g.canvas.width=cw;g.canvas.height=ch;}if(qualityLabel){const label=(qualityOverride<0?'Otomatik · ':'')+qualityNames[quality];if(qualityLabel.textContent!==label)qualityLabel.textContent=label;}}

function cameraBounds(world,camera,w,h,z){
 if(!Number.isFinite(z)||z<=0||!Number.isFinite(w)||!Number.isFinite(h)||!Number.isFinite(camera.x)||!Number.isFinite(camera.y))return world.visible({x:0,y:0},0,0,1);
 const corners=[[-110,-60],[w+110,-60],[-110,h+60],[w+110,h+60]].map(([x,y])=>world.inverse(camera.x+(x-w/2)/z,camera.y+(y-h*.53)/z));
 return {minX:Math.max(0,Math.floor(Math.min(...corners.map(q=>q.x)))-1),maxX:Math.min(world.WIDTH,Math.ceil(Math.max(...corners.map(q=>q.x)))+1),minY:Math.max(0,Math.floor(Math.min(...corners.map(q=>q.y)))-1),maxY:Math.min(world.HEIGHT,Math.ceil(Math.max(...corners.map(q=>q.y)))+1)};
}
let terrainVisits=0,terrainDraws=0,reflectionScene=null,reflectionList=[];
function cachedReflectionSources(world){const key=world.objects;if(key!==reflectionScene){reflectionScene=key;reflectionList=reflectionSources(world);}return reflectionList;}


/* 17.0.8: local, deterministic weather; no external API or physics changes. */
const WEATHER_MODES=['Otomatik','Açık','Yağmur','Kar','Sis','Rüzgârlı'];
const WEATHER_CYCLE=600000,WEATHER_FADE=2400;
const weatherFields=['rain','snow','fog','wind','cloud','wet','cover'];
const weatherPresets=[[0,0,0,.18,.04,0,0],[.83,0,.08,.48,.62,.86,0],[0,.82,.10,.27,.48,0,.72],[0,0,.74,.11,.24,.12,0],[0,0,.035,.91,.19,0,0]];
const weatherKeys=[[0,0,0,0,.18,.04,0,0],[.15,0,0,0,.18,.04,0,0],[.20,.83,0,.08,.48,.62,.5,0],[.31,.83,0,.08,.48,.62,.86,0],[.37,0,0,.24,.20,.23,.78,0],[.46,0,0,.74,.11,.24,.36,0],[.53,0,0,0,.18,.04,0,0],[.59,0,.82,.10,.27,.48,0,.3],[.70,0,.82,.10,.27,.48,0,.72],[.76,0,0,.05,.30,.21,0,.62],[.83,0,0,.035,.91,.19,0,.25],[.92,0,0,0,.18,.04,0,0],[1,0,0,0,.18,.04,0,0]];
const weatherClamp=v=>Math.max(0,Math.min(1,v));
const weatherSmooth=v=>v*v*(3-2*v);
function weatherState(values){const s={};for(let i=0;i<weatherFields.length;i++)s[weatherFields[i]]=weatherClamp(values[i]);return s;}
function weatherAuto(t){const p=((t%WEATHER_CYCLE)+WEATHER_CYCLE)%WEATHER_CYCLE/WEATHER_CYCLE;let i=0;while(i<weatherKeys.length-2&&p>=weatherKeys[i+1][0])i++;const a=weatherKeys[i],b=weatherKeys[i+1],f=weatherSmooth((p-a[0])/(b[0]-a[0]));return weatherState(weatherFields.map((_,i)=>a[i+1]+(b[i+1]-a[i+1])*f));}
function weatherName(s){return s.rain>.18?'Yağmur':s.snow>.18?'Kar':s.fog>.26?'Sis':s.wind>.58?'Rüzgârlı':'Açık';}
function createWeather(){
 let origin=null,last=0,mode=0,transition=null;
 function read(t){
  t=Number.isFinite(t)?Math.max(last,t):last;last=t;if(origin===null)origin=t;
  const s=mode?weatherState(weatherPresets[mode-1]):weatherAuto(t-origin);
  if(transition){const elapsed=t-transition.at;for(const k of weatherFields){const duration=k==='wet'||k==='cover'?(transition.from[k]>s[k]?20000:8000):WEATHER_FADE;const f=weatherSmooth(weatherClamp(elapsed/duration));s[k]=transition.from[k]+(s[k]-transition.from[k])*f;}if(elapsed>=20000)transition=null;}
  return {...s,mode,name:weatherName(s),transitioning:!!transition};
 }
 function setMode(next,t,instant=false){if(!Number.isInteger(next)||next<0||next>=WEATHER_MODES.length)return false;t=Number.isFinite(t)?Math.max(last,t):last;const from=read(t);if(next===mode)return true;mode=next;transition=instant?null:{at:t,from};return true;}
 return {read,setMode,get mode(){return mode;}};
}
let cityWeather=createWeather(),weatherFrame=weatherAuto(0),weatherButton=null;
function weatherBudget(level,mobile,reduced){if(reduced)return {rain:0,snow:0,ripples:0};const k=Math.max(0,Math.min(2,Math.floor(level)||0));return {rain:[44,96,mobile?130:200][k],snow:[24,58,mobile?84:132][k],ripples:[3,8,mobile?10:16][k]};}
function weatherParticle(kind,index,t,w,h,wind){const seed=hash(kind+':'+index),u=(seed%1009)/1009,v=((seed>>>8)%997)/997,rain=kind==='rain',speed=rain?480+seed%230:28+seed%38,phase=t/1000,wrap=(a,m)=>((a%m)+m)%m;return {x:wrap(u*(w+80)+phase*wind*(rain?155:45)+(rain?0:12*Math.sin(phase*.9+v*6.28)),w+80)-40,y:wrap(v*(h+80)+phase*speed,h+80)-40,length:rain?12+seed%13:0,radius:rain?0:1+seed%17/10};}
function weatherGroundKey(s,id){if(id==='pond-water'||id==='pond-shore'||id==='wood-terrace')return id==='wood-terrace'?[Math.round(s.wet*3),0]:[0,0];return [Math.round(s.wet*3),Math.round(s.cover*(id==='grass'?4:2))];}
let weatherTiles=new WeakMap();
function weatherGround(baseTile,s,id){
 if(!baseTile)return baseTile;const [wet,snow]=weatherGroundKey(s,id);if(!wet&&!snow)return baseTile;
 let variants=weatherTiles.get(baseTile);if(!variants){variants=new Map();weatherTiles.set(baseTile,variants);}const key=id+':'+wet+':'+snow;if(variants.has(key))return variants.get(key);
 const cv=root.document.createElement('canvas');cv.width=98;cv.height=50;const ctx=cv.getContext('2d');if(!ctx)return baseTile;
 ctx.drawImage(baseTile,0,0);ctx.save();ctx.setTransform(48,24,-48,24,49,1);ctx.beginPath();ctx.rect(0,0,1,1);ctx.clip();
 if(wet){ctx.fillStyle='rgba(39,65,80,'+(wet*.065)+')';ctx.fillRect(0,0,1,1);if(id!=='grass'){ctx.fillStyle='rgba(181,217,229,'+(wet*.035)+')';ctx.beginPath();ctx.ellipse(.57,.36,.29,.11,-.2,0,Math.PI*2);ctx.fill();}}
 if(snow){ctx.fillStyle='rgba(224,238,242,'+(snow*(id==='grass'?.19:.15))+')';ctx.fillRect(0,0,1,1);}
 ctx.restore();variants.set(key,cv);if(variants.size>4)variants.delete(variants.keys().next().value);return cv;
}
function paintWeatherScreen(ctx,s,t,w,h,level,mobile,reduced,night=0){
 if(w<=0||h<=0)return {rain:0,snow:0};ctx.save();
 if(s.cloud>.01){ctx.fillStyle='rgba(68,82,105,'+(s.cloud*.15)+')';ctx.fillRect(0,0,w,h);}
 if(s.fog>.01){const grad=ctx.createLinearGradient(0,0,0,h);grad.addColorStop(0,'rgba(191,207,213,'+(s.fog*.48)+')');grad.addColorStop(.55,'rgba(204,218,222,'+(s.fog*.19)+')');grad.addColorStop(1,'rgba(196,212,219,'+(s.fog*.31)+')');ctx.fillStyle=grad;ctx.fillRect(0,0,w,h);}
 const b=weatherBudget(level,mobile,reduced),rain=Math.round(b.rain*s.rain),snow=Math.round(b.snow*s.snow);
 if(rain){ctx.beginPath();ctx.strokeStyle='rgba(206,230,244,'+(.42+night*.20)+')';ctx.lineWidth=1.05;for(let i=0;i<rain;i++){const p=weatherParticle('rain',i,t,w,h,s.wind);ctx.moveTo(p.x,p.y);ctx.lineTo(p.x-p.length*(.16+s.wind*.55),p.y-p.length);}ctx.stroke();}
 if(snow){ctx.beginPath();ctx.fillStyle='rgba(246,249,250,.78)';for(let i=0;i<snow;i++){const p=weatherParticle('snow',i,t,w,h,s.wind);ctx.moveTo(p.x+p.radius,p.y);ctx.arc(p.x,p.y,p.radius,0,Math.PI*2);}ctx.fill();}
 ctx.restore();return {rain,snow};
}
function paintWeatherRipples(s,t,b){if(s.rain<.08||fxReduced)return;g.save();const max=weatherBudget(quality,width<600,false).ripples;let used=0;
 for(let i=0;i<max*3&&used<max;i++){const n=hash('rain-ripple:'+i),x=b.minX+n%Math.max(1,b.maxX-b.minX)+.5,y=b.minY+(n>>>8)%Math.max(1,b.maxY-b.minY)+.5;
 if(!['paving','cobble','plaza','park-path'].includes(W.surface(x,y))||!W.free(x,y))continue;const q=P(x,y);if(!lightVisible(q,width,height,15))continue;const f=(t/900+(n%100)/100)%1;g.beginPath();g.ellipse(q[0],q[1],(2+f*9)*zoom,(1+f*4)*zoom,0,0,Math.PI*2);g.strokeStyle='rgba(209,231,239,'+(s.rain*.32*(1-f))+')';g.lineWidth=.8;g.stroke();used++;}g.restore();
}


/* 17.0.9: bounded living-world motion and opt-in procedural ambience. */
const chimneyAnchors={
 'house-blue-south':[.36,.035],'house-blue-east':[.29,.035],
 'house-blue-north':[.70,.035],'house-blue-west':[.70,.035],
 'house-red-south':[.33,.035],'house-red-east':[.28,.035],
 'house-red-north':[.72,.035],'house-red-west':[.73,.035]
};
function chimneyAnchor(a){return a?.facadeBuilding?.startsWith('house-')?chimneyAnchors[a.facadeBuilding+'-'+a.facing]||null:null;}
function smokeSample(t,seed,i,wind){const age=mod(t/3200+i/4+seed%97/97,1);return {age,dx:(.025+.16*wind)*age+.008*Math.sin(age*7+i)*age,dy:-.16*age,radius:.012+.022*age,alpha:.23*Math.sin(Math.PI*age)};}
function paintHouseSmoke(ctx,id,a,r){
 const anchor=chimneyAnchor(a);if(!anchor||fxReduced||weatherFrame.rain>.5)return;
 const seed=hash(id),count=quality===1?2:4;
 for(let i=0;i<count;i++){const s=smokeSample(fxTime,seed,i,weatherFrame.wind),x=r.x+r.w*(anchor[0]+s.dx),y=r.y+r.h*(anchor[1]+s.dy),rad=r.w*s.radius;
  ctx.save();const gr=ctx.createRadialGradient(x,y,0,x,y,rad);gr.addColorStop(0,'rgba(216,224,230,'+s.alpha+')');gr.addColorStop(1,'rgba(216,224,230,0)');ctx.fillStyle=gr;ctx.fillRect(x-rad,y-rad,rad*2,rad*2);ctx.restore();}
}
function signSwing(t,seed,wind,reduced=false){return reduced?0:Math.sin(t/620+seed%97)*(.025+.11*wind);}
function flagShape(t,seed,wind,reduced=false){
 const v=reduced?0:t/220+seed%61,amp=reduced?0:1.1+3.6*wind;
 const pts=[];for(let i=0;i<=5;i++){const x=i*7,y=Math.sin(v-i*.78)*amp*i/5;pts.push([x,y]);}
 return pts.concat(pts.slice().reverse().map(([x,y])=>[x,y+13]));
}
function paintLivingSign(o,t){
 const q=P(o.x,o.y);if(!lightVisible(q,width,height,110*zoom))return;
 ellipse(q[0],q[1],15,7,'#34473e44');box({...o,w:.12,h:.12},70,['#d2b795','#94765b','#735b49']);
 g.save();g.translate(q[0],q[1]-59*zoom);g.rotate(signSwing(t,hash(o.id),weatherFrame.wind,fxReduced));g.scale(zoom,zoom);
 g.strokeStyle='#826f59';g.lineWidth=1.4;g.beginPath();g.moveTo(-22,-8);g.lineTo(-22,2);g.moveTo(22,-8);g.lineTo(22,2);g.stroke();
 g.fillStyle='#604e76';g.fillRect(-31,0,62,19);g.strokeStyle='#d8c4a3';g.lineWidth=1.5;g.strokeRect(-31,0,62,19);g.fillStyle='#fff3db';g.font='bold 9px system-ui';g.textAlign='center';g.fillText(o.label,0,13);g.restore();
 if(o.id==='sign-0'||o.id==='sign-3'||o.id==='coast-sign'){
  g.save();g.translate(q[0]+2*zoom,q[1]-72*zoom);g.scale(zoom,zoom);
  coastShape(g,flagShape(t,hash(o.id),weatherFrame.wind,fxReduced),o.id==='coast-sign'?'#87acbe':'#9979cb');
  g.strokeStyle='#e8d9bd';g.lineWidth=1;g.beginPath();g.moveTo(3,5);g.lineTo(20,5);g.stroke();g.restore();
 }
}
function lifeAllowed(weather,night){return {butterflies:weather.rain<.24&&weather.snow<.20&&weather.wind<.72&&night<.28,birds:weather.rain<.6&&weather.snow<.6&&weather.fog<.58};}
function ambienceMix(district,weather,night,forest=false){
 const coast=['coast','south-coast','sea','pond'].includes(district),green=forest||['park','south-gardens','south-quarter'].includes(district);
 return {noise:Math.min(.85,(coast?.42:green?.16:.10)+weather.wind*.27+weather.rain*.35),cutoff:Math.round((coast?520:green?1100:750)+weather.rain*2200+weather.wind*850),wave:coast?.48:0,birds:(green||coast)&&lifeAllowed(weather,night).birds&&night<.25?.48:0};
}
function createAmbience(makeContext){
 let ctx=null,master=null,noise=null,filter=null,noiseGain=null,on=false,lastUpdate=-Infinity,nextBird=0,generation=0;
 function status(){return {on,available:!!makeContext,context:ctx?.state||'idle'};}
 async function enable(){
  if(!makeContext)return false;const token=++generation;
  try{
   if(!ctx||ctx.state==='closed'){
    ctx=makeContext();master=ctx.createGain();master.gain.value=0;master.connect(ctx.destination);
    const n=Math.floor(ctx.sampleRate*2),buffer=ctx.createBuffer(1,n,ctx.sampleRate),data=buffer.getChannelData(0);
    let seed=12345,low=0;for(let i=0;i<n;i++){seed=(Math.imul(seed,1664525)+1013904223)>>>0;const white=seed/4294967296*2-1;low=.96*low+.04*white;const edge=Math.min(1,i/400,(n-1-i)/400);data[i]=(.55*low+.13*white)*edge;}
    noise=ctx.createBufferSource();noise.buffer=buffer;noise.loop=true;filter=ctx.createBiquadFilter();filter.type='lowpass';filter.frequency.value=750;noiseGain=ctx.createGain();noiseGain.gain.value=0;noise.connect(filter);filter.connect(noiseGain);noiseGain.connect(master);noise.start();
   }
   await ctx.resume();if(token!==generation)return false;if(ctx.state!=='running')throw Error('Audio not running');on=true;master.gain.setTargetAtTime(.24,ctx.currentTime,.15);lastUpdate=-Infinity;nextBird=0;return true;
  }catch(e){on=false;if(ctx){try{await ctx.close()}catch(_){}ctx=null;master=noise=filter=noiseGain=null;}return false;}
 }
 function disable(){generation++;on=false;if(ctx&&master)master.gain.setTargetAtTime(0,ctx.currentTime,.06);}
 function visibility(hidden){if(!ctx||!master)return;master.gain.setTargetAtTime(hidden||!on?0:.24,ctx.currentTime,.08);}
 function update(t,mix,hidden){
  if(!on||!ctx||ctx.state!=='running'||hidden||t-lastUpdate<180)return;lastUpdate=t;
  const now=ctx.currentTime,swell=.86+.14*Math.sin(t/1700)*mix.wave;
  filter.frequency.setTargetAtTime(mix.cutoff,now,.35);noiseGain.gain.setTargetAtTime(mix.noise*swell,now,.35);
  if(mix.birds>.1&&t>=nextBird){nextBird=t+5000+(hash('bird:'+Math.floor(t/1000))%4000);const osc=ctx.createOscillator(),gain=ctx.createGain();osc.type='sine';osc.frequency.setValueAtTime(1750,now);osc.frequency.exponentialRampToValueAtTime(2480,now+.085);osc.frequency.exponentialRampToValueAtTime(1880,now+.20);gain.gain.setValueAtTime(0,now);gain.gain.linearRampToValueAtTime(.035*mix.birds,now+.035);gain.gain.exponentialRampToValueAtTime(.0001,now+.22);osc.connect(gain);gain.connect(master);osc.onended=()=>{osc.disconnect();gain.disconnect();};osc.start(now);osc.stop(now+.24);}
 }
 function dispose(){disable();if(ctx){try{const p=ctx.close();p?.catch?.(()=>{});}catch(_){}ctx=null;master=noise=filter=noiseGain=null;}}
 return {enable,disable,visibility,update,dispose,status};
}
const audioCtor=root.AudioContext||root.webkitAudioContext;
const cityAmbience=createAmbience(audioCtor?()=>new audioCtor():null);


/* 17.0.10: view-space spatial buckets with stable world ordering.
   Exact legacy visibility envelope is retained; no visual LOD deletion. */
const VIEW_CELL=384;
function buildViewIndex(world,list,margin){
 const buckets=new Map();let maximum=0;
 list.forEach((o,i)=>{const q=world.project(o.x,o.y),r=margin(o);maximum=Math.max(maximum,r);const key=Math.floor(q.x/VIEW_CELL)+':'+Math.floor(q.y/VIEW_CELL);let b=buckets.get(key);if(!b)buckets.set(key,b=[]);b.push({o,i,x:q.x,y:q.y,r});});
 return {buckets,maximum,total:list.length};
}
function queryView(index,camera,w,h,z){
 if(!Number.isFinite(z)||z<=0)return {items:[],visits:0};
 const l=camera.x-w/2/z,r=camera.x+w/2/z,t=camera.y-h*.53/z,b=camera.y+h*.47/z,m=index.maximum,found=[];let visits=0;
 for(let x=Math.floor((l-m)/VIEW_CELL);x<=Math.floor((r+m)/VIEW_CELL);x++)for(let y=Math.floor((t-m)/VIEW_CELL);y<=Math.floor((b+m)/VIEW_CELL);y++){
  for(const q of index.buckets.get(x+':'+y)||[]){visits++;if(q.x>=l-q.r&&q.x<=r+q.r&&q.y>=t-q.r&&q.y<=b+q.r)found.push(q);}
 }
 found.sort((a,b)=>a.i-b.i);return {items:found.map(q=>q.o),visits};
}
function objectMargin(o){return o.kind==='building'?(o.w+o.h)*48+180:330;}
let viewKey=null,viewBedsKey=null,viewIndex=null,viewStats={objectVisits:0,bedVisits:0,objectTotal:0,bedTotal:0},groundProfiles=new Map(),groundWorld=null,groundProfileHits=0,groundProfileMisses=0;
function sceneView(world){
 if(viewKey!==world.objects||viewBedsKey!==world.landscapeBeds){
  viewKey=world.objects;viewBedsKey=world.landscapeBeds;
  viewIndex={objects:buildViewIndex(world,world.objects.filter(o=>o.kind!=='water'&&o.kind!=='pier'),objectMargin),beds:buildViewIndex(world,world.landscapeBeds||[],()=>145),ponds:world.objects.filter(o=>o.kind==='water'),piers:world.objects.filter(o=>o.kind==='pier'),lamps:world.objects.filter(o=>o.kind==='lamp')};
 }return viewIndex;
}
function groundProfile(world,x,y){
 if(groundWorld!==world.objects){groundWorld=world.objects;groundProfiles.clear();groundProfileHits=groundProfileMisses=0;}
 const key=x+':'+y;if(groundProfiles.has(key)){groundProfileHits++;return groundProfiles.get(key);}
 const id=world.surface(x,y),type=id==='pond-water'||id==='pond-shore'?'grass':id==='plaza'?'plaza':['paving','cobble','wood-terrace','park-path'].includes(id)?'street':'grass';
 const plaza=plazaProfile(world,x,y),garden=gardenProfile(world,x,y),coast=world.coastalProfile?.(x,y);
 const value={id,type,plaza,garden,coast,street:plaza||garden?null:currentStreetProfile(world,x,y),texture:plaza?'plaza':garden?'park-path':id};groundProfiles.set(key,value);groundProfileMisses++;return value;
}
function optimizationStatus(){return {...viewStats,groundProfiles:groundProfiles.size,groundProfileHits,groundProfileMisses};}

function renderFrame(t){if(t===frameStamp)return;frameStamp=t;const start=performance.now();const ms=last?Math.max(0,t-last):0,dt=Math.min(.05,ms/1000);last=t;applyQuality(t,ms);let px=p.x,py=p.y;const sx=Number(keys.has('right'))-Number(keys.has('left'))+joyX,sy=Number(keys.has('down'))-Number(keys.has('up'))+joyY;if(sx||sy){activity=null;const dx=sx+sy,dy=sy-sx,l=Math.hypot(dx,dy),speed=running?6:3.5;W.move(p,dx/l*speed*dt*Math.min(1,Math.hypot(sx,sy)),dy/l*speed*dt*Math.min(1,Math.hypot(sx,sy)));}const change=root.CityRegions1601?.advance(p,t,Math.hypot(p.x-px,p.y-py)>1e-6);if(change){records.clear();surfaceCache.clear();resetStreetCache();plazaTiles.clear();gardenTiles.clear();coastTiles.clear();weatherTiles=new WeakMap();groundProfiles.clear();groundWorld=null;viewKey=null;viewIndex=null;sceneKey="";bindWorld(W);rebuildRegionMap?.();activity=null;frameKey="";px=p.x;py=p.y;const snap=W.project(p.x,p.y);cam.x=snap.x;cam.y=snap.y;notice=change.label;noticeUntil=t+2200;}const q=W.project(p.x,p.y),a=1-Math.exp(-dt*10);cam.x+=(q.x-cam.x)*a;cam.y+=(q.y-cam.y)*a;g.setTransform(dpr,0,0,dpr,0,0);g.fillStyle='#4e7356';g.fillRect(0,0,width,height);lightStats.groundLights=lightStats.waterStrips=0;const lighting=typeof cityLight==='function'?cityLight(t):null;weatherFrame=cityWeather.read(t);if(weatherButton){const label='Hava: '+(weatherFrame.mode===0?'Otomatik · '+weatherFrame.name:WEATHER_MODES[weatherFrame.mode]);if(weatherButton.textContent!==label)weatherButton.textContent=label;}setBuildingFrame(t,typeof darkness==='function'?darkness(t,typeof lightMode==='number'?lightMode:0)/.44:.2,p,dt,reducedQuery?.matches||quality===0);const b=cameraBounds(W,cam,width,height,zoom),view=sceneView(W),objQuery=queryView(view.objects,cam,width,height,zoom),bedQuery=queryView(view.beds,cam,width,height,zoom);viewStats={objectVisits:objQuery.visits,bedVisits:bedQuery.visits,objectTotal:view.objects.total,bedTotal:view.beds.total};terrainVisits=terrainDraws=0;for(let x=b.minX;x<b.maxX;x++)for(let y=b.minY;y<b.maxY;y++){terrainVisits++;const v=P(x,y);if(v[0]<-110||v[0]>width+110||v[1]<-60||v[1]>height+60)continue;terrainDraws++;terrain(x,y);}
paintCoast(t,b);paintParcelApproaches();paintHomePavers();paintRegionGates();paintWeatherRipples(weatherFrame,t,b);
// The new terrain textures already contain the plaza ornament and terrace surface.
for(const f of bedQuery.items){const q=P(f.x,f.y);if(q[0]>-65&&q[0]<width+65&&q[1]>-65&&q[1]<height+65)draw(g,f.id,q[0],q[1],zoom);}
for(const o of view.ponds)paintPond(o,t);paintWaterReflections(t,lighting);for(const boat of W.coastBoats||[])paintCoastBoat(boat,t);for(const o of view.piers){if(o.coastal){const q=P(o.x,o.y),m=400*zoom;if(q[0]>=-m&&q[0]<=width+m&&q[1]>=-m&&q[1]<=height+m)coastalDeck(o);}else object(o);}worldShadows(t);paintGroundLights(t,lighting);
const seat=activity?.kind==='sit'?W.objects.find(o=>o.id===activity.id):null;const actor={id:'@actor',x:p.x,y:p.y};const visible=objQuery.items;if(seat&&!visible.includes(seat))visible.push(seat);if(!seat)visible.push(actor);for(const o of cachedOrder(visible)){if(o===actor)paintActor(t,p.x-px,p.y-py,dt,null);else{if(o.kind==='bench'&&o.facing){paintDirectionalBench(o,t,o===seat);continue;}if(o.kind==='sign')paintLivingSign(o,t);else if(o.kind==='lighthouse')paintLighthouse(o);else if(o.kind==='homeFence')paintHomeFence(o);else if(['natureHill','natureRock','natureSpring'].includes(o.kind))paintRelief(o,t);else object(o);if(o===seat)paintActor(t,0,0,dt,seat);}}
ambientNature(t,visible);if(cityAmbience.status().on)cityAmbience.update(t,ambienceMix(W.districtAt?.(p.x,p.y)||'streets',weatherFrame,lighting?.night||0,W.sceneId==='forest'),document.hidden);if(activity?.kind==='fish'){const [fx,fy]=P(p.x,p.y),spot=W.objects.find(o=>o.id===activity.id)?.cast||{x:27,y:28},[tx,ty]=P(spot.x,spot.y);g.strokeStyle='#e7d9bd';g.lineWidth=1.5;g.beginPath();g.moveTo(fx,fy-30*zoom);g.lineTo(tx,ty-12*zoom);g.lineTo(tx,ty);g.stroke();ellipse(tx,ty,3,2,'#f6a78c');}atmosphere(t);paintLighthouseLight(lighting);paintWeatherScreen(g,weatherFrame,t,width,height,quality,width<600,!!reducedQuery?.matches,lighting?.night||0);const arrival=root.CityRegions1601?.arrivalAt??-Infinity;if(t-arrival<420&&!reducedQuery?.matches){g.fillStyle="rgba(25,20,35,"+Math.max(0,.88*(1-(t-arrival)/420))+")";g.fillRect(0,0,width,height);}if(!document.getElementById('mini').hidden)miniMap(t);else document.getElementById('district').textContent=W.lifePlaceAt?.(p.x,p.y)?.name||W.districtName(p.x,p.y);const near=W.nearby(p);act.disabled=!near&&!activity;act.textContent=activity?'Bitir':near?.action==='sit'?'Otur':near?.action==='fish'?'Balık tut':'Etkileşim';msg.textContent=activity?(activity.kind==='sit'?'Bankta oturuyorsun.':t-activity.start>6000?'Balık bekleniyor…':'Olta atıldı…'):t<noticeUntil?notice:near?({shop:'Mağaza girişi',games:'Oyun Merkezi girişi',sit:'Bank',fish:'Balık tutma iskelesi'}[near.action]):'Sokaklarda dolaş.';const gate=W.gates?.find(g=>Math.hypot(p.x-(g.x+g.w/2),p.y-(g.y+g.h/2))<4);if(gate&&!activity&&!near&&t>=noticeUntil)msg.textContent=gate.label+" yönüne doğru yürü";refreshHUD(near,activity,t<noticeUntil||!!gate);if(ms){frames++;elapsed+=ms;if(elapsed>=1000){document.getElementById('fps').textContent=Math.round(frames*1000/elapsed)+' FPS';frames=elapsed=0;}}paintCount++;governor.sample(performance.now()-start,ms);if(!document.hidden)requestAnimationFrame(root.draw);}

// Stage 08: compact HUD, retaining the existing controls and their event handlers.
let hud=null,diagnosticLabel=null,diagnosticRetry=null,diagnosticAt=-Infinity;
function hudState(near,activity,noticeActive){return {action:!!(near||activity),message:!!(near||activity||noticeActive)};}
function installHUD(){
 const doc=root.document, header=doc.querySelector('header'), footer=doc.querySelector('footer'), mini=doc.getElementById('mini'), zooms=doc.getElementById('zoomControls'), district=doc.getElementById('district'), joystick=doc.getElementById('joystick'), run=doc.getElementById('run'), action=doc.getElementById('act'), message=doc.getElementById('msg'), status=doc.getElementById('avatarStatus'), fps=doc.getElementById('fps'), light=doc.getElementById('lightMode'), character=doc.getElementById('character');
 if(![header,footer,mini,zooms,district,joystick,run,action,message,status,fps,light,character].every(Boolean))return false;
 const style=doc.createElement('style');style.id='city-hud-08-style';style.textContent=`
 body.city-hud-08{overflow:hidden;--hud-bg:rgba(26,21,40,.78);--hud-border:rgba(221,204,255,.23);--hud-top:max(10px,env(safe-area-inset-top));--hud-right:max(12px,env(safe-area-inset-right));--hud-left:max(12px,env(safe-area-inset-left));--hud-bottom:max(14px,env(safe-area-inset-bottom));}
 .city-hud-08 [hidden]{display:none!important}.city-hud-08 header{top:var(--hud-top);left:var(--hud-left);right:var(--hud-right);justify-content:space-between;flex-wrap:nowrap;gap:6px;z-index:5}.city-hud-08 header>span:first-child{font-size:13px;font-weight:750;letter-spacing:.05em;padding:9px 12px;white-space:nowrap}.city-hud-08 header span,.city-hud-08 button,.city-hud-08 #district,.city-hud-08 #msg,.city-hud-08 #avatarStatus{background:var(--hud-bg);border:1px solid var(--hud-border);border-radius:12px;color:#fff;box-shadow:0 2px 10px #16102325}.city-hud-08 button{min-width:44px;min-height:44px;font-size:13px;padding:8px 12px;touch-action:manipulation}.city-hud-08 button:focus-visible{outline:2px solid #e4c8ff;outline-offset:2px}.city-hud-08 .hud-tools{display:flex;gap:6px;pointer-events:auto}.city-hud-08 .hud-panel{position:fixed;top:calc(var(--hud-top) + 52px);right:var(--hud-right);width:min(218px,calc(100vw - 24px));display:grid;gap:7px;padding:10px;background:#231c36f5;border:1px solid var(--hud-border);border-radius:14px;z-index:10;box-shadow:0 8px 26px #17112055} .city-hud-08 .hud-panel{max-height:calc(100dvh - 76px);overflow:auto;overscroll-behavior:contain}.city-hud-08 .hud-panel button{text-align:left;width:100%;flex-shrink:0}.city-hud-08 .hud-panel #fps{font-size:12px;color:#d9c9ed;padding:5px 8px}.city-hud-08 #district{top:calc(var(--hud-top) + 52px);left:var(--hud-left);padding:6px 9px;font-size:12px;max-width:calc(100vw - 136px);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.city-hud-08 #mini{right:var(--hud-right);top:calc(var(--hud-top) + 52px);width:104px;height:104px;border:1px solid var(--hud-border);border-radius:12px;box-shadow:0 2px 10px #16102330}.city-hud-08 #zoomControls{right:var(--hud-right);top:calc(var(--hud-top) + 162px);gap:5px}.city-hud-08 #zoomControls button{min-width:44px;min-height:44px;padding:4px} .city-hud-08 #cityClockLabel{background:var(--hud-bg);border:1px solid var(--hud-border);border-radius:10px;color:#fff}.city-hud-08 #avatarStatus{top:calc(var(--hud-top) + 116px)!important;left:var(--hud-left)!important;max-width:calc(100vw - 136px);font-size:11px;padding:5px 8px!important;pointer-events:none}.city-hud-08 footer{left:var(--hud-left);right:var(--hud-right);bottom:var(--hud-bottom);display:flex;justify-content:flex-end;gap:8px;align-items:flex-end;z-index:4}.city-hud-08 #joystick{margin-right:auto;width:104px;height:104px;flex:0 0 104px;background:#231c364d;border:1px solid #e2d4fa60;box-shadow:inset 0 0 0 5px #ffffff08;touch-action:none}.city-hud-08 #stick{background:#d4baf7b8;box-shadow:0 2px 8px #20153540}.city-hud-08 #act{background:#6946a7ed;border-color:#d6bbff90;font-weight:650}.city-hud-08 #run{min-width:54px}.city-hud-08 #msg{bottom:calc(var(--hud-bottom) + 116px);max-width:min(360px,calc(100vw - 32px));white-space:normal;text-align:center;font-size:12px;padding:7px 10px;pointer-events:none;z-index:3}
 @media(hover:hover) and (pointer:fine){.city-hud-08 #joystick{display:none}.city-hud-08 #msg{bottom:calc(var(--hud-bottom) + 58px)}}
 @media(max-width:600px){.city-hud-08 #mini{width:88px;height:88px}.city-hud-08 #zoomControls{top:calc(var(--hud-top) + 146px)}.city-hud-08 header>span:first-child{font-size:12px;padding:9px}.city-hud-08 .hud-tools button{padding:6px 9px}.city-hud-08 #district{max-width:calc(100vw - 116px)}}
 @media(max-height:450px){.city-hud-08 #mini{width:70px;height:70px}.city-hud-08 #zoomControls{top:calc(var(--hud-top) + 128px)}.city-hud-08 .hud-panel{max-height:calc(100dvh - 75px);overflow:auto}.city-hud-08 #msg{bottom:calc(var(--hud-bottom) + 52px)}}
 `;doc.head.append(style);doc.body.classList.add('city-hud-08');
 const tools=doc.createElement('div');tools.className='hud-tools';const mapButton=doc.createElement('button'), settings=doc.createElement('button'), panel=doc.createElement('div');mapButton.type=settings.type='button';mapButton.textContent='Harita';mapButton.setAttribute('aria-controls','mini zoomControls');mapButton.setAttribute('aria-expanded','true');settings.textContent='Ayarlar';settings.setAttribute('aria-controls','city-hud-panel');settings.setAttribute('aria-expanded','false');panel.id='city-hud-panel';panel.className='hud-panel';panel.hidden=true;panel.setAttribute('aria-label','Şehir ayarları');tools.append(mapButton,settings);header.append(tools);const clock=doc.createElement('span');clock.id='cityClockLabel';clock.textContent='08:00 · Sabah';clock.style.cssText='font-size:12px;padding:6px 9px;white-space:nowrap;pointer-events:none;position:fixed;top:calc(var(--hud-top) + 83px);left:var(--hud-left);z-index:3';clock.setAttribute('aria-label','Şehir saati');doc.body.append(clock);panel.append(light,character,fps);qualityLabel=doc.createElement('button');qualityLabel.type='button';qualityLabel.setAttribute('aria-label','Grafik kalitesi');qualityLabel.textContent='Otomatik';qualityLabel.addEventListener('click',()=>{qualityOverride=qualityOverride===-1?2:qualityOverride===2?1:qualityOverride===1?0:-1;});panel.append(qualityLabel);weatherButton=doc.createElement('button');weatherButton.type='button';weatherButton.setAttribute('aria-label','Hava durumunu değiştir');weatherButton.textContent='Hava: Otomatik';weatherButton.addEventListener('click',()=>cityWeather.setMode((cityWeather.mode+1)%WEATHER_MODES.length,performance.now(),!!reducedQuery?.matches));panel.append(weatherButton);const audioButton=doc.createElement('button');audioButton.type='button';audioButton.textContent='Çevre sesi: Kapalı';audioButton.setAttribute('aria-pressed','false');audioButton.disabled=!cityAmbience.status().available;audioButton.addEventListener('click',async()=>{if(cityAmbience.status().on)cityAmbience.disable();else{audioButton.disabled=true;await cityAmbience.enable();audioButton.disabled=false;}const enabled=cityAmbience.status().on;audioButton.textContent='Çevre sesi: '+(enabled?'Açık':'Kapalı');audioButton.setAttribute('aria-pressed',String(enabled));});panel.append(audioButton);doc.addEventListener('visibilitychange',()=>cityAmbience.visibility(doc.hidden));root.addEventListener?.('pagehide',()=>cityAmbience.dispose());diagnosticLabel=doc.createElement('span');diagnosticLabel.style.cssText='font-size:11px;padding:5px 8px;color:#d9c9ed;line-height:1.4';diagnosticLabel.setAttribute('role','status');diagnosticRetry=doc.createElement('button');diagnosticRetry.type='button';diagnosticRetry.textContent='Görselleri yeniden yükle';diagnosticRetry.hidden=true;diagnosticRetry.onclick=()=>{retryFailed();diagnosticAt=-Infinity;};panel.append(diagnosticLabel,diagnosticRetry);doc.body.append(panel);
 function setPanel(open){panel.hidden=!open;settings.setAttribute('aria-expanded',String(open));if(!open&&panel.contains(doc.activeElement))settings.focus();}
 settings.addEventListener('click',()=>setPanel(panel.hidden));mapButton.addEventListener('click',()=>{const show=mini.hidden;mini.hidden=zooms.hidden=!show;mapButton.setAttribute('aria-expanded',String(show));});doc.addEventListener('keydown',e=>{if(e.key==='Escape'&&!panel.hidden){setPanel(false);settings.focus();}});doc.addEventListener('pointerdown',e=>{if(!panel.hidden&&!panel.contains(e.target)&&!settings.contains(e.target))setPanel(false);});
 message.setAttribute('role','status');run.setAttribute('aria-label','Koşma modunu değiştir');hud={action,message,status};return true;
}
function refreshHUD(near,activity,noticeActive){if(!hud)return;const now=performance.now();if(diagnosticLabel&&now-diagnosticAt>=1000){diagnosticAt=now;const s=releaseStatus();diagnosticLabel.textContent='Görseller: '+s.ready+'/'+s.requested+(s.failed?' · '+s.failed+' hata':'')+(s.loading+s.queued?' · yükleniyor':'');diagnosticRetry.hidden=s.failed===0;}const state=hudState(near,activity,noticeActive);if(hud.action.hidden===state.action)hud.action.hidden=!state.action;if(hud.message.hidden===state.message)hud.message.hidden=!state.message;const ready=/^(Gece|Gölge) hazır$/.test(hud.status.textContent.trim());if(hud.status.hidden!==ready)hud.status.hidden=ready;}

let rebuildRegionMap=null;
function paintRegionGates(){for(const gate of W.gates||[]){const q=P(gate.x+gate.w/2,gate.y+gate.h/2);if(q[0]<-160||q[0]>width+160||q[1]<-100||q[1]>height+100)continue;tile(gate.x,gate.y,gate.w,gate.h,"#c4a5eb55");g.save();g.font="600 "+Math.max(11,Math.round(13*zoom))+"px system-ui";g.textAlign="center";g.lineWidth=3;g.strokeStyle="#302343";g.strokeText(gate.label,q[0],q[1]-18*zoom);g.fillStyle="#fff3e4";g.fillText(gate.label,q[0],q[1]-18*zoom);g.restore();}}

/* 17.0.6: inlaid doorstep stones and isometric picket fence segments. */

/* 17.0.7: static layered isometric terrain, shadowed facets and animated spring. */
const reliefPalettes={
 moss:{top:'#8da876',rim:'#748d62',left:'#8e9380',right:'#666f65',rock:'#a6aca0',shade:'#565e56'},
 slate:{top:'#91a49a',rim:'#6c887d',left:'#8c989c',right:'#626e77',rock:'#b5bec0',shade:'#525d67'},
 gold:{top:'#adb17b',rim:'#8d9865',left:'#ad9980',right:'#807363',rock:'#c5b397',shade:'#726554'}
};
function reliefMesh(o){
 const w=o.w/2,h=o.h/2,z=o.height;
 const ring=(s,level)=>[[-w*.76*s,-h*s,level],[w*.62*s,-h*s,level],[w*s,-h*.46*s,level],[w*s,h*.56*s,level],[w*.45*s,h*s,level],[-w*.66*s,h*s,level],[-w*s,h*.38*s,level],[-w*s,-h*.48*s,level]];
 const levels=o.kind==='natureRock'?[[1,0],[.86,z*.32],[.58,z*.86]]:[[1,0],[.96,z*.16],[.77,z*.48],[.66,z*.82],[.46,z]];
 return levels.map(([s,level])=>ring(s,level));
}
function paintRelief(o,t){
 const pal=reliefPalettes[o.style]||reliefPalettes.moss,mesh=reliefMesh(o);
 const pt=v=>P(o.x+v[0],o.y+v[1],v[2]);
 const paint=(vs,c)=>poly(vs.map(pt),c);
 const q=P(o.x,o.y);ellipse(q[0]+7*zoom,q[1]+4*zoom,(o.w+o.h)*21,(o.w+o.h)*10,'#384c3b40');
 // Visible south/east faces follow the same projection used for buildings.
 for(let i=0;i<mesh.length-1;i++){
  const lo=mesh[i],hi=mesh[i+1];
  for(const j of [2,3,4,5,6]){const n=(j+1)%8;paint([lo[j],lo[n],hi[n],hi[j]],j<=3?(i%2?pal.rock:pal.left):(i%2?pal.right:pal.shade));}
  // Narrow moss ledges across each exposed terrace.
  if(o.kind!=='natureRock'&&i<mesh.length-2){const inset=hi.map(v=>[v[0]*.94,v[1]*.94,v[2]+.8]);for(const j of [2,3,4,5,6]){const n=(j+1)%8;paint([hi[j],hi[n],inset[n],inset[j]],pal.rim);}}
 }
 const top=mesh[mesh.length-1];paint(top,o.kind==='natureRock'?pal.rock:pal.top);
 if(o.kind!=='natureRock'){
  const z=o.height,w=o.w,h=o.h;
  paint([[-w*.12,-h*.15,z],[w*.10,-h*.14,z],[w*.18,h*.03,z],[0,h*.14,z]],'#b2bf8e');
  const spots=[[-.13,-.10],[.12,.06],[-.06,.14]];
  for(let i=0;i<spots.length;i++){const v=spots[i],p=P(o.x+v[0]*w,o.y+v[1]*h,z);ellipse(p[0],p[1],3+i,2,pal.rim);}
 }
 if(o.kind==='natureSpring'){
  const z=o.height,xx=o.x,yy=o.y,phase=fxReduced?0:t/800;
  const v=P(xx,yy,z);ellipse(v[0],v[1],25,12,'#547f87');ellipse(v[0],v[1]-2*zoom,20,9,'#85bec3');
  // Water flows from upper pool down the front-facing cliff into its own basin.
  poly([P(xx-.15,yy+o.h*.20,z),P(xx+.15,yy+o.h*.20,z),P(xx+.20,yy+o.h*.41,3),P(xx-.19,yy+o.h*.41,3)],'#a4d6dc');
  const b=P(xx,yy+o.h*.36,1);ellipse(b[0],b[1],23,10,'#527e85');ellipse(b[0],b[1]-1*zoom,19,7,'#8bc4c9');
  for(let i=0;i<(quality===0?2:4);i++){const f=(phase*.36+i*.25)%1;const q=P(xx+(i%2-.5)*.16,yy+o.h*(.20+.18*f),z*(1-f)+3*f);ellipse(q[0],q[1],1.4,2.5,'#e2f3e9aa');}
 }
}

function paintHomePavers(){
 for(const o of W.homePavers||[]){
  const q=P(o.x,o.y);if(!lightVisible(q,width,height,65*zoom))continue;
  const l=o.x-o.w/2,u=o.y-o.h/2;
  tile(l,u,o.w,o.h,o.edge);tile(l+.035,u+.035,o.w-.07,o.h-.07,o.stone);
  if(o.kind==='threshold'){
   const c=o.x,d=o.y,k=.19;poly([P(c,d-k),P(c+k,d),P(c,d+k),P(c-k,d)],'#f1e8d6');
   const j=.085;poly([P(c,d-j),P(c+j,d),P(c,d+j),P(c-j,d)],o.edge);
  }else tile(l+.07,u+o.h*.45,o.w-.14,.018,'#efe4d2aa');
 }
}
function paintHomeFence(o){
 const horizontal=o.w>o.h,half=(horizontal?o.w:o.h)/2;
 const at=v=>({x:o.x+(horizontal?v:0),y:o.y+(horizontal?0:v)});
 for(const height of [11,23]){
  if(horizontal)tile(o.x-half,o.y-.045,o.w,.09,'#8d7965',height);
  else tile(o.x-.045,o.y-half,.09,o.h,'#8d7965',height);
 }
 for(let i=0;i<5;i++){const v=-half+i*half/2,q=at(v);box({x:q.x,y:q.y,w:.10,h:.10},i===0||i===4?34:28,[o.color,o.color,'#9b8979']);}
}

function paintParcelApproaches(){for(const parcel of W.parcels||[]){if(parcel.use==='residential'&&W.homeStyles?.[parcel.buildingId])continue;const a=records.get(parcel.buildingId);if(!parcel.front||!a||!(premiumReady(a,sources.get(a.premium?.src))||facadeReady(a,sources.get(a.facade?.src))))continue;const {door,road}=parcel.front,q=P(door.x,door.y);if(q[0]<-420||q[0]>width+420||q[1]<-250||q[1]>height+250)continue;const dx=road.x-door.x,dy=road.y-door.y;if(Math.hypot(dx,dy)<.1)continue;const n=Math.ceil(Math.hypot(dx,dy)/.25);for(let i=0;i<n;i++){const x=door.x+dx*i/n,y=door.y+dy*i/n;if(W.surface(x,y)!=='grass')continue;tile(x-.20,y-.20,.40,.40,'#d5c6a8');}}}
function install(){if(installed)return true;if(typeof W==='undefined'||typeof terrain!=='function'||typeof flowers!=='function'||typeof P!=='function'||typeof g==='undefined')return false;bindWorld(W);const oldTerrain=terrain,oldFlowers=flowers,oldObject=object;
if(W.surface){roadAt=(x,y)=>W.roadAt(x,y);terrainType=function(x,y){const id=W.surface(x,y);return id==='pond-water'||id==='pond-shore'?'grass':id==='plaza'?'plaza':['paving','cobble','wood-terrace','park-path'].includes(id)?'street':'grass';};
const decorKinds=new Set(['gazebo','arch','market','notice','clock','rack','waterfall']);object=function(o){if(!decorKinds.has(o.kind))return oldObject(o);const q=P(o.x,o.y);if(!draw(g,o.id,q[0],q[1],zoom))box(o,20,['#d3c1aa','#a59383','#827369']);};
const mapCanvas=document.getElementById('mini'),mc=mapCanvas.getContext('2d'),baseMap=document.createElement('canvas');baseMap.width=mapCanvas.width;baseMap.height=mapCanvas.height;const bg=baseMap.getContext('2d');let scale,scaleY,mapAt=-Infinity;rebuildRegionMap=()=>{scale=baseMap.width/(W.WIDTH||W.SIZE);scaleY=baseMap.height/(W.HEIGHT||W.SIZE);
bg.fillStyle='#86a16e';bg.fillRect(0,0,baseMap.width,baseMap.height);for(let x=0;x<(W.WIDTH||W.SIZE);x++)for(let y=0;y<(W.HEIGHT||W.SIZE);y++){const id=W.surface(x,y);if(id==='grass'&&W.districtStyles){bg.fillStyle=W.districtStyles[W.districtAt(x+.5,y+.5)]?.color||'#86a16e';bg.fillRect(x*scale,y*scaleY,scale+.1,scaleY+.1);}else if(id!=='grass'){bg.fillStyle=id==='pond-water'?'#4e9db4':id==='pond-shore'?'#e0c699':id==='plaza'?'#e3c8ad':id==='park-path'?'#c6b58c':W.walkClass?.(x,y)==='sidewalk'?'#e0d9ca':'#cbbfae';bg.fillRect(x*scale,y*scaleY,scale+.1,scaleY+.1);}}for(const gp of W.gardenPaths||[]){bg.fillStyle='#d5c6a1';bg.fillRect(gp.x*scale,gp.y*scaleY,scale+.1,scaleY+.1);}for(const parcel of W.parcels||[]){bg.fillStyle=parcel.status==='reserved'?'#b8c79d':parcel.use==='residential'?'#c3b49c':'#c7b8d3';bg.fillRect(parcel.x*scale,parcel.y*scaleY,parcel.w*scale,parcel.h*scaleY);if(parcel.status==='reserved'){bg.strokeStyle='#778e65';bg.lineWidth=.6;bg.strokeRect(parcel.x*scale,parcel.y*scaleY,parcel.w*scale,parcel.h*scaleY);}}for(const o of W.objects){bg.fillStyle=o.kind==='tree'?'#47764b':o.kind==='pier'?'#b58c60':o.kind==='water'?'#629eb9':o.kind==='building'?'#70558d':o.kind==='natureHill'?'#7f926b':o.kind==='natureRock'?'#8f9289':o.kind==='natureSpring'?'#639da7':o.kind==='fountain'?'#bc91ed':'#4b7751';bg.fillRect((o.x-o.w/2)*scale,(o.y-o.h/2)*scaleY,Math.max(1,o.w*scale),Math.max(1,o.h*scaleY));}for(const gate of W.gates||[]){bg.fillStyle='#b980ef';bg.fillRect(gate.x*scale,gate.y*scaleY,Math.max(3,gate.w*scale),Math.max(3,gate.h*scaleY));}mapAt=-Infinity;};rebuildRegionMap();miniMap=function(t){if(t-mapAt<120)return;mapAt=t;mc.clearRect(0,0,mapCanvas.width,mapCanvas.height);mc.drawImage(baseMap,0,0);mc.beginPath();mc.arc(p.x*scale,p.y*scaleY,3,0,Math.PI*2);mc.fillStyle='#fff';mc.fill();mc.strokeStyle='#6338a0';mc.lineWidth=1.5;mc.stroke();document.getElementById('district').textContent=W.lifePlaceAt?.(p.x,p.y)?.name||W.districtName(p.x,p.y);};
}
terrain=function(x,y){const {type,id,plaza,garden,coast,street,texture}=groundProfile(W,x,y),baseTile=terrainTile(type,x,y,texture),c=plaza?plazaTerrainTile(baseTile,plaza,W.plazaPlan):garden?gardenTerrainTile(baseTile,garden,x,y):coastTerrainTile(streetTerrainTile(baseTile,street,id,x,y),coast,x,y);if(!c){const id=W.surface?.(x,y);if(id==='pond-water'||id==='pond-shore'){tile(x,y,1,1,id==='pond-water'?'#4a9cb2':'#d9c39b');return;}return oldTerrain(x,y);}const q=P(x,y),wc=weatherGround(c,weatherFrame,texture);g.drawImage(wc,q[0]-49*zoom,q[1]-zoom,98*zoom,50*zoom);};
flowers=function(x,y){const q=P(x,y),id=flowersList[hash(Math.round(x*100)+':'+Math.round(y*100))%flowersList.length];if(!draw(g,'flora:'+id,q[0],q[1],zoom))oldFlowers(x,y);};
installHUD();root.draw=renderFrame;installed=true;requestFacades();return true;}
const api={register,load,draw,status,specFor,bindWorld,libraryBanner,paintPremiumLibraryMotion,atelierSwing,paintPremiumAtelierMotion,cafeValance,paintPremiumCafeMotion,premiumSpec,premiumLightLevel,premiumReady,benchParts,buildViewIndex,queryView,objectMargin,groundProfile,optimizationStatus,chimneyAnchor,smokeSample,signSwing,flagShape,lifeAllowed,ambienceMix,createAmbience,WEATHER_MODES,WEATHER_CYCLE,createWeather,weatherAuto,weatherBudget,weatherParticle,weatherGroundKey,weatherGround,paintWeatherScreen,reliefMesh,coastBoatPose,coastTerrainTile,drawBoat,drawLighthouse,gardenProfile,gardenTerrainTile,plazaProfile,paintPlazaTile,plazaTerrainTile,plazaStatus,streetJunctions,streetProfile,streetSignature,paintStreetTile,streetTerrainTile,streetStatus,resetStreetCache,architectureFit,architectureStatus,cameraBounds,emissionPixel,lightingBudget,waterOnly,reflectionSources,reflectionStrips,lightingStatus,validateFacadeManifest,setFacadeManifest,facadeStatus,terrainId,terrainTile,geometry,depth,relative,orderScene,seatPoint,buildingFX,effectState,setBuildingFrame,waterFX,waterPhase,windShear,natureSample,hudState,qualityGovernor,perfStatus,cachedOrder,releaseStatus,retryFailed,install};if(typeof module!=='undefined'&&module.exports)module.exports=api;else{root.CityArt1501=api;document.addEventListener('DOMContentLoaded',install,{once:true});}
})(typeof globalThis!=='undefined'?globalThis:this);
