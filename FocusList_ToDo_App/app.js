const STORAGE_KEY = "focuslist_tasks_v1";
let tasks = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
let currentFilter = "all";
const $ = (id) => document.getElementById(id);
const today = new Date();
const dateISO = (d) => {
  const x = new Date(d); x.setMinutes(x.getMinutes() - x.getTimezoneOffset());
  return x.toISOString().slice(0, 10);
};
const todayISO = dateISO(today);
$("dateLabel").textContent = today.toLocaleDateString("en-US", {weekday:"long", month:"long", day:"numeric"}).toUpperCase();
$("todayPill").textContent = today.toLocaleDateString("en-US", {month:"short", day:"numeric", year:"numeric"});

function save(){ localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks)); render(); }
function showToast(message){
  $("toast").textContent = message; $("toast").classList.add("show");
  clearTimeout(showToast.timer); showToast.timer = setTimeout(()=>$("toast").classList.remove("show"), 2100);
}
function counts(){
  $("allCount").textContent = tasks.filter(t=>!t.done).length;
  $("todayCount").textContent = tasks.filter(t=>!t.done && t.due===todayISO).length;
  $("upcomingCount").textContent = tasks.filter(t=>!t.done && t.due && t.due>todayISO).length;
  $("completedCount").textContent = tasks.filter(t=>t.done).length;
}
function visibleTasks(){
  const query = $("searchInput").value.trim().toLowerCase();
  let result = tasks.filter(t => {
    const matches = t.title.toLowerCase().includes(query);
    if(currentFilter==="today") return matches && !t.done && t.due===todayISO;
    if(currentFilter==="upcoming") return matches && !t.done && t.due && t.due>todayISO;
    if(currentFilter==="completed") return matches && t.done;
    return matches;
  });
  const sort = $("sortSelect").value;
  result.sort((a,b)=>{
    if(sort==="priority") return ({high:0,medium:1,low:2}[a.priority]-{high:0,medium:1,low:2}[b.priority]);
    if(sort==="newest") return b.created-a.created;
    return (a.due||"9999").localeCompare(b.due||"9999") || b.created-a.created;
  });
  return result;
}
function formatDue(value){
  if(!value) return "No due date";
  const d = new Date(value+"T00:00:00");
  if(value===todayISO) return "Due today";
  return "Due "+d.toLocaleDateString("en-US",{month:"short",day:"numeric",year:"numeric"});
}
function render(){
  counts();
  const done = tasks.filter(t=>t.done).length;
  const percent = tasks.length ? Math.round(done/tasks.length*100) : 0;
  $("progressText").textContent = percent+"%";
  $("progressBar").style.width = percent+"%";
  $("progressCaption").textContent = `${done} of ${tasks.length} tasks completed`;
  const titles = {all:"All tasks",today:"Today",upcoming:"Upcoming",completed:"Completed"};
  $("pageTitle").textContent = titles[currentFilter];
  $("listTitle").textContent = currentFilter==="all"?"Your tasks":titles[currentFilter]+" tasks";
  $("listSubtitle").textContent = currentFilter==="completed"?"Look how far you've come.":"A clear plan makes a clear mind.";
  const list = $("taskList"); list.innerHTML="";
  const result = visibleTasks();
  $("emptyState").style.display = result.length ? "none":"block";
  result.forEach(task=>{
    const item=document.createElement("article"); item.className="task-item"+(task.done?" done":"");
    const check=document.createElement("input"); check.type="checkbox"; check.className="task-check"; check.checked=task.done; check.setAttribute("aria-label","Mark task complete");
    check.addEventListener("change",()=>{task.done=check.checked;save();showToast(task.done?"Task completed":"Task reopened");});
    const info=document.createElement("div"); info.className="task-info";
    const name=document.createElement("div"); name.className="task-name"; name.textContent=task.title;
    const meta=document.createElement("div"); meta.className="task-meta";
    const priority=document.createElement("span"); priority.className="priority "+task.priority; priority.textContent=task.priority;
    const due=document.createElement("span"); due.className="due"+(!task.done&&task.due&&task.due<todayISO?" overdue":""); due.textContent=formatDue(task.due);
    meta.append(priority,due); info.append(name,meta);
    const del=document.createElement("button"); del.className="delete-btn"; del.type="button"; del.textContent="×"; del.title="Delete task"; del.setAttribute("aria-label","Delete "+task.title);
    del.addEventListener("click",()=>{tasks=tasks.filter(t=>t.id!==task.id);save();showToast("Task deleted");});
    item.append(check,info,del); list.append(item);
  });
}
$("taskForm").addEventListener("submit",e=>{
  e.preventDefault(); const title=$("taskInput").value.trim(); if(!title)return;
  tasks.unshift({id:Date.now().toString(36)+Math.random().toString(36).slice(2,7),title,due:$("dueInput").value,priority:$("priorityInput").value,done:false,created:Date.now()});
  $("taskInput").value=""; $("dueInput").value=""; $("priorityInput").value="medium";
  currentFilter="all"; document.querySelectorAll(".filter").forEach(b=>b.classList.toggle("active",b.dataset.filter==="all"));
  save(); showToast("Task added successfully");
});
document.querySelectorAll(".filter").forEach(button=>button.addEventListener("click",()=>{
  currentFilter=button.dataset.filter;
  document.querySelectorAll(".filter").forEach(b=>b.classList.toggle("active",b===button));
  render();
}));
$("searchInput").addEventListener("input",render);
$("sortSelect").addEventListener("change",render);
render();
