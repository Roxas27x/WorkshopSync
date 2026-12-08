function utilityOwners(row,g){
 if(tab==='friends'){
  const names=[...new Set((row.friendSources||[]).map(friend=>friend.name))],label=names.slice(0,2).join(', ')+(names.length>2?` +${names.length-2}`:'');
  return `<span class="friend-owners" title="${esc(names.join(', '))}">${esc(label||'Shared friend list')}</span>`;
 }
 const history=g.itemHistory?.[row.id],names=sourceNames(history?.sources||row.addedBy);
 return history?`<button class="history-link" data-action="itemHistory" data-id="${esc(row.id)}" title="Open download history">${esc(names)}</button>`:`<span class="owner-name">${esc(names)}</span>`;
}
const dateSortOptions=[['dateNewest','Added / downloaded: newest first'],['dateOldest','Added / downloaded: oldest first']];
function itemDate(row,g){
 const history=g.itemHistory?.[row.id];
 const value=history?.requestedAt||history?.downloadedAt||row.addedAt;
 if(!value)return null;
 const timestamp=new Date(value).getTime();
 return Number.isFinite(timestamp)?timestamp:null;
}
function compareItemDates(a,b,g,oldestFirst){
 const left=itemDate(a,g),right=itemDate(b,g);
 if(left===null)return right===null?0:1;
 if(right===null)return -1;
 return oldestFirst?left-right:right-left;
}
function utilityDate(row,g){
 const h=g.itemHistory?.[row.id],value=itemDate(row,g);
 if(value===null)return '<span class="quiet">—</span>';
 const estimate=!h?.requestedAt&&h?.downloadTimeSource==='folder-created';
 const kind=h?.requestedAt?'Requested':h?.downloadedAt?(estimate?'Local file date (estimate)':'Files detected'):'Saved to list';
 const date=new Date(value).toLocaleString([],{month:'short',day:'numeric',hour:'numeric',minute:'2-digit'});
 return `<span class="install-meta" title="${esc(kind+' · '+localDate(value))}"><span>${esc(date)}</span><small>${esc(kind)}</small></span>`;
}
function utilityTable(g,list){
 const order=tab==='friends'?friendSort:sort;
 const dateDirection=order==='dateNewest'?'descending':order==='dateOldest'?'ascending':'none';
 return `<div class="library-table-wrapper"><table class="library-table ${tab==='subscriptions'?'with-sizes':''}"><colgroup><col class="select-column"><col class="item-column"><col class="owner-column"><col class="date-column"><col class="status-column">${tab==='subscriptions'?'<col class="size-column">':''}<col class="action-column"></colgroup><thead class="table-head"><tr><th><input id="select-all" type="checkbox" aria-label="Select all visible items" ${list.every(r=>selected.has(r.id))?'checked':''}></th><th scope="col">Workshop item</th><th scope="col">${tab==='friends'?'Shared by':'Added by'}</th><th scope="col" class="column-date" aria-sort="${dateDirection}"><button type="button" class="text-button column-sort" data-action="sortDate" title="Sort by date, ${dateDirection==='descending'?'oldest':'newest'} first">Added / downloaded <span aria-hidden="true">${dateDirection==='descending'?'↓':dateDirection==='ascending'?'↑':'↕'}</span></button></th><th scope="col">Status</th>${tab==='subscriptions'?`<th scope="col" aria-sort="${sort==='size'?'descending':sort==='sizeAsc'?'ascending':'none'}"><button class="text-button column-sort" data-action="sortSize">Size ${sort==='size'?'↓':sort==='sizeAsc'?'↑':''}</button></th>`:''}<th scope="col" class="action-heading">Actions</th></tr></thead><tbody>${list.map(r=>`<tr class="row ${selected.has(r.id)?'is-selected':''}" data-select-row="${esc(r.id)}" tabindex="0" aria-selected="${selected.has(r.id)}"><td><input type="checkbox" data-select="${esc(r.id)}" aria-label="Select ${esc(r.title)}" ${selected.has(r.id)?'checked':''}></td><td class="row-title"><div class="item-title-cell"><button class="thumb mod-thumb" data-action="modDetails" data-id="${esc(r.id)}" aria-label="Details for ${esc(r.title)}">${r.image?`<img src="${esc(r.image)}" alt="" loading="lazy">`:'▧'}</button><div><button class="mod-title" data-action="modDetails" data-id="${esc(r.id)}"><strong title="${esc(r.title)}">${esc(r.title)}</strong></button><span>Workshop #${esc(r.id)}</span></div></div></td><td class="owner-cell">${utilityOwners(r,g)}</td><td class="column-date">${utilityDate(r,g)}</td><td>${status(r,g)}</td>${tab==='subscriptions'?sizeCell(r,g):''}<td><div class="row-actions">${tab==='friends'?friendInstallButton(r,g):''}<button class="text-button" data-action="open" data-id="${esc(r.id)}" aria-label="View details for ${esc(r.title)}">View</button></div></td></tr>`).join('')}</tbody></table></div>`;
}
function utilityRecent(g){
 const events=(state.modActivity||[]).filter(event=>event.appid===g.id).slice(0,2);
 if(!events.length)return '';
 return `<section class="utility-recent" aria-label="Recent activity"><div class="recent-heading"><h2>Recent activity</h2><button class="text-button" data-action="tab" data-id="activity">View activity ↗</button></div>${events.map(event=>`<div class="recent-event"><span class="recent-marker">${event.type==='requested'?'＋':event.type==='updated'?'↻':'↓'}</span><div><button class="mod-title" data-action="modDetails" data-id="${esc(event.id)}"><strong>${esc(event.title)}</strong></button><span>${event.type==='requested'?'Subscription requested':event.type==='updated'?'Steam update detected':'Downloaded files detected'} · ${esc(sourceNames(event.sources))}</span></div><time>${esc(new Date(event.observedAt||event.at).toLocaleString([],{month:'short',day:'numeric',hour:'numeric',minute:'2-digit'}))}</time></div>`).join('')}</section>`;
}
function renderUtilityView(){
 if(!state)return;applyAppearance();renderInstallReviews();$('#main').classList.toggle('friends-view',tab==='friends');renderUpdates();renderGameLibrary();renderFriendsSidebar();
 $('#connection-status').textContent=state.connected&&state.relay.connected?'● Steam & friends connected':state.relay.pending?'Confirm Steam in your browser…':'Connect Steam & friends';
 $('#away-count').textContent=state.unreviewedMods||0;$('#stop-install').hidden=!state.installBatch;$('#stop-install').disabled=!!state.installBatch&&(state.installBatch.stopping||state.installBatch.completed>=state.installBatch.total);$('#stop-install').textContent=state.installBatch?.stopping?'Stopping…':'Stop this batch';
 $('#busy').textContent=state.progress||(state.verifyingGames?'Checking Workshop support…':state.busy?'Working…':'');$('#footer-status').textContent=`${state.games.filter(g=>g.sync).length} games syncing`;
 const g=current();if(g&&!showUnavailable){const hidden=new Set(rawRows().filter(WorkshopAvailability.unresolved).map(row=>row.id));for(const id of selected)if(hidden.has(id))selected.delete(id);}
 if(!g){$('#main').innerHTML='<h1>Workshop library</h1><p class="empty-library-note">Only games with Workshop support appear here.</p>'+empty(state.verifyingGames?'Checking your Steam library…':'Find your Workshop games','Connect Steam & friends and refresh your library to get started.','<button data-action="refreshLibrary">Refresh library</button><button data-action="folder">Choose Steam folder</button><button data-action="addGame">Add game</button><button class="primary" data-action="login">Connect Steam & friends</button>');return;}
 const focusId=['search','workshop-query'].find(id=>document.activeElement?.id===id),focused=!!focusId,caret=focused?document.activeElement.selectionStart:0;
 const counts={subscriptions:g.subscribedIds.length,installed:g.installed.length,list:ModLists.ensure(g).length,friends:peers().length,activity:state.unreviewedMods||0};
 const notes={workshop:'Find mods on Steam Workshop for this game, then choose how to install or save them.',subscriptions:'Your current Steam subscriptions, including items still waiting to download.',installed:'Workshop files on this PC. Source and dates are recorded where known.',list:'Organize mods into separate lists and choose who can see each one.',friends:'Browse the subscriptions and chosen lists shared by connected friends.',activity:'Download requests, detected files, and additions while you were away.'};
 const actions=tab==='subscriptions'?`<button class="small" data-action="blacklist">Blacklist${g.autoSyncBlacklist?.length?' ('+g.autoSyncBlacklist.length+')':''}</button><button class="small" data-action="refreshLibrary"${off()}>↻ Refresh library</button>`:tab==='installed'?`<button class="small" data-action="refreshLibrary"${off()}>↻ Refresh library</button><button class="small" data-action="diagnostics">Scan details</button>`:tab==='list'?`<button class="small" data-action="installOwnList" ${state.busy||!ownList()?.items.length?'disabled':''}>Install this list</button>`:tab==='friends'?`<button class="small" data-action="refreshFriends"${off()}>↻ Refresh friends</button>`:'';
 $('#main').innerHTML=`<div class="utility-page-top"><div><h1>${esc(g.name)}</h1><p>${g.subscribedIds.length} subscriptions · ${peers().length} compatible friends</p></div><div class="utility-page-actions"><div class="current-sync"><span>Auto-sync ${g.sync?'on':'off'}</span><button class="switch" role="switch" aria-label="Synchronize ${esc(g.name)}" aria-checked="${g.sync}" title="Automatic downloads from your chosen list and followed friends" data-action="toggle"></button></div><button class="small" data-action="sharing"${off()}>Sharing</button><button class="small primary" data-action="paste"${off()}>＋ Add links</button></div></div><nav class="tabs" aria-label="Library views">${[['subscriptions','Subscribed'],['list','My lists'],['friends','Friends'],['workshop','Workshop'],['activity','Activity']].map(([key,label])=>`<button class="tab ${tab===key?'current':''}" data-action="tab" data-id="${key}">${label}${counts[key]?`<span class="count">${counts[key]}</span>`:''}</button>`).join('')}</nav><div class="section-title"><p>${notes[tab]}</p><div class="section-buttons">${actions}</div></div>${tab==='workshop'?workshopView():tab==='friends'?friendView():tab==='activity'?activityView():`${tab==='list'?listToolbar():''}<div class="toolbar"><div class="search"><input id="search" aria-label="Search mods" placeholder="Search mods or Workshop IDs…" value="${esc(query)}"></div><select id="sort" aria-label="Sort mods">${[['name','Name: A → Z'],['downloaded','Newest downloads'],['added','Newest additions'],...dateSortOptions,['updated','Mod published update'],['size','Size: largest first'],['sizeAsc','Size: smallest first']].map(([key,label])=>`<option value="${key}" ${sort===key?'selected':''}>${label}</option>`).join('')}</select></div>${availabilityControl()}${bulk()}${table()}<div class="list-note"><span>${rows().length} items shown</span><span>${tab==='subscriptions'?esc(g.subscriptionSource||'Steam account'):tab==='list'?audienceLabel(ownList()?.audience):'Local files'}</span></div>${utilityRecent(g)}`}`;
 if(focused){$('#'+focusId)?.focus();$('#'+focusId)?.setSelectionRange(caret,caret);}
}
