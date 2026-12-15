const key = 'opositor-pro.policia-nacional.temas.v1';
const boxes = [...document.querySelectorAll('details input')];
const aviso = document.querySelector('#aviso');
try {
  const saved = JSON.parse(localStorage.getItem(key) || '[]');
  if (Array.isArray(saved)) boxes.forEach(box => { box.checked = saved.includes(box.value); });
} catch {
  aviso.textContent = 'No se ha podido recuperar el progreso en este navegador.';
}
function refresh() {
  const checked = boxes.filter(box => box.checked);
  document.querySelector('#barra').value = checked.length;
  document.querySelector('#cuenta').textContent = checked.length + ' de 45 temas repasados';
  return checked.map(box => box.value);
}
refresh();
document.querySelector('#temario').addEventListener('change', () => {
  const selected = refresh();
  try { localStorage.setItem(key, JSON.stringify(selected)); aviso.textContent = ''; }
  catch { aviso.textContent = 'El progreso de esta sesión no se ha podido guardar.'; }
});

const introQuestions = [
  ['¿Quién es titular de la soberanía nacional?', ['El Gobierno', 'El pueblo español', 'Las Cortes Generales'], 1, 'El artículo 1.2 distingue al titular de la soberanía de las instituciones que ejercen los poderes del Estado.'],
  ['¿Qué expresión designa la forma política del Estado español?', ['Monarquía parlamentaria', 'República parlamentaria', 'Monarquía absoluta'], 0, 'El artículo 1.3 define la forma política del Estado como monarquía parlamentaria.'],
  ['¿Cuál de estos conceptos enumera el artículo 1.1 como valor superior?', ['Jerarquía normativa', 'Seguridad jurídica', 'Pluralismo político'], 2, 'El pluralismo político figura entre los valores del artículo 1.1. La jerarquía normativa y la seguridad jurídica son principios del artículo 9.3.']
];
const form = document.querySelector('#quiz');
const practiceSelect=document.querySelector('#practice-select');
let questions=[];
const blockMap=new Map([['intro',{questions:introQuestions,source:'https://www.boe.es/buscar/act.php?id=BOE-A-1978-31229#a1'}]]);
for(const bank of nacionalBanks){
  const group=document.createElement('optgroup');group.label='Tema '+bank.topic+' · '+bank.label;
  for(let offset=0;offset<bank.questions.length;offset+=15){
    const option=document.createElement('option');
    option.value=bank.topic+':'+offset;
    option.textContent='Preguntas '+(offset+1)+'–'+Math.min(offset+15,bank.questions.length);
    blockMap.set(option.value,{questions:bank.questions.slice(offset,offset+15),source:bank.source});
    group.append(option);
  }
  practiceSelect.append(group);
}
document.querySelector('#bank-count').textContent=(introQuestions.length+nacionalBanks.reduce((n,b)=>n+b.questions.length,0))+' preguntas disponibles · contenido en ampliación.';
function renderPractice(){
  const block=blockMap.get(practiceSelect.value)||blockMap.get('intro');
  questions=block.questions;
  form.replaceChildren();
  document.querySelector('#resultado').textContent='';
  document.querySelector('#practice-source').href=block.source;
  questions.forEach(([stem,options],i)=>{
    const field=document.createElement('fieldset'),legend=document.createElement('legend');
    legend.textContent=(i+1)+'. '+stem;field.append(legend);
    options.forEach((option,j)=>{
      const label=document.createElement('label'),radio=document.createElement('input');
      radio.type='radio';radio.name='q'+i;radio.value=j;radio.required=true;
      label.append(radio,' '+option);field.append(label);
    });
    field.append(document.createElement('p'));form.append(field);
  });
  const submit=document.createElement('button');submit.type='submit';submit.textContent='Corregir práctica';form.append(submit);
}
practiceSelect.addEventListener('change',renderPractice);
form.addEventListener('submit',event=>{
  event.preventDefault();
  const answers=new FormData(form),result=OpositorPractice.grade(questions,questions.map((_,i)=>answers.get('q'+i)));
  questions.forEach(([,options,correct,explanation],i)=>{
    form.querySelectorAll('fieldset p')[i].textContent=(result.states[i]==='correct'?'Correcta. ':'Respuesta correcta: '+options[correct]+'. ')+explanation;
  });
  document.querySelector('#resultado').textContent=result.correct+' de '+questions.length+' aciertos.';
});
form.addEventListener('change',()=>{
  form.querySelectorAll('fieldset p').forEach(p=>{p.textContent='';});
  document.querySelector('#resultado').textContent='';
});
renderPractice();
if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('./sw.js').catch(() => {
    aviso.textContent = 'El modo sin conexión no está disponible en este navegador.';
  });
}

const m = document.querySelector('#music');
const musicKey = 'opositor-pro.policia-nacional.musica.v1';
let s = {};
try { s.musicPlaylists = JSON.parse(localStorage.getItem(musicKey)); } catch {}
function writeProgress(next) {
  localStorage.setItem(musicKey, JSON.stringify(next.musicPlaylists));
  return true;
}
function esc(value) {
  const node = document.createElement('span');
  node.textContent = value;
  return node.innerHTML.replaceAll('"', '&quot;').replaceAll("'", '&#39;');
}
function updateDashboard() {
  const n = boxes.filter(box => box.checked).length;
  document.querySelector('#home-progress').value = n;
  document.querySelector('#percent').textContent = Math.round(n * 100 / boxes.length) + '%';
  document.querySelector('#home-count').textContent = n + ' de ' + boxes.length + ' temas';
  const i=OpositorPractice.nextPending(boxes.map(box=>box.checked));
  document.querySelector('#next-topic').textContent=i===-1?'Has repasado todos los temas. Puedes volver al temario o practicar test.':boxes[i].closest('details').querySelector('summary').textContent;
  document.querySelector('#continue').textContent=i===-1?'Volver al temario':'Abrir tema';
}
const views = [...document.querySelectorAll('[data-view]')];
function displayTab(tab) {
  if (!views.some(view => view.dataset.view === tab)) tab = 'Inicio';
  document.body.dataset.page = tab;
  for (const view of views) view.hidden = view.dataset.view !== tab;
  for (const button of document.querySelectorAll('#nav button')) {
    button.classList.toggle('active', button.dataset.tab === tab);
    if (button.dataset.tab === tab) button.setAttribute('aria-current', 'page');
    else button.removeAttribute('aria-current');
  }
  if (tab === 'Inicio') updateDashboard();
  if (tab === 'Música') musicPage();
  window.scrollTo(0, 0);
}
function go(tab) {
  const url = new URL(location.href);
  url.hash = encodeURIComponent(tab);
  if (url.href !== location.href) history.pushState(null, '', url);
  displayTab(tab);
}
function restoreTab() {
  const tab = location.hash.slice(1);
  displayTab(tab === 'temario' ? 'Estudio' : tab === 'practica' ? 'Test' : tab === 'M%C3%BAsica' ? 'Música' : tab);
}
document.addEventListener('click', event => {
  const tab = event.target.closest('[data-tab]');
  if (tab) go(tab.dataset.tab);
});
document.querySelector('#continue').addEventListener('click', () => {
  go('Estudio');
  const i=OpositorPractice.nextPending(boxes.map(box=>box.checked));
  if(i===-1)return;
  const details=boxes[i].closest('details');
  details.open = true;
  details.querySelector('summary').focus();
});
window.addEventListener('popstate', restoreTab);
restoreTab();
