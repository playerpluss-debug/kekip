// Temporary hall-only avatar scale. Never change the board actor or wardrobe permanently.
export function hallAvatarScale(height,target=1.9){return Number.isFinite(height)&&height>0?Math.max(.85,Math.min(1.8,target/height)):1;}
export function createHallAvatarFitting(T){
 const fitted=new Map();
 function fit(slot,pawn,actor){
  if(!pawn||!actor?.root)return;
  const old=fitted.get(slot);if(old?.actor===actor)return;if(old)restore(slot);
  const root=actor.root,label=pawn.userData.label;root.updateWorldMatrix(true,true);
  const bounds=new T.Box3().setFromObject(root),height=bounds.max.y-bounds.min.y,factor=hallAvatarScale(height);
  fitted.set(slot,{actor,scale:root.scale.clone(),label,labelY:label?.position.y,labelScale:label?.scale.clone(),height:height*factor});
  root.scale.multiplyScalar(factor);if(label){label.position.y=Math.max(1.75,height*factor+.26);if(label.scale.x>label.scale.y*2)label.scale.set(1.48,.37,1);else label.scale.set(.42,.42,.42);}root.updateWorldMatrix(true,true);
 }
 function restore(slot){const entry=fitted.get(slot);if(!entry)return;entry.actor.restoreReach?.();entry.actor.root.scale.copy(entry.scale);if(entry.label){entry.label.position.y=entry.labelY;entry.label.scale.copy(entry.labelScale);}fitted.delete(slot);}
 function clear(){for(const slot of fitted.keys())restore(slot);}
 function heights(){return [...fitted].map(([slot,e])=>({slot,height:e.height}));}
 return {fit,clear,heights};
}
