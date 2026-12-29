// Staff project board and delivery desk.
// Uses the portal's verified session and helpers (api, t, esc, safeurl). No separate credential store.
const STAGES = {
 scope:['Scope','Alcance','Validate services, area, permissions and exclusions','Valida servicios, zona, permisos y exclusiones'],
 baseline:['Baseline','Punto de partida','Record dated source and snapshot reference','Registra la fuente y la referencia con fecha'],
 audit:['Audit','Auditoría','Document issues, affected pages and evidence','Documenta problemas, páginas afectadas y evidencia'],
 strategy:['Strategy','Estrategia','Prioritize by impact, effort and scope','Prioriza por impacto, esfuerzo y alcance'],
 content_design:['Content and design','Contenido y diseño','Reference approved copy, layout and rights','Indica textos, diseño y derechos aprobados'],
 work:['Build','Producción','List completed work and acceptance checks','Lista el trabajo terminado y las revisiones'],
 preview:['Engine QA','Control de calidad','Submit signed engine QA for this private preview','Envía el control de calidad firmado de esta vista previa'],
 approval:['Client approval','Aprobación del cliente','Reference dated client decision for the displayed hash','Indica la decisión del cliente, con fecha, para esta versión'],
 release_review:['Release review','Revisión final','Authorize one private sandbox copy. No publishing.','Autoriza una copia privada de prueba. No publica nada.'],
 authorized:['Ready for test copy','Lista para copia de prueba','Run the release command on the sandbox engine.','Ejecuta el comando de prueba en el motor.'],
 running:['Test copy running','Copia de prueba en curso','Verification in progress. If it stops responding, you can restart after 15 minutes.','Verificación en curso. Si deja de responder, puedes reiniciar después de 15 minutos.'],
 care:['Monthly care','Mantenimiento mensual','Submit the signed monthly care receipt.','Envía el informe mensual firmado.'],
 monthly_report:['Monthly report','Informe mensual','Review the report below before sharing a summary.','Revisa el informe de abajo antes de compartir un resumen.'],
 restart:['Restart needed','Hay que reiniciar','Restart the review before continuing.','Reinicia la revisión antes de continuar.'],
 blocked:['Blocked','Detenido'], engine_qa:['Engine QA passed','Calidad aprobada'], verified:['Test copy verified','Copia verificada'],
 failed:['Test copy failed','Copia fallida'], care_evidence:['Care report received','Informe recibido']
};
const ENGINE_STEPS = ['preview','authorized','running','care'];
// Blocking at these steps keeps the place; later steps invalidate the reviewed artifact.
const HOLDS_PLACE = ['scope','baseline','audit','strategy','content_design','work','preview','care','monthly_report'];
let boardFilter = 'all', boardSearch = '';

const stageName = s => STAGES[s] ? t(STAGES[s][0], STAGES[s][1]) : String(s || '').replaceAll('_', ' ');
const today = () => new Intl.DateTimeFormat('en-CA', {timeZone:'America/Chicago', year:'numeric', month:'2-digit', day:'2-digit'}).format(new Date());
const one = v => Array.isArray(v) ? v[0] : v;
const link = (url, label) => safeurl(url) ? '<a class="desk-link" target="_blank" rel="noopener noreferrer" href="' + esc(safeurl(url)) + '">' + label + '</a>' : '';

function projectState(a) {
 const last = one(a.waas_delivery), next = last?.next_stage || 'scope';
 return {last, next, project: one(a.waas_projects) || {}, requests: (a.waas_requests || []).length,
  overdue: !!last && last.due < today(), blocked: last?.stage === 'blocked' || next === 'restart',
  engine: ENGINE_STEPS.includes(next)};
}
const FILTERS = {
 all: ['All projects','Todos', () => true],
 overdue: ['Overdue','Atrasados', s => s.overdue],
 blocked: ['Blocked','Detenidos', s => s.blocked],
 yours: ['Your move','Te toca', s => !s.engine && !s.blocked],
 requests: ['Client requests','Mensajes', s => s.requests > 0]
};

