'use strict';
const { contextBridge, ipcRenderer } = require('electron');
const names = ['state', 'install', 'pickRom', 'play', 'openEngine', 'manual', 'pickDir', 'rescan', 'backup', 'restore', 'cover', 'installCompiler', 'open', 'setting'];
const api = { on: (fn) => ipcRenderer.on('event', (_e, m) => fn(m)) };
for (const n of names) api[n] = (...a) => ipcRenderer.invoke(n, ...a);
contextBridge.exposeInMainWorld('ol', api);
