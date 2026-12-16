export function seatName(state,slot,limit=12){
 const name=state?.players?.find(p=>p.slot===slot)?.name?.trim()||'Oyuncu '+(slot+1);
 const chars=Array.from(name);
 return chars.length>limit?chars.slice(0,limit-1).join('')+'…':name;
}
