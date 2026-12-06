/** Lab-only, offline, accessible GoreeCloud icon reference. */
export const STUDIO_ICON_GROUPS = Object.freeze([
  { id:"navigation", title:"Navigation", description:"Find a place and move through it.", names:["home","search","menu","close","chevronDown","chevronRight","arrowLeft","arrowRight","more","external","chevronUp","chevronLeft","arrowUp","arrowDown","arrowUpRight","arrowDownLeft","firstPage","lastPage","expand","collapse","sidebar","compass","mapPin","moreVertical","sort","backToTop","arrowUpDown","arrowLeftRight","move","window","splitView","panelBottom","zoomIn","zoomOut","route","focus","homeFilled","compassFilled","mapPinFilled"] },
  { id:"actions", title:"Actions", description:"Act on content, files and choices.", names:["plus","minus","check","edit","trash","share","download","upload","filter","copy","cut","paste","undo","redo","refresh","save","print","link","unlink","bookmark","star","heart","pin","archive","restore","checkCircle","plusCircle","minusCircle","selectAll","duplicate","replace","merge","split","rotateLeft","rotateRight","bold","italic","underline","textAlignLeft","textAlignCenter","textAlignRight","send","bookmarkFilled","starFilled","heartFilled","pinFilled","checkCircleFilled","plusCircleFilled","minusCircleFilled"] },
  { id:"workspace", title:"Workspace", description:"Organize information and work.", names:["folder","file","calendar","clock","grid","list","cloud","sync","folderOpen","folderPlus","filePlus","fileCheck","fileCode","document","notebook","clipboard","inbox","mail","message","phone","contacts","calendarPlus","calendarCheck","timer","table","columns","kanban","chartBar","chartLine","chartPie","database","server","terminal","code","gitBranch","gitCommit","package","layers","fileImage","fileArchive","fileSearch","folderSearch","mailOpen","mailUnread","messagePlus","phoneIncoming","phoneOutgoing","calendarDay","calendarWeek","taskList","checkbox","checkboxEmpty","bookOpen","calculator","hardDrive","cpu","container","gitPullRequest","bug","tag","qrCode","folderFilled","fileFilled","mailFilled","messageFilled","calendarFilled","checkboxFilled","phoneFilled","brandIdentity","iconLibrary","dialog","backup","cloudOff","cloudDownload","cloudUpload","cloudCheck","cloudFilled","fileArchiveCompact","calendarWeekCompact","qrCodeCompact","fileVideo","fileScan","folderMove","filePdf"] },
  { id:"protection", title:"People & protection", description:"Identity, access and visibility.", names:["user","users","lock","shield","eye","eyeOff","unlock","key","fingerprint","shieldAlert","shieldOff","userPlus","userCheck","login","logout","shieldLock","shieldScan","keyRound","passkey","userMinus","userCircle","cloudLock","userFilled","shieldFilled","lockFilled","folderLock","eyeCheck","fingerprintCompact","shieldLockCompact","session","shieldKey"] },
  { id:"feedback", title:"Feedback", description:"Communicate status, notifications and guidance.", names:["info","alert","error","bell","help","sparkle","bellOff","activity","loading","flag","questionSquare","bellRing","warningDiamond","hourglass","bellFilled","alertFilled","infoFilled","errorFilled"] },
  { id:"banking", title:"Banking", description:"Accounts, payments and financial activity.", names:["bank","wallet","creditCard","banknote","transfer","receipt","savings","spendingChart","banknoteCompact","transactionHistory","paymentRequest"] },
  { id:"photos", title:"Photos", description:"Capture, browse and edit still images.", names:["photo","camera","crop","rotatePhoto","adjustExposure","favorite","portrait","photoCompare","image","imageFilled","photoBurst"] },
  { id:"videos", title:"Video & media", description:"Video, audio, playback, recording and editing.", names:["video","play","pause","stop","skipNext","film","trimVideo","captions","recordVideo","music","headphones","fileAudio","skipPrevious","mic","micOff","videoOff","fastForward","rewind","shuffle","repeat","equalizer","playFilled","pauseFilled","stopFilled","recordVideoCompact","pictureInPicture","videoTimeline"] },
  { id:"settings", title:"Settings", description:"Appearance, accessibility, devices, connectivity and preferences.", names:["sliders","toggle","palette","display","volume","wifi","language","accessibility","network","wifiOff","globe","monitor","smartphone","deviceLaptop","tablet","bluetooth","ethernet","settings","sun","moon","contrast","brightness","textSize","hand","toggleOn","toggleOff","battery","charging","power","batteryLow","batteryFull","moonFilled","volumeOff","volumeLow"] },
  { id:"albums", title:"Albums", description:"Organize, share and curate collections.", names:["album","albums","albumAdd","albumShared","albumLock","albumCover","collection","albumSort","albumSharedCompact","albumLockCompact"] },
  { id:"ai", title:"AI", description:"Assistants, models and generation workflows.", names:["aiAssistant","aiModel","aiChat","aiPrompt","aiGenerate","aiSummarize","aiImage","aiWorkflow","aiAssistantCompact","aiModelCompact","aiGenerateCompact","aiHistory","aiStop"] }
]);
const humanize = name => name.replace(/([a-z])([A-Z])/g,"$1 $2").replace(/^./, c=>c.toUpperCase());

