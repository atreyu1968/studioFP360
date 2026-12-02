const {contextBridge,ipcRenderer}=require('electron');
contextBridge.exposeInMainWorld('studioDesktop',Object.freeze({
  workspaceMode:()=>ipcRenderer.invoke('studio:workspace-mode'),
  loadWorkspace:()=>ipcRenderer.invoke('studio:load'),
  saveWorkspace:raw=>ipcRenderer.invoke('studio:save',raw),
  loadSettings:()=>ipcRenderer.invoke('studio:settings:load'),
  saveSettings:request=>ipcRenderer.invoke('studio:settings:save',request),
  generate:request=>ipcRenderer.invoke('studio:generate',request)
}));
