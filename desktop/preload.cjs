const {contextBridge,ipcRenderer}=require('electron');
contextBridge.exposeInMainWorld('studioDesktop',Object.freeze({
  loadWorkspace:()=>ipcRenderer.invoke('studio:load'),
  saveWorkspace:raw=>ipcRenderer.invoke('studio:save',raw),
  generate:request=>ipcRenderer.invoke('studio:generate',request)
}));