// Search by intent without renaming canonical glyph tokens or conflating distinct actions.
const PURPOSE_KEYWORDS = Object.freeze({
  bank: "financial institution branch account", wallet: "balance money payment",
  banknote: "cash currency bill", transfer: "bank payment send money remittance",
  creditCard: "debit payment card", savings: "piggy bank deposit saving",
  spendingChart: "expenses spending finance report", receipt: "transaction proof invoice",
  photo: "picture photograph still image", image: "picture photograph still image",
  album: "photo collection", albums: "photo collections library",
  albumAdd: "new album create collection", albumShared: "shared collection people",
  albumLock: "private album protected collection", favorite: "like favorite heart",
  recordVideo: "capture video recording", play: "start playback", pause: "pause playback",
  captions: "closed captions subtitles cc", trimVideo: "cut video editing",
  volumeOff: "mute audio", wifiOff: "wireless disconnected", monitor: "desktop screen",
  settings: "preferences configuration gear", sliders: "adjust preferences controls",
  accessibility: "assistive access", aiPrompt: "instruction input prompt",
  aiSummarize: "summary condense extract key points", aiGenerate: "create generation",
  aiChat: "assistant conversation", aiImage: "generated picture", aiModel: "model neural network",
  shield: "security privacy protection", lock: "private secure locked",
  trash: "delete remove bin", restore: "recover undo deletion", search: "find lookup",
  transactionHistory: "payment ledger account activity", paymentRequest: "invoice request money",
  filePdf: "pdf document", fileVideo: "video document", fileScan: "scan document digitize",
  pictureInPicture: "floating video pip", photoBurst: "burst sequence photos",
  session: "login session account activity", shieldKey: "security key access",
  aiHistory: "generation history", aiStop: "stop generation cancel response"
});
const normalizedSearch = value => value.normalize("NFKC").toLocaleLowerCase().trim();
export function matchesStudioIcon(name, query) {
  const words=normalizedSearch(query).split(/\s+/).filter(Boolean);
  const base=name.replace(/(?:Compact|Filled)$/,"");
  const haystack=normalizedSearch([name,humanize(name),PURPOSE_KEYWORDS[name]||PURPOSE_KEYWORDS[base]||""].join(" "));
  return words.every(word=>haystack.includes(word));
}

