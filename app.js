// ---------- Utilidad de SPA ----------
function showScreen(id) {
  document.querySelectorAll('.screen').forEach(s => s.classList.remove('active'));
  document.getElementById(id).classList.add('active');
  localStorage.setItem('hospedin:screen', id);
}

// Estado global
const state = { role: null };

// Host storage
const HOST_KEY = 'hospedin:hostProps';

function saveRole(role){ state.role = role; localStorage.setItem('hospedin:role', role); }
function loadState(){
  const savedScreen = localStorage.getItem('hospedin:screen');
  const savedRole = localStorage.getItem('hospedin:role');
  if (savedRole) state.role = savedRole;
  showScreen(savedScreen && savedScreen !== 'screen-login' ? savedScreen : 'screen-login');
}
function clearSession(){
  localStorage.removeItem('hospedin:screen');
  localStorage.removeItem('hospedin:role');
  state.role = null;
  showScreen('screen-login');
  document.getElementById('form-login').reset();
  document.getElementById('error-login').textContent = '';
}

// ---------- Login ----------
document.getElementById('form-login').addEventListener('submit', (e) => {
  e.preventDefault();
  const email = emailEl.value.trim();
  const pass  = passEl.value.trim();
  const error = document.getElementById('error-login');
  if (!email || !pass){ error.textContent = 'Completá email y contraseña.'; return; }
  error.textContent = '';
  showScreen('screen-rol');
});
const emailEl = document.getElementById('email');
const passEl  = document.getElementById('password');

// ---------- Rol ----------
const btnHuesped = document.getElementById('btn-rol-huesped');
const btnAnfitrion = document.getElementById('btn-rol-anfitrion');
const btnContinuar = document.getElementById('btn-rol-continuar');

function selectRole(role){
  [btnHuesped, btnAnfitrion].forEach(b => b.classList.remove('active'));
  if (role==='huesped') btnHuesped.classList.add('active');
  if (role==='anfitrion') btnAnfitrion.classList.add('active');
  saveRole(role);
}
btnHuesped.addEventListener('click', () => selectRole('huesped'));
btnAnfitrion.addEventListener('click',() => selectRole('anfitrion'));
btnContinuar.addEventListener('click', () => {
  if (!state.role) return;
  if (state.role === 'huesped') showGuest('home');
  else { renderHost(); showScreen('screen-anfitrion'); }
});

// Cerrar sesión
document.getElementById('btn-logout-rol').addEventListener('click', clearSession);
document.getElementById('btn-logout-top').addEventListener('click', clearSession);
document.getElementById('btn-logout-host').addEventListener('click', clearSession);

// ---------- Huésped ----------
function showGuest(view){
  const map = { home:'screen-guest-home', booking:'screen-guest-booking', chat:'screen-guest-chat', checkout:'screen-guest-checkout' };
  showScreen(map[view]);
  document.querySelectorAll('.tabbar .tab').forEach(b => b.classList.remove('is-active'));
  document.querySelectorAll(`.tabbar .tab[data-guest="${view}"]`).forEach(b => b.classList.add('is-active'));
}
document.body.addEventListener('click', (e) => {
  const tab = e.target.closest('.tab[data-guest]');
  if (tab) showGuest(tab.getAttribute('data-guest'));
});
document.getElementById('btn-msg-host')?.addEventListener('click', () => showGuest('chat'));
document.getElementById('btn-select-prop')?.addEventListener('click', () => showGuest('checkout'));
document.getElementById('btn-send-dummy')?.addEventListener('click', () => {
  const input = document.querySelector('#screen-guest-chat .chat-input input');
  const text = (input.value || '').trim();
  if (!text) return;
  const p = document.createElement('p'); p.className='msg me'; p.textContent=text;
  document.querySelector('.chat-log').appendChild(p);
  input.value='';
});
const ok = document.getElementById('ok-reserva');
document.getElementById('btn-reservar')?.addEventListener('click', () => {
  ok.classList.remove('hidden'); setTimeout(()=>ok.classList.add('hidden'),1800);
});
document.getElementById('btn-volver-roles-2').addEventListener('click', () => showScreen('screen-rol'));

// ---------- Anfitrión: datos ----------
function defaultHostProps(){
  return [
    {title:'Propiedad 1', city:'Mar del Plata', price:180000, img:'img/alqu1.jpg', solicitudes:2},
    {title:'Propiedad 2', city:'Chapadmalal',   price:50000,  img:'img/alqu2.jpg', solicitudes:1},
    {title:'Propiedad 3', city:'Pinamar',       price:110000, img:'img/alqu3.jpg', solicitudes:0},
    {title:'Propiedad 4', city:'Mar del Plata', price:120000, img:'img/tend1.jpg', solicitudes:0},
    {title:'Propiedad 5', city:'Miramar',       price:95000,  img:'img/tend2.jpg', solicitudes:0},
    {title:'Propiedad 6', city:'Mar del Plata', price:140000, img:'img/tend3.jpg', solicitudes:3},
  ];
}
function getHostProps(){ const raw = localStorage.getItem(HOST_KEY); try { return raw?JSON.parse(raw):defaultHostProps(); } catch { return defaultHostProps(); } }
function setHostProps(arr){ localStorage.setItem(HOST_KEY, JSON.stringify(arr)); }

