(() => {
  const KEY = "studydeck.tasks.v1";
  const uiKey = "studydeck.preferences.v1";
  const $ = (selector) => document.querySelector(selector);
  const els = {list:$("#task-list"),empty:$("#empty-state"),noResults:$("#no-results"),dialog:$("#task-dialog"),form:$("#task-form"),title:$("#task-title"),subject:$("#task-subject"),date:$("#task-date"),priority:$("#task-priority"),search:$("#search"),filter:$("#filter")};
  const safeRead = (key, fallback) => { try { const parsed=JSON.parse(localStorage.getItem(key)); return parsed ?? fallback; } catch { return fallback; } };
  let tasks = safeRead(KEY, []).filter(t => t && typeof t.id === "string" && typeof t.title === "string");
  let prefs = safeRead(uiKey, {language:"en",dark:false});
  let seconds = 25*60, timer = null;
  const translations = {subject:{Math:{en:"Math",ar:"رياضيات"},English:{en:"English",ar:"الإنجليزية"},Science:{en:"Science",ar:"علوم"},Arabic:{en:"Arabic",ar:"العربية"},"Social Studies":{en:"Social Studies",ar:"دراسات اجتماعية"},Other:{en:"Other",ar:"أخرى"}},priority:{high:{en:"High priority",ar:"أولوية عالية"},normal:{en:"Normal",ar:"أولوية عادية"},low:{en:"Low priority",ar:"أولوية منخفضة"}}};
  const lang = () => prefs.language === "ar" ? "ar" : "en";
  const save = () => localStorage.setItem(KEY, JSON.stringify(tasks));
  const persistPrefs = () => localStorage.setItem(uiKey, JSON.stringify(prefs));
  const escapeHtml = value => String(value).replace(/[&<>"']/g, c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  const dateKey = date => { if (!date) return ""; const d=new Date(`${date}T00:00:00`); return Number.isNaN(d.valueOf())?"":`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`; };
  const todayKey = () => dateKey(new Date().toISOString().slice(0,10));
  const dateDistance = value => { if(!value)return null; const a=new Date(`${todayKey()}T00:00:00`),b=new Date(`${value}T00:00:00`);return Math.round((b-a)/86400000); };
  const t = (en,ar) => lang()==="ar"?ar:en;
  function applyLanguage(){
    document.documentElement.lang=lang();document.body.dir=lang()==="ar"?"rtl":"ltr";
    document.querySelectorAll("[data-en]").forEach(node=>{node.textContent=node.dataset[lang()]||node.dataset.en});
    document.querySelectorAll("[data-en-placeholder]").forEach(node=>node.placeholder=node.dataset[lang()+"Placeholder"]||node.dataset.enPlaceholder);
    $("#language-button").textContent=lang()==="en"?"العربية":"English";
    $("#theme-button").setAttribute("aria-label",t("Toggle color theme","تغيير المظهر"));
    els.search.setAttribute("aria-label",t("Search assignments","ابحث في الواجبات"));
    els.filter.setAttribute("aria-label",t("Filter assignments","تصفية الواجبات"));
    $("#today-label").textContent=new Intl.DateTimeFormat(lang()==="ar"?"ar-EG":"en-US",{weekday:"long",month:"long",day:"numeric"}).format(new Date()).toLocaleUpperCase(lang()==="ar"?"ar-EG":"en-US");
    render();
  }
  function dueText(task){if(!task.due)return t("No due date","بلا موعد");const diff=dateDistance(task.due);if(diff<0)return t(`Overdue ${Math.abs(diff)}d`,`متأخر ${Math.abs(diff)} يوم`);if(diff===0)return t("Due today","اليوم");if(diff===1)return t("Due tomorrow","غداً");return new Intl.DateTimeFormat(lang()==="ar"?"ar-EG":"en-US",{month:"short",day:"numeric"}).format(new Date(`${task.due}T00:00:00`));}
  function render(){
    const open=tasks.filter(x=>!x.done),done=tasks.filter(x=>x.done),soon=open.filter(x=>{const d=dateDistance(x.due);return d!==null&&d>=0&&d<=7});
    $("#stat-total").textContent=open.length;$("#stat-done").textContent=done.length;$("#stat-soon").textContent=soon.length;$("#nav-count").textContent=open.length;
    const query=els.search.value.trim().toLocaleLowerCase();const status=els.filter.value;
    const visible=tasks.filter(x=>(status==="all"||(status==="open"&&!x.done)||(status==="done"&&x.done))&&(!query||`${x.title} ${x.subject}`.toLocaleLowerCase().includes(query))).sort((a,b)=>Number(a.done)-Number(b.done)||(a.due||"9999").localeCompare(b.due||"9999")||(a.created||0)-(b.created||0));
    els.list.replaceChildren();
    for(const task of visible){const row=document.createElement("article");row.className=`task-row${task.done?" is-done":""}`;const d=dateDistance(task.due);const dueClass=!task.done&&d!==null&&d<0?"overdue":(!task.done&&d!==null&&d<=1?"soon":"");const subjectKey=(task.subject||"Other").toLowerCase().replaceAll(" ","-");const subjectName=translations.subject[task.subject]?.[lang()]||escapeHtml(task.subject||t("Other","أخرى"));const priority=task.priority==="high"?`<span class="priority-mark" title="${translations.priority.high[lang()]}">◆</span>`:"";
      row.innerHTML=`<button class="check-button" type="button" aria-label="${task.done?t("Mark as not done","إعادة المهمة لقيد الإنجاز"):t("Mark completed","وضع علامة مكتمل")}">${task.done?"✓":""}</button><div class="task-main"><div class="task-title" title="${escapeHtml(task.title)}">${escapeHtml(task.title)}</div><div class="task-meta"><span class="subject-dot ${subjectKey}"></span><span>${subjectName}</span>${priority}<span>·</span><span>${translations.priority[task.priority||"normal"][lang()]}</span></div></div><div><span class="due-chip ${dueClass}">${dueText(task)}</span><button class="row-delete" type="button" aria-label="${t("Delete assignment","حذف الواجب")}">×</button></div>`;
      row.querySelector(".check-button").addEventListener("click",()=>{task.done=!task.done;save();render()});row.querySelector(".row-delete").addEventListener("click",()=>{tasks=tasks.filter(x=>x.id!==task.id);save();render()});els.list.append(row);
    }
    const isEmpty=tasks.length===0;els.empty.style.display=isEmpty?"block":"none";els.list.style.display=isEmpty?"none":"grid";els.noResults.hidden=isEmpty||visible.length>0;
  }
  function openDialog(){els.form.reset();$("#dialog-title").textContent=t("Add an assignment","أضف واجباً");els.dialog.showModal();setTimeout(()=>els.title.focus(),30)}
  ["#add-task-top","#add-task-inline","#empty-add"].forEach(id=>$(id).addEventListener("click",openDialog));
  ["#close-dialog","#cancel-dialog"].forEach(id=>$(id).addEventListener("click",()=>els.dialog.close()));
  els.dialog.addEventListener("click",e=>{if(e.target===els.dialog)els.dialog.close()});
  els.form.addEventListener("submit",e=>{e.preventDefault();const title=els.title.value.trim();if(!title){els.title.focus();return}tasks.unshift({id:crypto.randomUUID?.()||`${Date.now()}-${Math.random()}`,title,subject:els.subject.value,due:els.date.value,priority:els.priority.value,done:false,created:Date.now()});save();els.search.value="";els.filter.value="all";els.dialog.close();render()});
  els.search.addEventListener("input",render);els.filter.addEventListener("change",render);
  $("#language-button").addEventListener("click",()=>{prefs.language=lang()==="en"?"ar":"en";persistPrefs();applyLanguage()});
  $("#theme-button").addEventListener("click",()=>{prefs.dark=!prefs.dark;document.body.classList.toggle("dark",prefs.dark);persistPrefs()});
  function drawTimer(){const m=Math.floor(seconds/60),s=seconds%60;$("#timer-display").textContent=`${String(m).padStart(2,"0")}:${String(s).padStart(2,"0")}`;$("#timer-ring").style.strokeDashoffset=String(326.73*(1-seconds/(25*60)))}
  $("#timer-start").addEventListener("click",()=>{if(timer){clearInterval(timer);timer=null;$("#timer-start").textContent=t("Resume focus","استأنف التركيز");return}$("#timer-start").textContent=t("Pause focus","أوقف مؤقتاً");timer=setInterval(()=>{seconds--;drawTimer();if(seconds<=0){clearInterval(timer);timer=null;seconds=0;$("#timer-start").textContent=t("Focus complete","انتهى التركيز");if("Notification" in window&&Notification.permission==="granted")new Notification(t("Focus session complete","انتهت جلسة التركيز"),{body:t("Take a short break. You earned it.","خذ استراحة قصيرة، لقد استحققتها.")})}},1000)});
  $("#timer-reset").addEventListener("click",()=>{clearInterval(timer);timer=null;seconds=25*60;$("#timer-start").textContent=t("Start focus","ابدأ التركيز");drawTimer()});
  $("#export-button").addEventListener("click",()=>{const blob=new Blob([JSON.stringify({version:1,tasks},null,2)],{type:"application/json"});const url=URL.createObjectURL(blob);const a=document.createElement("a");a.href=url;a.download=`studydeck-backup-${todayKey()}.json`;a.click();URL.revokeObjectURL(url)});
  $("#import-file").addEventListener("change",async e=>{const file=e.target.files?.[0];if(!file)return;try{const data=JSON.parse(await file.text());if(!Array.isArray(data.tasks))throw new Error("Invalid backup");const incoming=data.tasks.filter(x=>x&&typeof x.title==="string").map(x=>({id:typeof x.id==="string"?x.id:`${Date.now()}-${Math.random()}`,title:x.title.slice(0,90),subject:translations.subject[x.subject]?x.subject:"Other",due:typeof x.due==="string"?x.due:"",priority:["low","normal","high"].includes(x.priority)?x.priority:"normal",done:Boolean(x.done),created:Number(x.created)||Date.now()}));if(confirm(t(`Import ${incoming.length} tasks? This replaces the current list.`,`استيراد ${incoming.length} مهمة؟ سيحل هذا محل القائمة الحالية.`))){tasks=incoming;save();render()}}catch{alert(t("That backup file could not be read.","تعذر قراءة ملف النسخة الاحتياطية."))}finally{e.target.value=""}});
  document.body.classList.toggle("dark",Boolean(prefs.dark));applyLanguage();drawTimer();
})();
