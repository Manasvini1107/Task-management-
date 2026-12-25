const $ = (id) => document.getElementById(id);
const authScreen = $('authScreen'), app = $('app'), dialog = $('taskDialog');
let tasks = JSON.parse(localStorage.getItem('taskflow_tasks') || '[]');
let user = JSON.parse(localStorage.getItem('taskflow_user') || 'null');
let currentFilter = 'all', editingId = null;

function save(){ localStorage.setItem('taskflow_tasks', JSON.stringify(tasks)); render(); }
function today(){ const d=new Date(); return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`; }
function showApp(){
  if(!user){authScreen.classList.remove('hidden');app.classList.add('hidden');return;}
  authScreen.classList.add('hidden');app.classList.remove('hidden');
  $('sideName').textContent=user.name; $('avatar').textContent=user.name.charAt(0).toUpperCase();
  $('greeting').textContent=`Hello, ${user.name.split(' ')[0]}!`;
  $('dateLabel').textContent=new Date().toLocaleDateString(undefined,{weekday:'long',month:'long',day:'numeric'}).toUpperCase();
  render();
}
$('authForm').addEventListener('submit',e=>{e.preventDefault();user={name:$('userName').value.trim(),email:$('userEmail').value.trim()};localStorage.setItem('taskflow_user',JSON.stringify(user));showApp();});
$('logoutBtn').addEventListener('click',()=>{localStorage.removeItem('taskflow_user');user=null;showApp();});
function openDialog(task=null){
  editingId=task?task.id:null; $('dialogTitle').textContent=task?'Edit task':'Create a task';
  $('taskTitle').value=task?.title||''; $('taskDescription').value=task?.description||'';
  $('taskDue').value=task?.due||today(); $('taskPriority').value=task?.priority||'Medium'; $('taskStatus').value=task?.status||'Pending';
  dialog.showModal(); $('taskTitle').focus();
}
function closeDialog(){dialog.close();editingId=null;}
$('addTaskTop').onclick=()=>openDialog(); $('emptyAdd').onclick=()=>openDialog();
$('closeDialog').onclick=closeDialog; $('cancelDialog').onclick=closeDialog;
$('taskForm').addEventListener('submit',e=>{
  e.preventDefault();
  const item={id:editingId||Date.now().toString(),title:$('taskTitle').value.trim(),description:$('taskDescription').value.trim(),due:$('taskDue').value,priority:$('taskPriority').value,status:$('taskStatus').value,created:editingId?(tasks.find(t=>t.id===editingId)?.created||Date.now()):Date.now()};
  if(editingId) tasks=tasks.map(t=>t.id===editingId?item:t); else tasks.unshift(item);
  closeDialog();save();
});
document.querySelectorAll('.nav-item').forEach(btn=>btn.addEventListener('click',()=>{
  currentFilter=btn.dataset.filter;document.querySelectorAll('.nav-item').forEach(b=>b.classList.toggle('active',b===btn));
  $('listTitle').textContent=btn.querySelector('span').textContent;render();
}));
$('searchInput').addEventListener('input',render); $('sortSelect').addEventListener('change',render);
function render(){
  const total=tasks.length, completed=tasks.filter(t=>t.status==='Completed').length, active=tasks.filter(t=>t.status==='In Progress').length, due=tasks.filter(t=>t.due===today()&&t.status!=='Completed').length;
  $('totalCount').textContent=total;$('activeCount').textContent=active;$('completedCount').textContent=completed;$('todayCount').textContent=due;
  const pct=total?Math.round(completed/total*100):0;$('progressText').textContent=pct+'%';$('progressBar').style.width=pct+'%';$('progressSub').textContent=`${completed} of ${total} tasks completed`;
  const q=$('searchInput').value.toLowerCase();
  let shown=tasks.filter(t=>{
    const matches=(t.title+' '+t.description).toLowerCase().includes(q);
    const filter=currentFilter==='today'?t.due===today()&&t.status!=='Completed':currentFilter==='active'?t.status==='In Progress':currentFilter==='completed'?t.status==='Completed':true;
    return matches&&filter;
  });
  const sort=$('sortSelect').value;
  shown.sort((a,b)=>sort==='priority'?({High:0,Medium:1,Low:2}[a.priority]-{High:0,Medium:1,Low:2}[b.priority]):sort==='newest'?b.created-a.created:a.due.localeCompare(b.due));
  $('taskList').innerHTML=shown.map(t=>`<article class="task-card ${t.status==='Completed'?'completed-task':''}">
    <input class="task-check" type="checkbox" aria-label="Mark ${escapeHtml(t.title)} complete" ${t.status==='Completed'?'checked':''} onchange="toggleTask('${t.id}')">
    <div class="task-info"><h3>${escapeHtml(t.title)}</h3><p>${escapeHtml(t.description||'No description added.')}</p><div class="task-meta"><span class="pill">${escapeHtml(t.status)}</span><span class="pill priority-${t.priority.toLowerCase()}">${escapeHtml(t.priority)} priority</span><span class="pill">Due ${formatDate(t.due)}</span></div></div>
    <div class="task-actions"><button class="icon-btn" title="Edit task" onclick="editTask('${t.id}')">✎</button><button class="icon-btn" title="Delete task" onclick="deleteTask('${t.id}')">⌫</button></div>
  </article>`).join('');
  $('emptyState').classList.toggle('hidden',shown.length!==0);$('taskList').classList.toggle('hidden',shown.length===0);
}
function escapeHtml(s){return String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));}
function formatDate(s){if(!s)return 'Not set';return new Date(s+'T00:00:00').toLocaleDateString(undefined,{month:'short',day:'numeric'});}
window.toggleTask=id=>{tasks=tasks.map(t=>t.id===id?{...t,status:t.status==='Completed'?'Pending':'Completed'}:t);save();};
window.editTask=id=>{const t=tasks.find(x=>x.id===id);if(t)openDialog(t);};
window.deleteTask=id=>{if(confirm('Delete this task?')){tasks=tasks.filter(t=>t.id!==id);save();}};
showApp();
