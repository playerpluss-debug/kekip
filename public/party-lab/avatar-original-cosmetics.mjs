// Shared cosmetic mount contract for original KEKIP actors, not candidate models.
// Rigid accessories only; skinned clothes and facial replacements require separate adapters.
export const COSMETIC_SLOTS=Object.freeze({hair:'head',hat:'head',earringLeft:'head',earringRight:'head',faceAccessory:'head',necklace:'neck',back:'chest',handLeft:'left_hand',handRight:'right_hand'});
export function createCosmeticMounts(actor){
 const root=actor?.avatar;
 if(!root?.traverse)throw new TypeError('Avatar root required');
 const bones=new Map();
 root.traverse(o=>{if(o.isBone){if(bones.has(o.name))throw Error('Duplicate bone: '+o.name);bones.set(o.name,o);}});
 const mounted=new Map();
 let closed=false;
 function detach(slot){const object=mounted.get(slot);if(object){object.removeFromParent();mounted.delete(slot);}return object??null;}
 function mount(slot,object,{position=[0,0,0],rotation=[0,0,0],scale=1}={}){
  if(closed)throw Error('Cosmetic mounts disposed');
  if(!Object.hasOwn(COSMETIC_SLOTS,slot))throw RangeError('Unknown slot: '+slot);
  const bone=bones.get(COSMETIC_SLOTS[slot]);
  if(!bone)throw Error('Missing cosmetic bone: '+COSMETIC_SLOTS[slot]);
  if(!object?.isObject3D||object.parent||object===root)throw TypeError('Detached cosmetic object required');
  object.traverse(o=>{if(o===bone||o===root||o.isBone||o.isSkinnedMesh)throw TypeError('Rigid cosmetic only');});
  if(!Array.isArray(position)||position.length!==3||!Array.isArray(rotation)||rotation.length!==3||![...position,...rotation,scale].every(Number.isFinite)||scale<=0)throw RangeError('Invalid cosmetic transform');
  const previous=detach(slot);
  object.position.set(...position);object.rotation.set(...rotation);object.scale.setScalar(scale);
  bone.add(object);mounted.set(slot,object);return previous;
 }
 function dispose(){for(const slot of [...mounted.keys()])detach(slot);closed=true;}
 // Assets remain caller-owned: detach/dispose never destroys shared textures or geometry.
 return Object.freeze({mount,detach,dispose,get:slot=>mounted.get(slot)??null,availableSlots:()=>Object.keys(COSMETIC_SLOTS).filter(slot=>bones.has(COSMETIC_SLOTS[slot]))});
}
