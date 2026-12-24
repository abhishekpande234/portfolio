// abhishek.dart runs once when the page opens, and again when you press Run.
import { $, $$, calm, esc } from '../util';
import { print } from '../terminal';

export default (page: HTMLElement) => {
  const steps = $$('[data-dart] .step', page), button = $('[data-run]', page);
  let timer = 0;
  const run = () => {
    clearInterval(timer);
    let i = -1;
    button.textContent = 'Running';
    const next = () => {
      i++;
      steps.forEach((s, k) => s.classList.toggle('now', k === i));
      if (i < steps.length) return print(`<span class="ok">✓</span> ${esc(steps[i].dataset.name!)}. ${esc(steps[i].dataset.text!)}`);
      clearInterval(timer);
      button.textContent = 'Run again';
    };
    print('dart run abhishek.dart');
    next();
    timer = window.setInterval(next, 1100);
  };
  button.addEventListener('click', run);
  if (!calm) setTimeout(run, 900);
};