async function openDesk(root) {
 let accounts;
 root.textContent = t('Loading projects…','Cargando proyectos…');
 try { ({accounts} = await api('admin_board')); }
 catch { root.textContent = t('Projects could not be loaded. Refresh to try again.','No se pudieron cargar los proyectos. Actualiza la página.'); return; }
 const items = accounts.map(a => ({a, s: projectState(a)}));
 const rank = ({s}) => s.overdue ? 0 : s.blocked ? 1 : s.requests ? 2 : s.engine ? 4 : 3;
 items.sort((x, y) => rank(x) - rank(y) || (x.s.last?.due || '9999').localeCompare(y.s.last?.due || '9999') || x.a.business_name.localeCompare(y.a.business_name));
 root.innerHTML = '<div class="desk-filters" role="group" aria-label="' + t('Filter projects','Filtrar proyectos') + '">' +
  Object.entries(FILTERS).map(([k, f]) => '<button class="alt" data-filter="' + k + '"><strong>' + items.filter(i => f[2](i.s)).length + '</strong> ' + t(f[0], f[1]) + '</button>').join('') +
  '</div><label>' + t('Find a project','Buscar proyecto') + '<input id="board-search" type="search" value="' + esc(boardSearch) + '"></label><div id="board"></div>';
 const draw = () => {
  root.querySelectorAll('[data-filter]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.filter === boardFilter)));
  const term = boardSearch.trim().toLowerCase();
  const shown = items.filter(i => FILTERS[boardFilter][2](i.s) && (i.a.business_name + ' ' + i.a.industry).toLowerCase().includes(term));
  root.querySelector('#board').innerHTML = shown.map(({a, s}) =>
   '<article class="desk-card"><div class="desk-head"><h2>' + esc(a.business_name) + '</h2><span class="desk-tag' + (s.blocked ? ' warn' : '') + '">' + esc(s.blocked ? stageName('blocked') : stageName(s.next)) + '</span></div>' +
   '<p>' + esc(a.industry) + ' · ' + (a.intake_state === 'submitted' ? t('Intake complete','Formulario completo') : t('Intake in progress','Formulario en curso')) + '</p>' +
   (s.last ? '<p class="desk-task"><strong class="' + (s.overdue ? 'late' : '') + '">' + (s.overdue ? t('Overdue','Atrasado') : t('Due','Vence')) + ' ' + esc(s.last.due) + '</strong> · ' + esc(s.last.task) + '</p>' : '<p class="desk-task">' + t('Not started','Sin comenzar') + '</p>') +
   '<div class="row"><button data-open="' + esc(a.user_id) + '">' + t('Open project','Abrir proyecto') + '</button>' +
   link(s.project.preview_url, t('Preview','Vista previa')) + link(s.project.live_url, t('Live site','Página publicada')) +
   (s.requests ? '<span class="desk-tag">' + t('Open requests: ','Mensajes pendientes: ') + s.requests + '</span>' : '') + '</div></article>').join('') ||
   '<p>' + (items.length ? t('No projects match.','Ningún proyecto coincide.') : t('No projects yet.','Aún no hay proyectos.')) + '</p>';
  root.querySelectorAll('[data-open]').forEach(b => b.onclick = () => openProject(root, items.find(i => i.a.user_id === b.dataset.open).a));
 };
 root.querySelectorAll('[data-filter]').forEach(b => b.onclick = () => { boardFilter = b.dataset.filter; draw(); });
 root.querySelector('#board-search').oninput = e => { boardSearch = e.target.value; draw(); };
 draw();
}

// Runs one save, reports the outcome beside the button, and never leaves it stuck disabled.
async function deskSave(button, status, work) {
 button.disabled = true; status.textContent = t('Saving…','Guardando…');
 try { await work(); status.textContent = t('Saved.','Guardado.'); }
 catch (error) { status.textContent = error.message; }
 button.disabled = false;
}

async function openProject(root, account) {
 const user_id = account.user_id, p = projectState(account).project;
 root.innerHTML = '<button class="alt" id="back">← ' + t('All projects','Todos los proyectos') + '</button><h2>' + esc(account.business_name) + '</h2>' +
  '<div class="row">' + link(p.preview_url, t('Preview','Vista previa')) + link(p.live_url, t('Live site','Página publicada')) + link(account.website, t('Original site','Página original')) + '</div>' +
  '<section class="desk-section" id="delivery"></section>' +
  '<section class="desk-section" id="requests"></section>' +
  '<section class="desk-section"><h3>' + t('Post an update','Publicar novedad') + '</h3><p>' + t('The client sees this. Record verified work only.','El cliente lo verá. Registra solo trabajo verificado.') + '</p>' +
  '<label>' + t('Category','Categoría') + '<select id="act-category">' + ['setup','website','visibility','care','support'].map(k => '<option value="' + k + '">' + activityLabel(k) + '</option>').join('') + '</select></label>' +
  '<label>' + t('What was done','Qué se hizo') + '<textarea id="act-details" maxlength="1500" rows="3"></textarea></label><button id="act-save">' + t('Post update','Publicar') + '</button><p role="status" id="act-status"></p></section>' +
  '<section class="desk-section"><h3>' + t('Project links','Enlaces del proyecto') + '</h3><p>' + t('The client also sees these. Saving a link does not publish a site.','El cliente también los verá. Guardar un enlace no publica la página.') + '</p>' +
  '<label>' + t('Preview link','Enlace de vista previa') + '<input id="link-preview" type="url" placeholder="https://" value="' + esc(p.preview_url || '') + '"></label>' +
  '<label>' + t('Live site link','Enlace de la página publicada') + '<input id="link-live" type="url" placeholder="https://" value="' + esc(p.live_url || '') + '"></label>' +
  '<button id="link-save">' + t('Save links','Guardar enlaces') + '</button><p role="status" id="link-status"></p></section>';
 const get = id => root.querySelector('#' + id);
 get('back').onclick = () => openDesk(root);
 get('act-save').onclick = e => deskSave(e.currentTarget, get('act-status'), async () => {
  await api('admin_activity', {user_id, category: get('act-category').value, details: get('act-details').value});
  get('act-details').value = '';
 });
 get('link-save').onclick = e => deskSave(e.currentTarget, get('link-status'), () =>
  api('admin_links', {user_id, preview_url: get('link-preview').value, live_url: get('link-live').value}));
 const failed = el => () => { el.textContent = t('Could not load this section. Reopen the project.','No se pudo cargar esta sección. Abre el proyecto de nuevo.'); };
 await Promise.all([deskLoad(get('delivery'), user_id).catch(failed(get('delivery'))), requestsLoad(get('requests'), user_id).catch(failed(get('requests')))]);
}

async function requestsLoad(root, user_id) {
 const {requests} = await api('admin_requests', {user_id});
 const names = {new: t('New','Nuevo'), in_progress: t('In progress','En proceso'), done: t('Done','Terminado')};
 root.innerHTML = '<h3>' + t('Client requests','Mensajes del cliente') + '</h3>' + (requests.map((r, i) =>
  '<article data-request="' + i + '"><p><strong>' + esc(names[r.status] || r.status) + '</strong> · ' + esc(r.created_at.slice(0, 10)) + '</p><p>' + esc(r.details) + '</p>' +
  '<label>' + t('Reply to client','Respuesta al cliente') + '<textarea maxlength="3000" rows="2">' + esc(r.reply) + '</textarea></label>' +
  '<div class="grid"><label>' + t('Status','Estado') + '<select>' + Object.entries(names).map(([k, v]) => '<option value="' + k + '"' + (k === r.status ? ' selected' : '') + '>' + v + '</option>').join('') + '</select></label>' +
  '<label>' + t('Minutes used','Minutos usados') + '<input type="number" min="0" max="6000" value="' + esc(r.minutes) + '"></label></div>' +
  '<button>' + t('Save reply','Guardar respuesta') + '</button><p role="status"></p></article>').join('') || '<p>' + t('No requests.','No hay mensajes.') + '</p>');
 root.querySelectorAll('[data-request]').forEach(el => {
  el.querySelector('button').onclick = e => deskSave(e.currentTarget, el.querySelector('[role=status]'), () =>
   api('admin_reply', {user_id, id: requests[el.dataset.request].id, reply: el.querySelector('textarea').value,
    status: el.querySelector('select').value, minutes: Number(el.querySelector('input').value)}));
 });
}

async function deskLoad(root, user_id) {
 const {rows, next, revision} = await api('desk', {user_id});
 const last = rows[0], engineStep = ENGINE_STEPS.includes(next);
 const option = (value, label, off) => '<option value="' + value + '"' + (off ? ' disabled' : '') + '>' + esc(label) + '</option>';
 root.innerHTML = '<p>' + t('Next step','Siguiente paso') + '</p><h2>' + esc(stageName(next)) + '</h2><p>' + esc(STAGES[next] ? t(STAGES[next][2], STAGES[next][3]) : '') + '</p>' +
  (last ? '<p><strong class="' + (last.due < today() ? 'late' : '') + '">' + (last.due < today() ? t('Overdue','Atrasado') : t('Due','Vence')) + ' ' + esc(last.due) + '</strong> · ' + esc(last.task) + '</p>' : '') +
  '<label>' + t('Decision','Decisión') + '<select id="decision">' + (next === 'restart' ? '' : option(next, engineStep ? t('Waiting on engine','Esperando al motor') : t('Complete: ','Completar: ') + stageName(next), engineStep)) +
  (next === 'running' ? '' : option('blocked', t('Blocked','Detenido'))) + option('restart', t('Restart from scope','Reiniciar desde el alcance')) + '</select></label>' +
  '<p id="block-warning" hidden>' + t('Blocking at this step means the review must restart.','Si lo detienes en este paso, habrá que reiniciar la revisión.') + '</p>' +
  '<label>' + t('Evidence reference or blocker','Referencia de evidencia o motivo') + '<textarea id="note" maxlength="1500"></textarea></label>' +
  '<label>' + t('Next task and owner','Siguiente tarea y responsable') + '<input id="task" maxlength="180"></label><label>' + t('Due','Vence') + '<input type="date" id="due"></label>' +
  '<div id="sharing" hidden><label>' + t('Approved client summary (optional, visible to client)','Resumen aprobado (opcional, visible para el cliente)') + '<textarea id="summary" maxlength="800"></textarea></label>' +
  '<label class="check"><input type="checkbox" id="confirm"> ' + t('I verified approval for this exact version and any shared summary','Verifiqué la aprobación de esta versión exacta y del resumen') + '</label></div>' +
  '<button id="save-record">' + t('Record decision','Registrar decisión') + '</button><p role="status"></p>' +
  '<details><summary>' + t('History','Historial') + ' (' + rows.length + ')</summary>' +
  rows.map(r => '<article><h3>' + esc(stageName(r.stage)) + ' · ' + esc(r.created_at.slice(0, 10)) + '</h3><p>' + esc(r.note) + '</p>' + (r.pqi ? '<p>PQI ' + esc(r.pqi) + '</p>' : '') + '</article>').join('') + '</details>' +
  '<details><summary>' + t('Engine details','Detalles del motor') + '</summary><p>' + t('Revision','Revisión') + ' ' + esc(revision) + '</p><p>SHA-256: ' + esc(last?.digest || '—') + '</p></details>';
 const get = id => root.querySelector('#' + id), decision = get('decision');
 if (engineStep) decision.value = next === 'running' ? 'restart' : 'blocked';
 decision.onchange = () => {
  get('sharing').hidden = !['approval','monthly_report','release_review'].includes(decision.value);
  get('summary').parentElement.hidden = decision.value === 'release_review';
  get('block-warning').hidden = decision.value !== 'blocked' || HOLDS_PLACE.includes(next);
  get('confirm').checked = false;
 };
 decision.onchange();
 get('save-record').onclick = e => deskSave(e.currentTarget, root.querySelector('[role=status]'), async () => {
  await api('record', {user_id, revision, stage: decision.value, note: get('note').value, task: get('task').value,
   due: get('due').value, digest: last?.digest || undefined, summary: get('summary').value, confirm: get('confirm').checked});
  await deskLoad(root, user_id);
 });
}

// Staff MFA: verifies an enrolled authenticator, or enrolls the first one for an allowlisted account.
async function stepUp(root) {
 const current = token;
 const auth = async (path, data, method = data ? 'POST' : 'GET') => {
  const res = await fetch(SB + '/auth/v1/' + path, {method, headers:{apikey:PUB, authorization:'Bearer ' + current, 'content-type':'application/json'},
   body: data ? JSON.stringify(data) : undefined, cache:'no-store', referrerPolicy:'no-referrer'});
  if (!res.ok || token !== current) throw Error();
  return res.json();
 };
 const verifyForm = (factor, intro) => {
  root.innerHTML = intro + '<label>' + t('Staff authenticator code','Código del autenticador') + '<input id="mfa-code" inputmode="numeric" autocomplete="one-time-code" maxlength="6"></label><button id="step">' + t('Verify','Verificar') + '</button><p role="status"></p>';
  const button = root.querySelector('#step'), code = root.querySelector('#mfa-code');
  code.onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); button.click(); } };
  button.onclick = async () => {
   button.disabled = true;
   try {
    const path = 'factors/' + encodeURIComponent(factor);
    const challenge = await auth(path + '/challenge', {});
    const session = await auth(path + '/verify', {challenge_id: challenge.id, code: code.value.trim()});
    if (token !== current || !session.access_token) throw Error();
    setSession(session.access_token, session.refresh_token);
    await load();
   } catch {
    root.querySelector('[role=status]').textContent = t('That code did not work. Wait for a new one and try again.','Ese código no funcionó. Espera uno nuevo e intenta otra vez.');
    button.disabled = false;
   }
  };
 };
 try {
  const factors = (await auth('user')).factors || [];
  const ready = factors.find(f => f.status === 'verified' && f.factor_type === 'totp');
  if (ready) return verifyForm(ready.id, '');
  root.innerHTML = '<h2>' + t('Set up your authenticator','Configura tu autenticador') + '</h2><p>' + t('This one-time setup protects every client project. You need an authenticator app on your phone.','Esta configuración única protege los proyectos de tus clientes. Necesitas una aplicación de autenticación en tu teléfono.') + '</p><button id="enroll">' + t('Start setup','Comenzar') + '</button><p role="status"></p>';
  root.querySelector('#enroll').onclick = async e => {
   const button = e.currentTarget; button.disabled = true;
   try {
    for (const f of factors.filter(f => f.status !== 'verified')) await auth('factors/' + encodeURIComponent(f.id), undefined, 'DELETE');
    const made = await auth('factors', {factor_type:'totp', friendly_name:'Visible365 staff'});
    const qr = String(made.totp.qr_code), src = qr.startsWith('data:image/svg+xml') ? qr : 'data:image/svg+xml;utf-8,' + encodeURIComponent(qr);
    verifyForm(made.id, '<h2>' + t('Scan this code','Escanea este código') + '</h2><img class="desk-qr" alt="' + t('Authenticator setup code','Código de configuración') + '" src="' + esc(src) + '"><p>' + t('Or enter this key by hand:','O escribe esta clave:') + ' <code>' + esc(made.totp.secret) + '</code></p>');
   } catch { root.querySelector('[role=status]').textContent = t('Setup could not start. Sign out and try again.','No se pudo comenzar. Cierra sesión e intenta de nuevo.'); button.disabled = false; }
  };
 } catch { root.textContent = t('Staff verification is unavailable. Sign in again.','La verificación no está disponible. Entra de nuevo.'); }
}
