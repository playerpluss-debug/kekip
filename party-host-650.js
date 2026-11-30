'use strict';
// Use with existing game paint functions; one controller per host, destroy on room exit.
window.PartyHost650=(()=>{
 function create(host,game,options={}){let scene=null;return {update(state){const roster=PartyGame650.roster(game,state);host.hidden=!roster.length;if(!roster.length){scene?.destroy();scene=null;return;}scene??=PartyScene650.mount(host,{game,profileProvider:PartyScene650.accountProfiles,...options});scene.sync(roster);},destroy(){scene?.destroy();scene=null;host.hidden=true;}};}
 return {create};
})();
