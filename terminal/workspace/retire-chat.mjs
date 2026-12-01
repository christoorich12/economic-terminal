// Preserve saved market layouts while removing the retired separate chat tab.
export function retireChatWorkspace(state,makeDefault) {
 const workspaces=state.workspaces.filter(ws=>ws.id!=='chat'&&ws.templateId!=='chat');
 if(!workspaces.length)return makeDefault();
 const ids=new Set(workspaces.map(ws=>ws.id));
 const tabOrder=[...new Set([...(state.tabOrder||[]).filter(id=>ids.has(id)),...workspaces.map(ws=>ws.id)])];
 return {...state,workspaces,tabOrder,activeWorkspaceId:ids.has(state.activeWorkspaceId)?state.activeWorkspaceId:tabOrder[0]};
}