// ---------- Anfitrión: render ----------
function renderHost(){
  const grid = document.getElementById('host-grid');
  const props = getHostProps();
  grid.innerHTML = '';
  props.forEach((p,i)=>{
    const el = document.createElement('article');
    el.className = 'card';
    el.innerHTML = `
      <div class="thumb"><img src="${p.img}" alt="${p.title}"></div>
      <p>${p.title}</p>
      <small>${p.city} • ${formatPrice(p.price)} / noche</small>
      <div class="row-actions">
        <button class="btn sm secondary btn-edit" data-idx="${i}" type="button">Editar</button>
        <button class="btn sm secondary btn-del"  data-idx="${i}" type="button">Borrar</button>
      </div>
    `;
    grid.appendChild(el);
  });
}
function formatPrice(n){ try{ return new Intl.NumberFormat('es-AR').format(Number(n)); }catch{ return n; } }

// ---------- Anfitrión: formulario (alta / edición) ----------
const hostFormWrap  = document.getElementById('host-form-wrap');
const hostFormTitle = document.getElementById('host-form-title');
const btnOpenForm   = document.getElementById('btn-open-host-form');
const btnCancelForm = document.getElementById('btn-cancel-host-form');
const hostForm      = document.getElementById('host-form');
const inputImage    = document.getElementById('host-image');
const preview       = document.getElementById('host-preview');
const inputTitle    = document.getElementById('host-title');
const inputCity     = document.getElementById('host-city');
const inputPrice    = document.getElementById('host-price');
const formError     = document.getElementById('host-form-error');
let editingIndex = null; // null = creando, número = editando

btnOpenForm?.addEventListener('click', () => openHostForm());
btnCancelForm?.addEventListener('click', resetHostForm);

function openHostForm(mode='create', idx=null){
  editingIndex = (mode==='edit') ? idx : null;
  hostFormTitle.textContent = (editingIndex===null) ? 'Nueva propiedad' : 'Editar propiedad';
  formError.textContent = '';
  hostFormWrap.classList.remove('hidden');
  hostFormWrap.setAttribute('aria-hidden','false');

  if (editingIndex===null){
    hostForm.reset(); preview.innerHTML=''; delete preview.dataset.src;
  } else {
    const p = getHostProps()[editingIndex];
    inputTitle.value = p.title; inputCity.value = p.city; inputPrice.value = p.price;
    preview.innerHTML = `<img src="${p.img}" alt="previsualización">`;
    preview.dataset.src = p.img; // imagen actual
  }
  inputTitle.focus();
}

inputImage?.addEventListener('change', async (e)=>{
  const file = e.target.files?.[0];
  if(!file){ preview.innerHTML=''; delete preview.dataset.src; return; }
  const dataUrl = await fileToDataURL(file);
  preview.innerHTML = `<img src="${dataUrl}" alt="previsualización">`;
  preview.dataset.src = dataUrl;
});

hostForm?.addEventListener('submit', (e)=>{
  e.preventDefault();
  formError.textContent = '';
  const title = inputTitle.value.trim();
  const city  = inputCity.value.trim();
  const price = Number(inputPrice.value);
  if(!title || !city || !price){ formError.textContent='Completá título, ciudad y precio.'; return; }
  const imgSrc = preview.dataset.src || 'img/tend1.jpg';

  const props = getHostProps();
  if (editingIndex===null){
    props.unshift({title, city, price, img:imgSrc, solicitudes:0});
  } else {
    props[editingIndex] = {...props[editingIndex], title, city, price, img:imgSrc};
  }
  setHostProps(props);
  renderHost();
  resetHostForm();
});

function resetHostForm(){
  hostForm.reset(); preview.innerHTML=''; delete preview.dataset.src;
  formError.textContent=''; editingIndex=null;
  hostFormWrap.classList.add('hidden');
  hostFormWrap.setAttribute('aria-hidden','true');
}

function fileToDataURL(file){
  return new Promise((res,rej)=>{
    const r = new FileReader();
    r.onload=()=>res(r.result); r.onerror=()=>rej(r.error); r.readAsDataURL(file);
  });
}

// Delegación: Editar / Borrar
document.getElementById('host-grid').addEventListener('click', (e)=>{
  const del = e.target.closest('.btn-del');
  const edit= e.target.closest('.btn-edit');
  if (del){
    const idx = Number(del.dataset.idx);
    if (!confirm('¿Borrar esta propiedad?')) return;
    const props = getHostProps(); props.splice(idx,1); setHostProps(props); renderHost(); return;
  }
  if (edit){
    const idx = Number(edit.dataset.idx);
    openHostForm('edit', idx);
  }
});

// Reset a valores por defecto
document.getElementById('btn-reset-host')?.addEventListener('click', ()=>{
  if (!confirm('¿Reestablecer a las propiedades por defecto?')) return;
  setHostProps(defaultHostProps());
  renderHost();
});

// ---------- Init ----------
loadState();
if (localStorage.getItem('hospedin:screen') === 'screen-anfitrion') renderHost();




