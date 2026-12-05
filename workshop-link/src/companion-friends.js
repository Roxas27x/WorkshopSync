const CompanionFriends=(()=>{
 function known(friends){
  return [...new Map((friends||[]).filter(f=>f.companion===true).map(f=>[f.id,f])).values()].sort((a,b)=>a.name.localeCompare(b.name)||a.id.localeCompare(b.id));
 }
 function connected(friends,sharingConnected=true){
  return sharingConnected?known(friends).filter(friend=>friend.companionAvailable!==false):[];
 }
 function status(friend,sharingConnected=true,now=Date.now()){
  if(!sharingConnected||friend.companionAvailable===false)return 'Sharing unavailable';
  if(friend.lastSharedAt&&now-friend.lastSharedAt>15*60000)return 'No recent sharing activity';
  return '';
 }
 function sharedGames(friend,games){const ids=new Set((friend?.games||[]).filter(g=>g.share_subscriptions===1||g.share_subscriptions===true||g.share_list===1||g.share_list===true).map(g=>g.appid));return games.filter(g=>ids.has(g.id));}
 return{connected,known,status,sharedGames};
})();
if(typeof module!=='undefined')module.exports=CompanionFriends;