export function initStudioIconLibrary(root, iconNames) {
  if (!root || !Array.isArray(iconNames) || !iconNames.length ||
      iconNames.some(name=>typeof name!=="string")) {
    throw new TypeError("Icon library requires its DOM root and original icon manifest");
  }
  const doc=root.ownerDocument, grid=root.querySelector("#icon-grid"),
    search=root.querySelector("#gc-studio-icon-search"),
    category=root.querySelector("#gc-studio-icon-category"),
    count=root.querySelector("#gc-studio-icon-results"),
    clear=root.querySelector("#gc-studio-icon-clear");
  if (!doc || !grid || !search || !category || !count || !clear) {
    throw new Error("Icon library requires its labeled native form controls");
  }
  const unique=new Set(iconNames);
  if (unique.size!==iconNames.length) throw new Error("Duplicate icon manifest entry");
  const known=new Set(STUDIO_ICON_GROUPS.flatMap(group=>group.names));
  const groups=STUDIO_ICON_GROUPS.map(group=>({...group,names:group.names.filter(name=>unique.has(name))}));
  const extra=iconNames.filter(name=>!known.has(name));
  if (extra.length) groups.push({id:"other",title:"Additional icons",description:"New source manifest entries.",names:extra});
  const all=[], sections=[];
  for(const group of groups) {
    if (!group.names.length) continue;
    const section=doc.createElement("section");
    section.className="gc-studio-icon-group";
    section.dataset.iconGroup=group.id;
    section.setAttribute("aria-label",group.title);
    const heading=doc.createElement("div");heading.className="gc-studio-icon-group-head";
    const copy=doc.createElement("div");
    const h=doc.createElement("h3");h.textContent=group.title;
    const p=doc.createElement("p");p.textContent=group.description;
    copy.append(h,p);
    const counter=doc.createElement("span");counter.className="gc-studio-icon-group-count";
    heading.append(copy,counter);
    const tiles=doc.createElement("div");tiles.className="gc-lab-icon-grid";
    for(const name of group.names) {
      const item=doc.createElement("div");item.className="gc-lab-icon-tile";
      item.dataset.iconName=name;item.dataset.iconGroup=group.id;
      const icon=doc.createElement("gc-icon");
      icon.setAttribute("name",name);icon.setAttribute("size",name.endsWith("Compact")?"16":"24");
      icon.setAttribute("aria-hidden","true");
      const label=doc.createElement("span");label.textContent=humanize(name);
      const token=doc.createElement("code");token.textContent=name;
      item.append(icon,label,token);tiles.append(item);all.push(item);
    }
    section.append(heading,tiles);grid.append(section);sections.push({section,group,counter});
  }
  let disposed=false;
  function filter() {
    if(disposed)return 0;
    const term=search.value.trim(),selected=category.value;
    let shown=0;
    const counts=new Map();
    for(const item of all) {
      const hit=matchesStudioIcon(item.dataset.iconName,term)&&
        (selected==="all"||selected===item.dataset.iconGroup);
      item.hidden=!hit;
      if(hit){shown++;counts.set(item.dataset.iconGroup,(counts.get(item.dataset.iconGroup)||0)+1);}
    }
    for(const entry of sections) {
      const n=counts.get(entry.group.id)||0;
      entry.section.hidden=n===0;entry.counter.textContent=String(n).padStart(2,"0");
    }
    count.textContent=shown?shown+" of "+all.length+" original icons shown":
      "No matching icons. Change the search or category.";
    clear.hidden=!term&&selected==="all";
    return shown;
  }
  function reset(){search.value="";category.value="all";filter();search.focus();}
  search.addEventListener("input",filter);
  category.addEventListener("change",filter);
  clear.addEventListener("click",reset);
  filter();
  return Object.freeze({filter,dispose(){
    if(disposed)return;disposed=true;
    search.removeEventListener("input",filter);
    category.removeEventListener("change",filter);
    clear.removeEventListener("click",reset);
    for(const entry of sections)entry.section.remove();
    count.textContent="";clear.hidden=true;
  }});
}
