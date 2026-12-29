/* Entre deux entrées · poste de régie local */
(() => {
  "use strict";
  const P=Plateau, C=Conduite, {two,clock}=P;
  const $=id=>document.getElementById(id);
  const all=(root,selector)=>Array.from(root.querySelectorAll(selector));
  const node=(tag,cls="",text="")=>{
    const el=document.createElement(tag);
    if(cls) el.className=cls;
    if(text!=="") el.textContent=text;
    return el;
  };
  const put=(id,value)=>{$(id).textContent=value;};
  const listen=(id,fn)=>$(id).addEventListener("click",fn);
  const title=(el,t)=>{el.title=t;el.setAttribute("aria-label",t);};
  function button(txt,cls,fn) {
    const b=node("button",cls,txt);
    b.type="button";
    b.addEventListener("click",fn);
    return b;
  }
  function icon(id) {
    const ns="http://www.w3.org/2000/svg";
    const s=document.createElementNS(ns,"svg"), u=document.createElementNS(ns,"use");
    s.setAttribute("class","icon"); s.setAttribute("aria-hidden","true");
    u.setAttribute("href","#i-"+id);
    s.append(u);
    return s;
  }
  const translations=all(document,"[data-en]").map(e=>[e,e.textContent]);
  let lang=location.hash==="#en"?"en":"fr";
  let w=C.words(lang);
  const t=(f,e)=>w.tr(f,e);
  let state={doc:C.example("case",lang), index:0, sample:"case"};
  let plan, baseline=P.encode(state.doc), reportOn=false, draftCheck=null, loading=false;
  const past=[], future=[];
  const dirty=()=>P.encode(state.doc)!==baseline;
  const sampleKeys=["case","lights","scarf"];
  const sampleNames=k=>t("Exemple ","Example ")+(sampleKeys.indexOf(k)+1);
  const active=()=>plan.rows.find(r=>r.index===state.index);
  const summary=()=>w.count(plan.copies)+" · "+w.moves(plan.crosses)+
    (plan.margin===null?"":" · "+w.slack(plan.margin));
  const announce=s=>{put("live",s);};
  const notice=s=>{put("notice",s);$("notice").hidden=!s;};
  function reveal(el,scroll=true) {
    if(!el || !el.isConnected || el.closest("[hidden]")) return;
    el.focus({preventScroll:true});
    if(scroll) el.scrollIntoView({block:"nearest",inline:"nearest"});
  }
  function accessible() {
    w=C.words(lang);
    document.documentElement.lang=lang;
    document.title=t("Entre deux entrées","Between entrances")+" · PliQuartz";
    for(const [el,fr] of translations) el.textContent=w.en?el.dataset.en:fr;
    const names={
      help:t("Mode d’emploi","How to use"), undo:t("Annuler","Undo"), redo:t("Rétablir","Redo"),
      prev:t("Entrée précédente","Previous cue"), next:t("Entrée suivante","Next cue"),
      close:t("Fermer","Close"), examples:t("Charger un exemple","Load an example"),
      save:t("Enregistrer une copie JSON","Save a JSON copy"),open:t("Ouvrir une copie JSON","Open a JSON copy")
    };
    for(const [key,val] of Object.entries(names)) title($(key),val);
    $("language").lang=w.en?"fr":"en";
    put("language",w.en?"FR":"EN");
    title($("language"),t("English","Français"));
  }
  // Les exports sont des demandes de téléchargement. Ils ne prouvent
  // pas qu'un fichier a été conservé par le navigateur.
  const guard=e=>{
    if(dirty() || draftCheck?.()) {e.preventDefault();e.returnValue="";}
  };
  function protect() {
    window.removeEventListener("beforeunload",guard);
    if(dirty() || draftCheck?.()) window.addEventListener("beforeunload",guard);
  }
  function activate(next) {
    P.validate(next.doc);
    if(P.encode(next.doc)===P.encode(state.doc)) return false;
    past.push(state);
    if(past.length>60) past.shift();
    future.length=0;
    state=next;
    render();
    return true;
  }
  function historyStep(source,dest,msg) {
    if(!source.length) return;
    dest.push(state);
    state=source.pop();
    render();
    announce(msg+" · "+summary());
  }
  function install(doc,sample=null) {
    P.validate(doc);
    const index=P.solve(doc).rows[0]?.index??0;
    baseline=P.encode(doc);
    past.length=future.length=0;
    state={doc,index,sample};
    render();
    reveal(doc.cues.length?$("settings"):$("add"));
    announce(doc.name+" · "+summary());
  }
  function commit(doc,index,message) {
    const changed=activate({doc,index,sample:null});
    close();
    if(changed) announce(message+" · "+summary());
    return changed;
  }

  function itemTime(seconds,wing,enter) {
    const el=node("span","cueTime");
    el.dataset.label=enter?t("Entrée","On"):t("Sortie","Off");
    el.append(node("span","digits",clock(seconds)),node("span","side",w.short(wing)));
    return el;
  }
  function drawList() {
    const list=$("list");
    list.replaceChildren();
    put("n",plan.rows.length);
    $("add").disabled=$("paste").disabled=plan.rows.length>=P.MAX;
    $("empty").hidden=!!plan.rows.length;
    put("empty",t("Ajoutez la première entrée ou collez cinq colonnes de votre conduite.",
                  "Add the first cue or paste five columns from your run sheet."));
    for(const r of plan.rows) {
      const li=node("li","cue");
      const select=button("","chooseCue",()=>choose(r.index,"list"));
      const edit=button("","edit square",()=>editCue(r.index));
      select.dataset.index=r.index;
      const tag=node("span","number",two(r.copy));
      const cueName=node("span","cueName");
      cueName.append(node("bdi","",r.name));
      const tight=r.transfer?.margin===0;
      if(tight) cueName.append(node("span","tightCue",w.slack(0)));
      select.append(tag,cueName,itemTime(r.at,r.from,true),itemTime(r.off,r.to,false));
      title(select,r.name+" · "+t("Exemplaire ","Copy ")+two(r.copy)+t(" · Entrée "," · On ")+
        clock(r.at)+" "+w.side(r.from)+t(" · Sortie "," · Off ")+clock(r.off)+" "+w.side(r.to)+(tight?" · "+w.slack(0):""));
      edit.append(icon("edit"));
      title(edit,t("Modifier ","Edit ")+r.name);
      li.append(select,edit);
      list.append(li);
    }
    const full=plan.rows.length===P.MAX?t("Limite de 60 entrées. ","60 cue limit. "):"";
    put("hint",full+t("N° = exemplaire. J = Jardin, C = Cour. Temps en min:s. Les flèches parcourent les entrées. Le repère souligné suit le même objet.",
      "No. = copy. SR = Stage right, SL = Stage left. Times in min:sec. Arrows step through cues. The underlined cue follows the same copy."));
  }

  function mark(id) {
    return all($("list"),".chooseCue").find(el=>Number(el.dataset.index)===id);
  }
  function showSelection(edit=false) {
    const b=mark(state.index);
    reveal(b?(edit?b.nextElementSibling:b):$("add"));
  }
  function choose(index,source) {
    state={...state,index};
    drawScene();
    const r=active();
    const desc=$("step").textContent+" · "+$("detail").innerText.replace(/\n+/g," ");
    if(source==="list" && matchMedia("(max-width: 920px)").matches) {
      $("focusArea").scrollIntoView({block:"nearest"});
      reveal($("step"));
    } else if(source==="list") {
      const rect=$("focusArea").getBoundingClientRect();
      if(rect.top<0 || rect.bottom>innerHeight) $("focusArea").scrollIntoView({block:"nearest"});
    }
    if(r) announce(desc);
  }
  function step(by) {
    const i=plan.rows.indexOf(active());
    if(plan.rows[i+by]) choose(plan.rows[i+by].index,"step");
  }
  function stopAt(side,time,name,kind) {
    const a=node("div","stop");
    a.append(node("span","small",kind),node("strong","",clock(time)+" · "+w.side(side)),node("bdi","",name));
    return a;
  }
  function drawScene() {
    const r=active(), n=r?plan.rows[r.next]:null, g=r?.transfer;
    for(const el of all($("list"),".chooseCue")) {
      const sel=Number(el.dataset.index)===state.index;
      el.setAttribute("aria-pressed",String(sel));
      el.parentElement.classList.toggle("selected",sel);
    }
    const first=r && plan.rows.find(c=>c.copy===r.copy);
    put("preset",first?t("Avant le lever · "+two(r.copy)+" à ","Preset "+two(r.copy)+" · ")+w.side(first.from):"");
    const scene=$("scene");
    scene.dataset.way=g?.other?(r.to==="J"?"right":"left"):"none";
    scene.classList.toggle("blocked",state.doc.closed);
    put("garden",w.side("J"));put("court",w.side("C"));
    for (const [s,id] of [["J","leftMark"],["C","rightMark"]]) {
      const el=$(id);
      el.replaceChildren();
      if(r && r.to===s) {
        el.append(node("span","token",two(r.copy)));
      } else if(g?.other && n.from===s) {
        el.append(node("span","target",two(n.copy)));
      }
    }
    put("trackLabel",!r?t("Coulisses","Wings"):g?.other?
      t("Traverser","Cross over"):n?t("Même côté","Same wing"):t("Ranger","Put away"));
    const i=plan.rows.indexOf(r);
    $("prev").setAttribute("aria-disabled",String(i<=0));
    $("next").setAttribute("aria-disabled",String(!r||i===plan.rows.length-1));
    $("step").tabIndex=-1;
    put("step",r?t("Après ","After ")+r.name+" · №\u00a0"+two(r.copy):t("Aucune entrée","No cues yet"));
    const box=$("detail");
    box.replaceChildren();
    if(!r) {
      box.append(node("p","blankNote",t("Indiquez quand et de quel côté l’objet entre et sort.",
        "Record when and where the prop comes on and off.")));
      return;
    }
    const ends=node("div","ends");
    ends.append(stopAt(r.to,r.off,r.name,t("Sortie","Off")));
    const between=node("div","direction");
    if(g) between.append(icon("clock"));
    between.setAttribute("aria-hidden","true");
    ends.append(between);
    if(n) {
      const to=stopAt(n.from,n.at,n.name,t("Entrée suivante","Next entrance"));
      const jump=button(n.name,"follow text",()=>{
        choose(n.index,"track");
        reveal($("step"));
      });
      title(jump,t("Suivre l’exemplaire ","Follow copy ")+two(n.copy)+" · "+n.name);
      to.lastChild.replaceWith(jump);
      ends.append(to);
    }
    else {
      const done=node("div","stop done");
      done.append(node("span","small",t("Fin du trajet","End of track")),
        node("strong","",t("Ranger","Put away")),node("span","",w.side(r.to)));
      ends.append(done);
    }
    box.append(ends);
    const msg=node("div","math");
    if(g) {
      const line=t("Sur ","Of ")+g.wait+t(" s disponibles"," s available");
      const sum=w.prep(state.doc.reset)+(g.other?t(" + traversée "," + crossing ")+state.doc.cross+" s":"");
      const words=node("div","timing");
      words.append(node("span","",line),node("strong","",sum));
      msg.append(words,node("span","margin"+(g.margin===0?" tight":""),w.slack(g.margin)));
    } else {
      msg.append(node("strong","",t("Aucune autre entrée avec cet exemplaire.","No more cues for this copy.")));
    }
    box.append(msg);
    const find=button(t("Retrouver le repère","Find this cue"),"find text",()=>showSelection());
    box.append(find);
  }

  function report() {
    const page=$("report");
    page.replaceChildren();
    if(!plan.rows.length) return;
    const s=C.sheet(state.doc,lang), h=s.headings;
    page.append(node("p","stamp","PliQuartz  /  "+h.title),node("h2","",s.title),
      node("p","specs",s.settings),node("p","sides",s.key),node("p","note",s.note));
    if(s.warning) page.append(node("p","parallel",s.warning));
    page.append(node("h3","",h.start));
    const items=node("table","preset");
    items.setAttribute("aria-label",h.start);
    const before=items.createTHead().insertRow(), startLabel=node("th","",h.start+" · "+s.title);
    before.className="paperTitle";
    startLabel.colSpan=4;
    before.append(startLabel);
    const stands=items.createTBody();
    for(const a of s.preset) {
      const row=stands.insertRow();
      const no=row.insertCell();
      no.append(node("span","number",a.copy));
      row.append(node("td","",a.side),node("td","digits",a.time),node("td","",a.name));
    }
    page.append(items,node("h3","",h.running));
    const table=node("table","running"), labels=table.createTHead(), repeat=labels.insertRow();
    repeat.className="paperTitle";
    const identity=node("th","",h.running+" · "+s.title+" · "+w.prep(state.doc.reset)+" · "+w.route(state.doc));
    identity.colSpan=4;
    repeat.append(identity);
    const head=labels.insertRow(), body=table.createTBody();
    for(const cap of [h.time,h.item,h.wing,h.action]) {
      const c=node("th","",cap);
      c.scope="col";
      head.append(c);
    }
    for(const a of s.events) {
      const row=body.insertRow();
      row.className=a.take?"take":"give";
      const action=node("td");
      action.append(node("strong","",a.verb+" · "),node("bdi","",a.name));
      if(a.after) action.append(node("p",a.tight?"urgent":"",a.after));
      row.append(node("td","digits",a.time),node("td","digits","#"+a.copy),node("td","",a.side),action);
    }
    page.append(table,node("p","printHint",t("Pour partager une impression, désactivez les en-têtes et pieds de page du navigateur. Ils peuvent contenir le chemin du fichier.",
        "When sharing a printout, turn off browser headers and footers. They can include the file path.")));
  }
  function switchSheet(on) {
    if(on&&!plan.rows.length) return;
    notice("");
    reportOn=on;
    $("work").hidden=on;
    $("toolbar").hidden=$("report").hidden=!on;
    document.body.classList.toggle("sheetMode",on);
    $("report").hidden=!on;
    $("new").hidden=$("open").hidden=on;
    document.querySelector(".skip").href=on?"#report":"#entries";
    window.scrollTo(0,0);
    reveal(on?$("back"):$("sheet"));
  }
  function render() {
    notice("");
    const d=state.doc;
    plan=P.solve(d);
    put("name",d.name);
    title($("settings"),d.name+" · "+t("Modifier l’accessoire et les temps","Edit prop and timings"));
    put("exampleName",state.sample?sampleNames(state.sample):t("Exemples","Examples"));
    $("undo").setAttribute("aria-disabled",String(!past.length));
    $("redo").setAttribute("aria-disabled",String(!future.length));
    $("sheet").disabled=$("why").disabled=!d.cues.length;
    const copy=plan.copies===1 || (lang==="fr" && !plan.copies);
    put("total",plan.copies);
    if(plan.copies) put("why",t("Pourquoi "+plan.copies+" ?","Why "+plan.copies+"?"));
    else put("why",t("Pourquoi ?","Why?"));
    $("minimum").replaceChildren(node("span","sr",plan.copies+" "),
      node("span","",copy?t("exemplaire à préparer","copy to preset"):t("exemplaires à préparer","copies to preset")));
    const tight=plan.rows.filter(r=>r.transfer?.margin===0).length;
    put("numbers",w.moves(plan.crosses)+(plan.margin===null?"":" · "+
      (plan.margin===0?t(tight+" relais sans marge",tight+(tight===1?" tight handoff":" tight handoffs")):
        t("marge mini. ","min. spare time ")+plan.margin+" s")));
    $("rates").replaceChildren(node("span","",w.prep(d.reset)),
      node("span",d.closed?"muted":"",t("Traversée ","Crossing ")+d.cross+" s"));
    title($("delays"),t("Modifier les temps","Edit timings")+" · "+$("rates").innerText.replaceAll("\n"," "));
    $("pass").setAttribute("aria-checked",String(!d.closed));
    put("passLabel",d.closed?t("Passage fermé","Crossover closed"):t("Passage ouvert","Crossover open"));
    title($("pass"),$("passLabel").textContent+" · "+t("Autoriser la traversée","Allow backstage crossings"));
    const other=P.solve({...d,closed:!d.closed});
    put("mini",w.count(plan.copies));
    $("busy").hidden=!plan.peak;
    put("busy",w.busy(plan.peak));
    put("alt",(d.closed?t("Si ouvert","If open"):t("Si fermé","If closed"))+" · "+w.count(other.copies));
    drawList(); drawScene(); report(); protect();
  }

  function fault(err) {
    const messages={
      json:t("Choisissez un fichier JSON complet en UTF-8.","Choose a complete UTF-8 JSON file."),
      large:t("Ce fichier ou ce texte dépasse 64 Kio.","File or text exceeds 64 KiB."),
      shape:t("Le fichier ne correspond pas à cette conduite. Utilisez une copie JSON enregistrée ici.",
        "Unexpected file structure. Use a JSON copy saved here."),
      format:t("Version de conduite inconnue.","Unknown plan version."),
      duration:t("Saisissez de 0 à 3 600 secondes entières.","Enter 0 to 3,600 whole seconds."),
      time:t("Temps attendu en min:s, par exemple 02:09, ou en secondes entières. Maximum 599:59.",
        "Use min:sec, for example 02:09, or whole seconds. Maximum 599:59."),
      order:t("La sortie doit suivre l’entrée. Comptez depuis le même zéro.",
        "The exit must follow the entrance. Count from the same zero."),
      label:t("Inscrivez un nom visible de 1 à 40 caractères sur une ligne.",
        "Use a visible name of 1 to 40 characters on one line."),
      repeat:t("Ce repère existe déjà. Ajoutez un numéro ou un détail.",
        "This cue name is already in use. Add a number or a detail."),
      wing:t("Indiquez le côté, Jardin (J) ou Cour (C).","Select Stage right (SR) or Stage left (SL)."),
      many:t("Limite de 60 entrées par accessoire.","Limit of 60 cues per prop."),
      columns:t("Cinq colonnes séparées par des tabulations, sans guillemets d’encadrement ni ligne vide.",
        "Use five tab-separated columns without wrapping quotes or empty lines."),
      duplicate:t("Le fichier contient deux fois la même clé. Il est ambigu.","A key occurs twice. The file is ambiguous."),
      integer:t("Les durées et temps du fichier doivent être des entiers en secondes.",
        "Durations and times must be written as whole seconds."),
      file:t("Lecture du fichier impossible.","Could not read the file.")
    };
    return (err.row>=0?t("Ligne ","Row ")+(err.row+1)+" · ":"")+
      (messages[err.code]||t("Opération interrompue.","Operation interrupted."));
  }
  function showError(err,control) {
    const id=control||$("v-"+err.key);
    put("error",fault(err));
    $("error").hidden=false;
    if(id) {
      id.setAttribute("aria-invalid","true");
      id.setAttribute("aria-describedby","error");
      reveal(id);
    }
    $("error").scrollIntoView({block:"nearest"});
  }
  let focusBack=null;
  function close() {
    draftCheck=null;
    $("modal").close();
    $("form").onsubmit=null;
    $("body").replaceChildren();
    $("actions").replaceChildren();
    protect();
    if(focusBack?.isConnected && document.activeElement===document.body) reveal(focusBack,false);
    focusBack=null;
  }
  function openBox(head) {
    if(!$("modal").open) focusBack=document.activeElement;
    notice("");
    draftCheck=null;
    $("form").onsubmit=e=>e.preventDefault();
    $("body").replaceChildren();
    $("actions").replaceChildren();
    $("error").hidden=true;
    put("boxTitle",head);
    put("error","");
    $("modal").className="";
  }
  const note=(s,cls="")=>$("body").append(node("p",cls,s));
  const action=(b)=>$("actions").append(b);
  const cancel=()=>button(t("Annuler","Cancel"),"btn quiet",close);
  function opened(target=$("boxTitle")) {
    if(!$("modal").open) $("modal").showModal();
    $("modal").scrollTop=0;
    reveal(target,false);
    protect();
  }
  function formDraft() {
    const snap=()=>JSON.stringify(Array.from(new FormData($("form"))));
    const before=snap();
    draftCheck=()=>before!==snap();
  }
  function submit(txt,fn,cls="red",special) {
    const go=node("button","btn "+cls,txt);
    go.type="submit";
    action(go);
    $("form").onsubmit=e=>{
      e.preventDefault();
      $("error").hidden=true;
      for(const f of all($("form"),"[aria-invalid]")) {
        f.removeAttribute("aria-invalid");
        f.removeAttribute("aria-describedby");
      }
      try {fn(e.submitter);} catch (err) {
        if(!(err instanceof P.Fault)) throw err;
        showError(err,special);
      }
    };
  }
  function field(root,key,caption,value,kind="text",ph="") {
    const label=node("label","field");
    const input=node("input");
    input.id="v-"+key;input.name=key;input.value=value;
    if(kind==="seconds") input.inputMode="numeric";
    input.autocomplete="off";
    input.placeholder=ph;
    label.append(node("span","",caption),input);
    root.append(label);
    return input;
  }
  const val=key=>$("v-"+key).value.trim();
  function sideField(root,key,caption,initial) {
    const group=node("fieldset","wingChoice");
    group.append(node("legend","sr",caption));
    for(const s of ["J","C"]) {
      const l=node("label"),radio=node("input");
      radio.type="radio";radio.name=key;radio.value=s;
      radio.checked=initial===s;
      radio.id="v-"+(s==="J"?key:key+"-C");
      l.append(radio,node("span","",w.side(s)));
      group.append(l);
    }
    root.append(group);
  }
  function sideValue(key) {
    const r=$("form").querySelector("input[name="+key+"]:checked");
    if(!r) throw new P.Fault("wing",key);
    return r.value;
  }
  function settings(fresh=false,timings=false) {
    openBox(fresh?t("Nouvel accessoire","New prop"):t("Accessoire et temps","Prop and timings"));
    const d=fresh?C.example("blank",lang):state.doc;
    const prop=field($("body"),"name",t("Nom de l’objet","Prop name"),d.name,"text",t("Ex. Chapeau gris","E.g. Grey hat"));
    note(t("Mesurez les deux durées séparément. Ajoutez vous-même une marge si nécessaire.",
      "Measure these times separately. Include any buffer you need."),"sub");
    const pair=node("div","pair");
    $("body").append(pair);
    field(pair,"reset",t("Remise en état (s)","Reset (s)"),d.reset,"seconds");
    field(pair,"cross",t("Traversée seule (s)","Crossing only (s)"),d.cross,"seconds");
    note(t("Chaque réemploi prend le temps de remise en état. Pour changer de côté en coulisses, la traversée s’ajoute ensuite.",
      "Every reuse takes the reset time. To change wings backstage, add the crossing after the reset."));
    const l=node("label","check"), closed=node("input");
    closed.type="checkbox"; closed.name="closed"; closed.checked=d.closed;
    l.append(closed,node("span","",t("Passage en coulisse fermé","Backstage crossover closed")));
    $("body").append(l);
    if(fresh) note(t("Les délais proposés sont fictifs. Remplacez-les par les vôtres.",
      "The suggested times are fictional. Replace them with yours."),"sub");
    if(fresh && dirty()) note(t("Créer remplace le plan affiché. Pour garder vos modifications, enregistrez d’abord le plan actuel.",
      "Create replaces the current plan. To keep your changes, save the current plan first."),"warn");
    action(cancel());
    submit(fresh?t("Créer","Create"):t("Appliquer","Apply"),()=>{
      const next=P.validate({...d,name:val("name"),reset:P.duration(val("reset"),"reset"),
        cross:P.duration(val("cross"),"cross"),closed:closed.checked});
      if(fresh) {
        close();
        activate({doc:next,index:0,sample:null});
        reveal($("add"));
        announce(t("Nouvel accessoire créé.","New prop created."));
      } else commit(next,state.index,t("Temps mis à jour","Timings updated"));
    });
    formDraft();
    opened(timings?$("v-reset"):prop);
  }

  function editCue(index=-1) {
    const adding=index<0, d=state.doc, current=d.cues[index];
    openBox(adding?t("Ajouter une entrée","Add a cue"):t("Modifier l’entrée","Edit cue"));
    const name=field($("body"),"name",t("Repère unique","Unique cue name"),current?.name||"","text",
      t("Ex. Acte 1, la porte","E.g. Act 1, the door"));
    note(t("Depuis 00:00, tapez 01:05 ou 65 pour une minute et cinq secondes.",
      "Count from 00:00. Enter 01:05 or 65 for one minute and five seconds."),"sub");
    for(const [key,side,cap,hint] of [
      ["at","from",t("Entrée","On"),"00:12"],["off","to",t("Sortie","Off"),"00:42"]
    ]) {
      const line=node("div","moment");
      $("body").append(line);
      field(line,key,cap,current?clock(current[key]):"","text",t("Ex. ","E.g. ")+hint);
      sideField(line,side,cap,current?.[side]);
    }
    note(w.key+".","sub");
    if(!adding) {
      action(button(t("Retirer","Remove"),"remove text",()=>{
        const cues=d.cues.filter((_,i)=>i!==index);
        const order=plan.rows.indexOf(plan.rows.find(r=>r.index===index));
        const doc={...d,cues};
        const next=P.solve(doc).rows[Math.min(order,cues.length-1)]?.index??0;
        commit(doc,next,t("Entrée retirée. Annuler pour la rétablir.","Cue removed. Undo to restore."));
        showSelection();
      }));
    }
    action(cancel());
    submit(adding?t("Ajouter","Add cue"):t("Appliquer","Apply"),()=>{
      const c={name:val("name"),at:P.time(val("at"),"at"),from:sideValue("from"),
        off:P.time(val("off"),"off"),to:sideValue("to")};
      const cues=d.cues.slice(), k=adding?cues.length:index;
      cues[k]=c;
      const doc={...d,cues};
      try {P.validate(doc);} catch(err) {if(err instanceof P.Fault)err.row=-1;throw err;}
      commit(doc,k,t("Entrée prise en compte","Cue recorded"));
      showSelection();
    });
    formDraft();
    opened(name);
  }

  function paste() {
    openBox(t("Coller des entrées","Paste cues"));
    note(t("Copiez cinq colonnes sans en-tête. Une ligne par entrée, avec des tabulations. Saisissez les temps en min:s ou en secondes.",
      "Copy five columns without a header. One tab-separated row per cue. Use min:sec or whole seconds."));
    const sample=t("Le quai\t00:20\tJ\t00:46\tC\nLa rue\t01:12\tC\t01:33\tC",
      "Station\t00:20\tSR\t00:46\tSL\nStreet\t01:12\tSL\t01:33\tSL");
    const l=node("label","field");
    l.append(node("span","",t("Repère · entrée · côté · sortie · côté","Cue · on · wing · off · wing")));
    const ta=node("textarea");
    ta.name="table";ta.rows=5;ta.placeholder=sample;ta.spellcheck=false;
    l.append(ta);$("body").append(l);
    note(t("J = Jardin, C = Cour. Les lignes seront ajoutées ensemble. Pour partir de zéro, utilisez d’abord Nouveau.",
      "SR = Stage right, SL = Stage left. Rows are added together. To start from scratch, choose New first."),"sub");
    const feedback=node("p","feedback");
    $("body").append(feedback);
    function preview() {
      try {
        const result=P.append(state.doc,ta.value);
        feedback.textContent="+"+(result.cues.length-state.doc.cues.length)+" · "+w.count(P.solve(result).copies);
      } catch { feedback.textContent=""; }
    }
    ta.addEventListener("input",preview);
    action(cancel());
    submit(t("Ajouter les lignes","Add rows"),()=>{
      const d=P.append(state.doc,ta.value);
      commit(d,state.doc.cues.length,t("Entrées ajoutées","Cues added"));
      showSelection();
    },"red",ta);
    formDraft();
    opened(ta);
  }

  function proof() {
    const {rows,proof:{ins,outs},copies}=plan, d=state.doc;
    openBox(t("Pourquoi ","Why ")+w.count(copies)+t(" ?","?"));
    note(t("Un exemplaire peut resservir à sa sortie uniquement s’il reste le temps de le préparer et, au besoin, de changer de côté.",
      "A copy can be reused after its exit only if there is time for the reset and, if needed, a crossing."));
    const counts=node("div","counts");
    for(const [n,label] of [[ins.length,t("Entrées à servir","Entrances")],
      [outs.length,t("Sorties utilisables","Eligible exits")],[copies,t("Minimum","Minimum")]]) {
      const unit=node("div");
      unit.append(node("strong","",n),node("span","",label));counts.append(unit);
    }
    $("body").append(counts);
    note(t("Regardez ce groupe d’entrées. Une sortie ne peut alimenter directement qu’une seule entrée du groupe. La différence doit donc être prête avant le lever.",
      "Look at this group of entrances. One exit can directly supply only one of them. The difference must be preset before the show."));
    const dl=node("dl","evidence");
    for(const j of ins) {
      const b=rows[j];
      dl.append(node("dt","",clock(b.at)+" · "+b.name+" · "+w.side(b.from)));
      const prev=outs.filter(i=>P.passage(d,rows[i],b).ok);
      const why=node("dd");
      if(prev.length) {
        why.textContent=t("Sorties possibles · ","Possible exits · ")+prev.map(i=>rows[i].name+" ("+clock(rows[i].off)+")").join(", ");
      } else {
        why.textContent=t("Aucune sortie possible.","No eligible exit.");
        const latest=rows.filter(a=>a.off<=b.at).sort((a,z)=>z.off-a.off)[0];
        if(latest) {
          const g=P.passage(d,latest,b);
          why.textContent+=" "+latest.name+" · "+(g.blocked?t("passage fermé.","crossover closed."):
            g.wait+t(" s disponibles pour "," s available, ")+g.need+t(" s nécessaires."," s required."));
        }
      }
      dl.append(why);
    }
    $("body").append(dl);
    note(t("La feuille utilise exactement ce minimum. À quantité égale, le calcul minimise les traversées, puis augmente autant que possible la plus petite marge.",
      "The sheet uses exactly this minimum. At that count, the plan minimizes crossings, then makes the tightest handoff as comfortable as possible."));
    action(button(t("Voir la feuille","View run sheet"),"btn ink",()=>{close();switchSheet(true);}));
    opened();
  }

  function help() {
    openBox(t("Une conduite par objet","One prop type per plan"));
    for (const [head,txt] of [
      [t("Première répétition","First rehearsal"),
        t("Chargez la valise dans Exemples. Elle sort à 00:42 côté Cour et rentre à 01:05 côté Jardin. Fermez le passage pour voir combien de valises préparer. Rouvrez-le ou utilisez Annuler.",
          "Load the suitcase from Examples. It exits Stage left at 00:42 and comes on Stage right at 01:05. Close the crossover to see how many suitcases to preset. Open it again or use Undo.")],
      [t("Pour votre spectacle","For your show"),t("Choisissez Nouveau, nommez un type d’objet et mesurez les deux délais. Une ligne correspond à un exemplaire sur scène. Pour deux objets en même temps, créez deux repères distincts. Utilisez toujours le même zéro.", 
        "Choose New, name one type of prop and measure both times. One cue means one copy on stage. For two at once, add two different cues. Use the same time origin throughout.")],
      [t("De quel côté ?","Which wing?"),w.key+t(". Le dessin suit un exemplaire après sa sortie. Son numéro plein indique le départ, son contour pointillé l’arrivée. La flèche va dans le sens du trajet.",
        ". The diagram follows a copy after its exit. A solid number shows where it starts and a dashed one where it ends. The arrow shows the direction.")],
      [t("Reprendre et préparer","Collect and reset"),t("La remise en état est toujours comptée avant la prochaine entrée de l’objet, même du même côté. La traversée vient en plus. Sans marge, la moindre seconde perdue change la donne. Les numéros peuvent changer après une modification.",
        "Every reuse needs a reset, even on the same side. A crossing adds time. With no spare time, one lost second matters. Copy numbers can change after an edit.")],
      [t("Limites du plan","Limits"),t("60 entrées, de 00:00 à 599:59. Exemplaires interchangeables, mêmes délais dans les deux sens et autant de personnes que nécessaire. Le passage fermé interdit les traversées en coulisses uniquement. Vérifiez les trajets simultanés en répétition.",
        "60 cues from 00:00 to 599:59. Interchangeable props, equal times both ways and as many people as needed. Closing the crossover only blocks backstage moves. Check simultaneous tasks in rehearsal.")],
      [t("Garder la conduite","Keep your plan"),t("Enregistrer propose un JSON modifiable. Vérifiez sa présence sur l’appareil. La feuille imprimable et le texte servent à la régie. Ces fichiers contiennent les repères en clair. Aucune sauvegarde automatique, aucun envoi.",
        "Save requests an editable JSON file. Check that it exists on your device. Use the printable sheet and text for the crew. Files contain plain cue names. No autosave or upload.")]
    ]) {
      $("body").append(node("h3","",head));note(txt);
    }
    action(button(t("Fermer","Close"),"btn ink",close));
    opened();
  }

  function replacement(doc,sample=null) {
    openBox(sample?t("Essayer cet exemple ?","Try this example?"):t("Ouvrir cette conduite ?","Open this plan?"));
    const p=P.solve(doc);
    $("body").append(node("h3","",doc.name));
    note(doc.cues.length+t(" entrées · "," cues · ")+w.count(p.copies));
    note(w.prep(doc.reset)+" · "+w.route(doc)+(doc.closed?" ("+doc.cross+" s)":""));
    if(p.rows.length) {
      const list=node("ol","reviewList");
      for(const r of p.rows) list.append(node("li","",r.name+" · "+clock(r.at)+" "+w.short(r.from)+" → "+clock(r.off)+" "+w.short(r.to)));
      list.tabIndex=0;
      $("body").append(list);
    }
    note(t("Ce choix remplace « ","This replaces “")+state.doc.name+
      t(" » et efface son historique d’annulation. Le fichier d’origine reste intact.",
        "” and clears its undo history. The original file is unchanged."),"warn");
    if(dirty()) note(t("Conservez vos modifications dans un JSON avant de continuer.",
      "Keep your changes in a JSON file before continuing."),"warn");
    action(cancel());
    submit(t("Remplacer","Replace"),()=>{close();install(doc,sample);});
    opened($("actions").firstElementChild);
  }
  function examples() {
    openBox(t("Exemples fictifs","Fictional examples"));
    for (const key of sampleKeys) {
      const d=C.example(key,lang);
      const b=button("","sample",()=>replacement(d,key));
      b.append(node("span","stamp",sampleNames(key)),node("strong","",d.name),
        node("span","",key==="case"?
          t("4 entrées · Refermez le passage entre les deux côtés.","4 cues · Try closing the crossover."):
          key==="lights"?t("8 entrées · Deux lanternes, une seconde de plus. Est-ce encore possible ?",
            "8 cues · Two lanterns, one extra second. Still possible?"):
          t("3 entrées · Retirez la danse. Faut-il encore un seul foulard ?",
            "3 cues · Cut the dance. Will one scarf still do?")));
      $("body").append(b);
    }
    action(cancel());opened();
  }
  async function openFile() {
    const f=$("file").files[0];$("file").value="";
    if(!f||loading) return;
    loading=true;
    openBox(t("Lecture de la copie","Reading copy"));
    note(t("Vérification du fichier…","Checking file…"));
    opened();
    const current=$("body").firstElementChild;
    try {
      if(f.size>P.BYTES) throw new P.Fault("large");
      const doc=P.decode(await f.arrayBuffer());
      if(current.isConnected) replacement(doc);
    } catch (err) {
      if(!current.isConnected) return;
      openBox(t("Conduite inchangée","Plan unchanged"));
      note(fault(err instanceof P.Fault?err:new P.Fault("file")),"warn");
      note(t("Ouvrez un JSON issu d’Enregistrer. Le TXT est réservé à la lecture.",
        "Open a JSON copy made with Save. The TXT sheet is for reading only."));
      action(button(t("Fermer","Close"),"btn ink",close));
      opened();
    } finally { loading=false; }
  }
  function download(json) {
    const output=json?P.encode(state.doc):C.text(state.doc,lang);
    const blob=new Blob([output],{type:(json?"application/json":"text/plain")+";charset=utf-8"});
    const url=URL.createObjectURL(blob);
    const stamp=new Date().toISOString().replace(/[-:.]/g,"");
    const filename="entre-deux-entrees-"+stamp+(json?".json":".txt");
    const a=node("a"); a.download=filename; a.href=url;
    document.body.append(a);
    try {
      a.click();
      notice(t("Téléchargement demandé. Vérifiez le fichier ","Download requested. Check the file ")+filename+
        (json?t(" avant de fermer. L’avertissement de départ peut rester actif.",
                 " before closing. The leave warning may stay active."):""));
      $("notice").scrollIntoView({block:"nearest"});
    } catch {
      notice(t("Téléchargement indisponible. Gardez la page ouverte.","Cannot request download. Keep the page open."));
    } finally {
      a.remove();setTimeout(()=>URL.revokeObjectURL(url),30000);
    }
  }
  function changeLanguage() {
    lang=w.en?"fr":"en";
    try {history.replaceState(null,"",lang==="en"?"#en":location.pathname+location.search);}
    catch { /* Le changement reste possible depuis un fichier local. */ }
    accessible();render();
    announce(summary());
  }
  $("form").addEventListener("input",protect);
  $("modal").addEventListener("cancel",e=>{e.preventDefault();close();});
  listen("close",close);
  listen("new",()=>settings(true));
  listen("examples",examples);
  listen("settings",()=>settings());
  listen("delays",()=>settings(false,true));
  listen("pass",()=>{
    activate({doc:{...state.doc,closed:!state.doc.closed},index:state.index,sample:null});
    announce($("passLabel").textContent+" · "+summary());
  });
  listen("undo",()=>historyStep(past,future,t("Annulé","Undone")));
  listen("redo",()=>historyStep(future,past,t("Rétabli","Redone")));
  listen("why",proof);
  listen("add",()=>editCue());
  listen("paste",paste);
  listen("prev",()=>step(-1));
  listen("next",()=>step(1));
  listen("sheet",()=>switchSheet(true));
  listen("back",()=>switchSheet(false));
  listen("print",()=>window.print());
  listen("txt",()=>download(false));
  listen("save",()=>download(true));
  listen("open",()=>$("file").click());
  $("file").addEventListener("change",openFile);
  listen("language",changeLanguage);
  listen("help",help);
  accessible();render();
})();
