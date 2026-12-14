// Explicit preview registry. Not a sales or ownership catalog.
// Permanent intended product IDs are reserved but are NOT yet accepted by the server.
const specs=[
 {collection:'rose',character:'gece',name:'Gül Bahçesi',hair:'longNatural',parts:[
 ['top','Gül Bahçesi Ceketi',260],['skirt','Gül İşlemeli Etek',220],['shoes','Krem Zarafet Ayakkabısı',180],['clip','Bordo Gül Tokası',120],['earrings','Gül Damlası Küpe',100],['neck','Altın Gül Kolye',140]]},
 {collection:'aviator',character:'golge',name:'Kuzey Pilotu',hair:'naturalLayers',parts:[
 ['top','Kuzey Pilot Ceketi',280],['bottom','Pilot Pantolonu',180],['shoes','Kuzey Deri Botları',210],['glasses','Bronz Pilot Gözlüğü',150],['neck','Krem Uçuş Atkısı',110],['gloves','Pilot Deri Eldivenleri',100]]}
];
const categories={top:'Üst giyim',bottom:'Alt giyim',skirt:'Etek',shoes:'Ayakkabı',clip:'Saç aksesuarı',earrings:'Küpe',neck:'Boyun aksesuarı',glasses:'Gözlük',gloves:'Eldiven'};
export const NEW_COLLECTIONS=Object.freeze(specs.map(s=>Object.freeze({id:s.collection,character:s.character,name:s.name,hair:s.hair,slots:Object.freeze(s.parts.map(p=>p[0])),visualApproved:false,saleEnabled:false})));
export const NEW_COLLECTION_PRODUCTS=Object.freeze(specs.flatMap(s=>s.parts.map(([slot,name,proposedPriceKC])=>Object.freeze({id:'draft.part.'+s.collection+'.'+slot,reservedProductId:'avatar.'+s.character+'.'+s.collection+'.'+slot,character:s.character,collection:s.collection,name,label:name,slot,slotLabel:categories[slot],category:'new-collections',draft:true,visualApproved:false,saleEnabled:false,priceKC:null,price:null,proposedPriceKC}))));
export const NEW_COLLECTION_PREVIEWS=Object.freeze(specs.map(s=>Object.freeze({id:'draft.set.'+s.collection,character:s.character,collection:s.collection,name:s.name,category:'new-collections',draft:true,set:true,hasClip:false,pieceCount:s.parts.length,price:null,priceKC:null,saleEnabled:false,visualApproved:false})));
export const newCollectionPreviews=ch=>Object.freeze([...NEW_COLLECTION_PREVIEWS.filter(p=>p.character===ch),...NEW_COLLECTION_PRODUCTS.filter(p=>p.character===ch)]);
export const newCollectionProduct=id=>NEW_COLLECTION_PRODUCTS.find(p=>p.id===id)||null;
