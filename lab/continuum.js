// Source-only, local geometry preference. Never stores content or account state.
export const layoutKey="gc-ui.lab.files.layout.v1";
const valid=ratio=>Number.isInteger(ratio)&&ratio>=30&&ratio<=55;
export function createContinuum(storageProvider){
  if(typeof storageProvider!=="function")throw new TypeError("Storage provider required");
  function read(){
    try{
      const raw=storageProvider().getItem(layoutKey);
      if(raw===null)return {status:"empty",ratio:40};
      if(typeof raw!=="string"||raw.length>96)return {status:"invalid",ratio:40};
      const data=JSON.parse(raw);
      if(!data||Object.keys(data).length!==2||data.version!==1||!valid(data.ratio))
        return {status:"invalid",ratio:40};
      return {status:"restored",ratio:data.ratio};
    }catch(e){return {status:e instanceof SyntaxError?"invalid":"unavailable",ratio:40};}
  }
  function save(ratio){
    if(!valid(ratio))return "invalid";
    try{
      const storage=storageProvider(),raw=JSON.stringify({version:1,ratio});
      storage.setItem(layoutKey,raw);
      return storage.getItem(layoutKey)===raw?"saved":"unavailable";
    }catch{return "unavailable";}
  }
  function forget(){
    try{
      const storage=storageProvider();storage.removeItem(layoutKey);
      return storage.getItem(layoutKey)===null?"forgotten":"unavailable";
    }catch{return "unavailable";}
  }
  return Object.freeze({read,save,forget});
}
