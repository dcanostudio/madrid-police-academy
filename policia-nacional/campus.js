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

const questions = [
  ['¿Quién es titular de la soberanía nacional?', ['El Gobierno', 'El pueblo español', 'Las Cortes Generales'], 1, 'El artículo 1.2 distingue al titular de la soberanía de las instituciones que ejercen los poderes del Estado.'],
  ['¿Qué expresión designa la forma política del Estado español?', ['Monarquía parlamentaria', 'República parlamentaria', 'Monarquía absoluta'], 0, 'El artículo 1.3 define la forma política del Estado como monarquía parlamentaria.'],
  ['¿Cuál de estos conceptos enumera el artículo 1.1 como valor superior?', ['Jerarquía normativa', 'Seguridad jurídica', 'Pluralismo político'], 2, 'El pluralismo político figura entre los valores del artículo 1.1. La jerarquía normativa y la seguridad jurídica son principios del artículo 9.3.']
];
const form = document.querySelector('#quiz');
questions.forEach(([stem, options], i) => {
  const field = document.createElement('fieldset');
  const legend = document.createElement('legend');
  legend.textContent = (i + 1) + '. ' + stem;
  field.append(legend);
  options.forEach((option, j) => {
    const label = document.createElement('label');
    const radio = document.createElement('input');
    radio.type = 'radio'; radio.name = 'q' + i; radio.value = j; radio.required = true;
    label.append(radio, ' ' + option); field.append(label);
  });
  field.append(document.createElement('p')); form.append(field);
});
const submit = document.createElement('button');
submit.textContent = 'Corregir práctica'; form.append(submit);
form.addEventListener('submit', event => {
  event.preventDefault();
  const answers = new FormData(form);
  let score = 0;
  questions.forEach(([, options, correct, explanation], i) => {
    const ok = answers.get('q' + i) === String(correct);
    if (ok) score++;
    form.querySelectorAll('fieldset p')[i].textContent = (ok ? 'Correcta. ' : 'Respuesta correcta: ' + options[correct] + '. ') + explanation;
  });
  document.querySelector('#resultado').textContent = score + ' de 3 aciertos.';
});
form.addEventListener('change', () => {
  form.querySelectorAll('fieldset p').forEach(p => { p.textContent = ''; });
  document.querySelector('#resultado').textContent = '';
});
if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('./sw.js').catch(() => {
    aviso.textContent = 'El modo sin conexión no está disponible en este navegador.';
  });
}
