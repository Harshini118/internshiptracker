/* Resume-only migration policy. No account credentials or authorization profile. */
(function(root){
'use strict';
function normalizeBase(value){
 if(!value||typeof value.text!=='string'||!value.text.trim())return null;
 return {text:value.text.slice(0,100000),source:typeof value.source==='string'?value.source.slice(0,200):'',updatedAt:typeof value.updatedAt==='string'?value.updatedAt:''};
}
function chooseBase(accountBase,deviceBase,anonymous,id){
 // An existing account version wins during migration. Explicit later saves use
 // the current loaded account state and the ordinary sync edit queue.
 const cloud=normalizeBase(accountBase),device=normalizeBase(deviceBase);
 if(cloud)return {base:cloud,source:'account'};
 if(device)return {base:device,source:'device'};
 if(anonymous&&(!anonymous.adoptedBy||anonymous.adoptedBy===id)){
  const base=normalizeBase(anonymous.base);if(base)return {base,source:'before-sign-in'};
 }
 return {base:null,source:'none'};
}
const api={normalizeBase,chooseBase};if(typeof module!=='undefined')module.exports=api;root.NextOfferResumeStore=api;
})(typeof window!=='undefined'?window:globalThis);
