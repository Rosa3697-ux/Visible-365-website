// Uses the portal's existing verified session. No new browser credential store.
async function deskLoad(root, user_id) {
 const {rows,next,revision}=await api('desk',{user_id});
 const last=rows[0];
 const guidance={
 scope:'Validate services, area, permissions and exclusions',
 baseline:'Record dated source and snapshot reference',
 audit:'Document issues, affected pages and evidence',
 strategy:'Prioritize by impact, effort and scope',
 content_design:'Reference approved copy, layout and rights',
 work:'List completed work and acceptance checks',
 preview:'Submit signed engine QA for this private preview',
 qa:'Reference browser, accessibility, content and PQI evidence',
 approval:'Reference dated client decision for the displayed hash',
 release_review:'Authorize one private sandbox copy. No publishing.',
 authorized:'Run the release command on the sandbox engine.',
 running:'Verification in progress. Refresh the account to check.',
 care:'Submit the signed monthly care receipt.',
 monthly_report:'Review the report above before sharing a summary.',
 restart:'Restart the review before continuing.'
 };
 root.innerHTML='<p>Engine revision '+revision+'</p><h2>'+esc(next.replaceAll('_',' '))+'</h2><p>'+esc(guidance[next])+'</p>'+
 (last?'<p><strong>'+esc(last.due<new Date().toISOString().slice(0,10)?'Overdue':'Due')+' '+esc(last.due)+'</strong> · '+esc(last.task)+'</p>':'')+
 '<label>Decision<select id="decision"><option>'+esc(next)+'</option><option>blocked</option><option>restart</option></select></label>'+
 '<label>Evidence reference or blocker<textarea id="note" maxlength="1500"></textarea></label>'+
 '<label>Next task and owner<input id="task"></label><label>Due<input type="date" id="due"></label>'+
 (next==='preview'||last?.digest?'<label>Artifact SHA-256<input id="digest" value="'+esc(last?.digest||'')+'"></label>':'')+
 (next==='qa'?'<label>Measured PQI<input id="pqi" type="number"></label>':'')+
 ('<div id="sharing" hidden><label>Approved client summary (optional, visible to client)<textarea id="summary"></textarea></label><label><input type="checkbox" id="confirm"> I verified approval for this artifact or report and the shared summary</label></div>')+
 '<button id="save-record">Record decision</button><p role="status"></p>'+
 rows.map(r=>'<article><h3>'+esc(r.stage)+' · '+esc(r.created_at.slice(0,10))+'</h3><p>'+esc(r.note)+'</p><small>'+esc(r.digest||'')+(r.pqi?' · PQI '+esc(String(r.pqi)):'')+'</small></article>').join('');
 const get=id=>root.querySelector('#'+id);
 if(['preview','authorized','care','running'].includes(next))get('decision').options[0].disabled=true;
 if(next==='running')get('save-record').disabled=true;
 if(last?.digest)get('digest').readOnly=true;
 get('decision').onchange=()=>{get('sharing').hidden=!['approval','monthly_report','release_review'].includes(get('decision').value);get("summary").parentElement.hidden=get("decision").value==="release_review";get('confirm').checked=false};
 get('decision').onchange();
 get('save-record').onclick=async e=>{
  const button=e.currentTarget;
  button.disabled=true;
  try{
   await api('record',{user_id,revision,stage:get('decision').value,note:get('note').value,
    task:get('task').value,due:get('due').value,digest:get('digest')?.value,
    pqi:Number(get('pqi')?.value),summary:get('summary')?.value,confirm:get('confirm')?.checked});
   await deskLoad(root,user_id);
  }catch(error){root.querySelector('[role=status]').textContent=error.message;button.disabled=false}
 };
}
async function openDesk(root){
 try{
  const {accounts}=await api('admin_list');
  root.innerHTML='<label>Client<select id="client"><option value="">Choose account</option>'+
   accounts.map(a=>'<option value="'+esc(a.user_id)+'">'+esc(a.business_name)+'</option>').join('')+'</select></label><div></div>';
  root.querySelector('select').onchange=async e=>{
   const panel=document.createElement('div');
   root.lastElementChild.replaceWith(panel);
   if(e.target.value)try{await deskLoad(panel,e.target.value)}catch{panel.textContent='Unable to load evidence. Reopen account.'}
  };
 }catch{root.textContent='Staff access unavailable'}
}
async function stepUp(root){
 const current=token;
 async function auth(path,data){
  const res=await fetch(SB+'/auth/v1/'+path,{method:data?'POST':'GET',headers:{apikey:PUB,authorization:'Bearer '+current,'content-type':'application/json'},body:JSON.stringify(data),cache:'no-store'});
  if(!res.ok||token!==current)throw Error();
  return res.json();
 }
 try{
  const user=await auth('user');
  const factor=user.factors?.find(f=>f.status==='verified'&&f.factor_type==='totp');
  if(!factor)throw Error();
  const path='factors/'+encodeURIComponent(factor.id);
  const challenge=await auth(path+'/challenge',{});
  const session=await auth(path+'/verify',{challenge_id:challenge.id,code:root.querySelector('input').value});
  if(token!==current||!session.access_token)throw Error();
  setSession(session.access_token,session.refresh_token);
  await load();
 }catch{root.querySelector('p').textContent='Staff verification failed. Check enrollment or sign in again.'}
}

