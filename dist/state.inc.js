// Included inside the application closure by prepare_assets.py.
let appDb=null,saveTimer=null,saveChain=Promise.resolve();
function queueSave(){clearTimeout(saveTimer);saveTimer=setTimeout(saveState,250);}
function saveState(){
 if(!appDb)return Promise.resolve();
 if(topic&&!viewing&&page==='slides'&&main.querySelector('#bp-slide'))own[topic]=main.querySelector('#bp-slide').value;
 if(audioIndex>=0&&Number.isFinite(audio.currentTime))library[audioIndex].position=audio.currentTime;
 const state={own,images,records,chosen,boundIndex,audioIndex,audioLinks,legacyEnabled,projectAudioKey,projectExamples,playbackRate:+speed.value,
  edition:editionSnapshot(),positions:library.map(x=>({key:x.name+'|'+x.size,position:x.position||0})),drafts};
 saveChain=saveChain.catch(()=>{}).then(()=>new Promise((resolve,reject)=>{
  const tx=appDb.transaction('state','readwrite');tx.objectStore('state').put(state,'current');
  tx.oncomplete=resolve;tx.onerror=()=>{say('Не удалось сохранить изменения. Возможно, на устройстве мало места.');reject(tx.error);};
 }));
 return saveChain;
}
function storeAudio(file){
 if(!appDb){say('Хранилище пока недоступно.');return;}
 const tx=appDb.transaction('audio','readwrite');
 tx.objectStore('audio').put({name:file.name,size:file.size,file},file.name+'|'+file.size);
 tx.onerror=()=>say('Не удалось сохранить аудиокнигу. Проверьте свободное место.');
 tx.oncomplete=()=>queueSave();
}
function requestValue(store,key){return new Promise((resolve,reject)=>{const req=appDb.transaction(store,'readonly').objectStore(store).get(key);req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error);});}
function refreshAudioLibrary(){
 audioChoice.replaceChildren(...library.map((x,i)=>{const o=document.createElement('option');o.value=String(i);o.textContent=x.name;return o;}));
 root.querySelector('[data-audio-count]').textContent='Файлов: '+library.length;
 root.querySelector('[data-audio-library]').hidden=!library.length;
 root.querySelector('[data-audio-empty]').hidden=!!library.length;
 if(legacyEnabled&&boundIndex>=0&&library[boundIndex])root.querySelector('[data-audio-binding]').textContent='Примеры «Проектора» → '+library[boundIndex].name;
}
async function initializeStorage(){
 root.inert=true;
 try{
  await new Promise((resolve,reject)=>{const request=indexedDB.open('projector-reality',1);
   request.onupgradeneeded=()=>{request.result.createObjectStore('state');request.result.createObjectStore('audio');};
   request.onsuccess=()=>{appDb=request.result;resolve();};request.onerror=()=>reject(request.error);
  });
  const state=await requestValue('state','current');
  if(state){restoreEditionState(state.edition);Object.assign(audioLinks,state.audioLinks||{});legacyEnabled=false;projectAudioKey=state.projectAudioKey||null;projectExamples=Array.isArray(state.projectExamples)?state.projectExamples:[];for(const x of projectExamples){const s=sources.find(s=>exampleKey(s)===exampleKey(x));if(s&&typeof x.text==='string')s.text=x.text;}Object.assign(own,state.own||{});Object.assign(images,state.images||{});records.push(...(state.records||[]));Object.assign(drafts,state.drafts||{});chosen=Math.min(bank.length-1,Math.max(0,state.chosen||0));speed.value=String(state.playbackRate||1);}
  const audioFiles=await new Promise((resolve,reject)=>{const r=appDb.transaction('audio','readonly').objectStore('audio').getAll();r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error);});
  // Preserve insertion order from the saved metadata, including the linked source.
  const order=state?.positions||[];audioFiles.sort((a,b)=>{const ai=order.findIndex(x=>x.key===a.name+'|'+a.size),bi=order.findIndex(x=>x.key===b.name+'|'+b.size);return (ai<0?1e6:ai)-(bi<0?1e6:bi);});
  audioFiles.forEach(x=>library.push({...x,url:URL.createObjectURL(x.file),position:order.find(p=>p.key===x.name+'|'+x.size)?.position||0}));
  boundIndex=state&&Number.isInteger(state.boundIndex)&&library[state.boundIndex]?state.boundIndex:-1;
  refreshAudioLibrary();refreshProjectAudio();if(library.length)loadAudio(state&&library[state.audioIndex]?state.audioIndex:0);
 }catch(error){say('Сохранение недоступно. Закройте и снова откройте приложение.');}
 root.inert=false;render();
}
const drafts={};
root.addEventListener('input',e=>{
 if(e.target.id==='bp-slide'&&topic)own[topic]=e.target.value;
 if(e.target.id==='bp-declaration')drafts['d:'+date+':'+chosen]=e.target.value;
 if(e.target.id==='bp-observation')drafts['o:'+date]=e.target.value;
 queueSave();
});
root.addEventListener('click',queueSave);root.addEventListener('change',queueSave);
audio.addEventListener('timeupdate',queueSave);
document.addEventListener('visibilitychange',()=>{if(document.hidden)saveState();});
window.projectorSave=saveState;
window.projectorBack=()=>{
 if(!settings.hidden){showSettings(false);return true;}
 if(viewing){viewing=false;slideEditor();return true;}
 if(topic){if(main.querySelector('#bp-slide'))own[topic]=main.querySelector('#bp-slide').value;topic=null;slides();saveState();return true;}
 if(page!=='slides'){go('slides');return true;}
 return false;
};
initializeStorage().then(initializeGuides);
