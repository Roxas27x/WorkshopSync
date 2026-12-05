const {sharingPayload}=require('./state.cjs');

async function refreshFriendRoster(state,{readFriends,request,refreshSteamFriends=false,now=Date.now()}){
 let friends=state.friends,refreshed=false,canPublish=!state.friendReadError;
 if(refreshSteamFriends||!state.friendsCheckedAt||now-state.friendsCheckedAt>10*60000){
  try{friends=await readFriends();refreshed=true;canPublish=true;state.friendReadError='';}
  catch(error){state.friendReadError=error.message;canPublish=false;}
 }
 const capabilities=await request('/v1/health',{token:null});
 if(capabilities.sharingVersion!==2||capabilities.privateItemsVersion!==1)throw new Error('The sync service needs an update before private subscriptions can be protected.');
 // A failed Steam read is not an authoritative empty roster. Leave the last
 // server snapshot to expire normally; do not renew it or erase its lists.
 if(canPublish)await request('/v1/profile',{method:'PUT',body:sharingPayload({...state,friends})});
 const registered=await request('/v1/friends');
 const lookup=new Map(registered.friends.map(friend=>[friend.steamid,friend]));
 const previous=new Map(state.friends.map(friend=>[friend.id,friend]));
 state.friends=friends.map(friend=>{
  const last=previous.get(friend.id), current=lookup.get(friend.id);
  const games=current?.games||[];
  return {
   ...friend,
   companion:!!current||last?.companion===true,
   companionAvailable:!!current,
   games,
   lastSharedGames:current?games.map(game=>game.appid):last?.lastSharedGames||last?.games?.map(game=>game.appid)||[],
   lastSharedAt:games.reduce((latest,game)=>Math.max(latest,Number(game.updated)||0),0)||last?.lastSharedAt||null
  };
 });
 if(refreshed)state.friendsCheckedAt=now;
 state.sharedGameStats=Array.isArray(registered.sharedGameStats)?registered.sharedGameStats:[];
 return registered;
}

async function readFollowedLists(game,read){
 const lists=[];
 for(const follow of game.following){
  try{lists.push({follow,snapshot:await read(game,follow.id)});}
  catch(error){
   // A list can expire, go private, or disappear while a friend reconnects.
   // Keep the choice and require live access again before using its items.
   if(error.status!==403&&error.status!==404)throw error;
  }
 }
 return lists;
}

module.exports={refreshFriendRoster,readFollowedLists};
