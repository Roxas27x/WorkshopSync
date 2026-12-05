const listActionNames=new Set(['newList','renameList','createList','saveListName','deleteList','confirmDeleteList','listSharing','saveListSharing','adopt','saveToList','chooseFriends','chooseFollowFriends','saveFriendFilter','saveFollowFriends','installOwnList']);
const ownListSelections=new Map();let selectedFriendIds=new Set(),friendSourceList=null;
function ownList(){const lists=ModLists.ensure(current()),id=ownListSelections.get(game);return lists.find(list=>list.id===id)||lists[0]||null;}
function friendOptions(){return{peer,mode,...(peer==='selected'?{peers:[...selectedFriendIds]}:{}),...(friendSourceList?{sourceList:friendSourceList}:{})};}
function audienceLabel(value){const a=ModLists.audience(value);return a.mode==='private'?'Private':a.mode==='all'?'All connected friends':`${a.friends.length} selected friends`;}
function listToolbar(){
 const list=ownList(),lists=ModLists.ensure(current());
 return `<div class="list-toolbar"><label for="my-list-select">My lists</label><select id="my-list-select" aria-label="Choose my mod list">${lists.map(l=>`<option value="${esc(l.id)}" ${list?.id===l.id?'selected':''}>${esc(l.name)} · ${l.items.length}</option>`).join('')}</select><button class="small primary" data-action="newList">＋ New list</button>${list?`<button class="small" data-action="renameList">Rename</button><button class="small" data-action="listSharing">Share list</button><button class="small" data-action="deleteList">Delete</button><div class="list-preferences"><span>${esc(audienceLabel(list.audience))}${!current().shareList&&list.audience.mode!=='private'?' · game sharing off':''}</span><label><input id="list-auto-sync" type="checkbox" ${list.sync?'checked':''}> Include in auto-sync</label></div>`:''}</div>`;
}
function audienceEditor(value){
 const a=ModLists.audience(value),friends=CompanionFriends.known(state.friends);
 return `<label for="audience-mode">Who can see this?</label><select id="audience-mode"><option value="private" ${a.mode==='private'?'selected':''}>Only me</option><option value="all" ${a.mode==='all'?'selected':''}>All connected friends</option><option value="selected" ${a.mode==='selected'?'selected':''}>Selected friends</option></select><div id="audience-friends" class="friend-choices" ${a.mode==='selected'?'':'hidden'}>${friends.map(friend=>`<label><input type="checkbox" data-recipient="${friend.id}" ${a.friends.includes(friend.id)?'checked':''}> ${esc(friend.name)}${friend.companionAvailable===false?' · Sharing unavailable':''}</label>`).join('')||'<p>Connect friends through WorkshopSync to choose recipients.</p>'}</div>`;
}
function readAudience(){return{mode:$('#audience-mode').value,friends:[...document.querySelectorAll('[data-recipient]:checked')].map(e=>e.dataset.recipient)};}
function showListName(rename=false){const list=ownList();modal(rename?'Rename list':'New mod list',`<label for="list-name">List name</label><input type="text" id="list-name" maxlength="80" value="${rename?esc(list.name):''}" placeholder="For example: Friday zombies or Vanilla plus"><p class="hint">New lists start private and are excluded from automatic installs.</p>`,`<button data-action="close">Cancel</button><button class="primary" data-action="${rename?'saveListName':'createList'}">${rename?'Save name':'Create list'}</button>`);$('.modal').dataset.listId=rename?list.id:'';}
function showAddToList(){const lists=ModLists.ensure(current()),list=ownList();modal('Add selected mods to a list',`<p>${selected.size} ${selected.size===1?'item':'items'} selected.</p><label for="destination-list">Destination list</label><select id="destination-list">${lists.map(l=>`<option value="${esc(l.id)}" ${list?.id===l.id?'selected':''}>${esc(l.name)}</option>`).join('')}<option value="__new">＋ Create a new list</option></select><div id="destination-name" ${lists.length?'hidden':''}><label for="new-list-name">New list name</label><input type="text" id="new-list-name" maxlength="80" placeholder="Name your new list"></div>`,'<button data-action="close">Cancel</button><button class="primary" data-action="saveToList">Add to list</button>');}
function showFriendChoices(follow=false){
 const g=current();
 const chosen=follow?new Set(g.following.filter(f=>f.mode===mode&&(friendSourceList?f.id===friendSourceList.friendId&&f.listId===friendSourceList.listId:!f.listId)).map(f=>f.id)):peer==='selected'?selectedFriendIds:peer==='all'?new Set(peers().map(f=>f.id)):new Set([peer]);
 const available=peers().filter(friend=>!follow||FriendItems.shares(friend,game,mode)).filter(friend=>!friendSourceList||friend.id===friendSourceList.friendId);
 const friends=new Map(available.map(friend=>[friend.id,friend]));
 if(follow)for(const id of chosen){
  if(!friends.has(id))friends.set(id,{id,name:state.friends.find(friend=>friend.id===id)?.name||'Steam friend '+id,companionAvailable:false});
 }
 modal(follow?'Choose friends to sync':'Choose friends to browse',`<p>${follow?'Follow future additions from these friends. The game’s Auto-sync switch controls automatic installs.':'Show and install items from the friends you select.'}</p><div class="friend-choices">${[...friends.values()].map(friend=>`<label><input type="checkbox" data-pick-friend="${friend.id}" ${chosen.has(friend.id)?'checked':''}> ${esc(friend.name)}${friend.companionAvailable===false?' · Sharing unavailable':''}</label>`).join('')}</div>`,'<button data-action="close">Cancel</button><button class="primary" data-action="'+(follow?'saveFollowFriends':'saveFriendFilter')+'">Save selection</button>');
}
async function handleListAction(action,e){
 const g=current(),list=g&&ownList();
 if(action==='installOwnList'){const result=await call('installOwnList',{game,listId:list.id});toast(result.requested?`Requested ${result.requested} subscriptions.`:'No new available mods to install.');return true;}
 if(action==='newList'||action==='renameList'){showListName(action==='renameList');return true;}
 if(action==='createList'){const result=await call('listCreate',{game,name:$('#list-name').value});ownListSelections.set(game,result.listId);close();tab='list';selected.clear();render();return true;}
 if(action==='saveListName'){await call('listRename',{game,listId:$('.modal').dataset.listId,name:$('#list-name').value});close();return true;}
 if(action==='deleteList'){modal('Delete '+esc(list.name)+'?',`<p>This removes the list and stops sharing it. Your Steam subscriptions and downloaded mods stay in place.</p>`,'<button data-action="close">Cancel</button><button data-action="confirmDeleteList">Delete list</button>');$('.modal').dataset.listId=list.id;return true;}
 if(action==='confirmDeleteList'){await call('listDelete',{game,listId:$('.modal').dataset.listId});selected.clear();close();render();return true;}
 if(action==='listSharing'){modal('Share '+esc(list.name),`${audienceEditor(list.audience)}<p class="hint">The game’s Sharing audience also applies. Full subscription sharing is controlled separately in that menu. Items marked private are excluded from every shared list.</p>`,'<button data-action="close">Cancel</button><button class="primary" data-action="saveListSharing">Save sharing</button>');$('.modal').dataset.listId=list.id;return true;}
 if(action==='saveListSharing'){await call('listShare',{game,listId:$('.modal').dataset.listId,audience:readAudience()});close();return true;}
 if(action==='adopt'){showAddToList();return true;}
 if(action==='saveToList'){const targetListId=$('#destination-list').value;await call('adopt',{game,ids:[...selected],...(tab==='friends'?friendOptions():{}),...(tab==='workshop'?{workshop:true}:{}),...(targetListId==='__new'?{newListName:$('#new-list-name').value}:{targetListId})},'Saved to your list.');selected.clear();close();render();return true;}
 if(action==='chooseFriends'||action==='chooseFollowFriends'){showFriendChoices(action==='chooseFollowFriends');return true;}
 if(action==='saveFriendFilter'){selectedFriendIds=new Set([...document.querySelectorAll('[data-pick-friend]:checked')].map(box=>box.dataset.pickFriend));peer='selected';friendSourceList=null;selected.clear();close();render();await call('friendItems',{game});return true;}
 if(action==='saveFollowFriends'){await call('followFriends',{game,mode,friendIds:[...document.querySelectorAll('[data-pick-friend]:checked')].map(box=>box.dataset.pickFriend),sourceList:friendSourceList});close();return true;}
 return false;
}
function toggleItemRow(id,keyboard=false){selected.has(id)?selected.delete(id):selected.add(id);render();if(keyboard)document.querySelector(`[data-select-row="${id}"]`)?.focus({preventScroll:true});}
