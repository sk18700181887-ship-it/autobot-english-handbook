import {characters, portraitPath, moviePortrait} from './characters.js';
import {moviePortraitPresentations} from './movie-portrait-presentations.js';

// This module owns 2D pictures only. It never accesses the model, canvas,
// renderer, 3D style controls, camera, audio or disassembly state.
if (new URLSearchParams(location.search).get('embed') !== 'handbook') {
  const storageKey = 'autobot-portrait-appearance-v1';
  const valid = value => value === 'cartoon' || value === 'film';
  let saved;
  try { saved = localStorage.getItem(storageKey); } catch {}
  const requested = new URLSearchParams(location.search).get('portrait');
  let appearance = valid(requested) ? requested : valid(saved) ? saved : 'film';
  const byId = Object.fromEntries(characters.map(character => [character.id, character]));

  function applyImage(image, id) {
    if (!image || !byId[id]) return;
    // The lab shows renders of the model actually selected, including its film
    // variant. Do not replace those with photos from another movie.
    if(image.closest('#crew-list')&&document.documentElement.dataset.modelStyle)return;
    const film = appearance === 'film' && Boolean(moviePortrait(id));
    const path = portraitPath(id, {cartoon: !film});
    if (image.getAttribute('src') !== path) image.setAttribute('src', path);
    image.alt = `${byId[id].name} · ${film ? '电影配图' : '卡通插画'}`;
    image.dataset.portraitLayout = film ? moviePortraitPresentations[id]?.layout || 'cutout' : 'cartoon';
    image.classList.toggle('is-movie-portrait', film);
  }

  function apply() {
    document.documentElement.dataset.portraitStyle = appearance;
    for (const button of document.querySelectorAll('button[data-portrait-style]')) {
      button.setAttribute('aria-pressed', String(button.dataset.portraitStyle === appearance));
    }
    for (const button of document.querySelectorAll('#partners [data-character]')) applyImage(button.querySelector('img'), button.dataset.character);
    for (const button of document.querySelectorAll('#crew-list [data-robot]')) applyImage(button.querySelector('img'), button.dataset.robot);
    for (const [index, image] of [...document.querySelectorAll('#growth-badges .passport-stamp img')].entries()) applyImage(image, characters[index]?.id);
    for (const id of ['optimus', 'bumblebee', 'arcee']) applyImage(document.querySelector(`.hero-${id === 'bumblebee' ? 'bee' : id}`), id);
    const team = document.querySelector('.hero-team');
    if (team) {
      team.classList.toggle('has-movie-bee', appearance === 'film');
      team.setAttribute('aria-label', '汽车人伙伴小队');
    }

    const stage = document.querySelector('#character-stage');
    if (stage) {
      const id = document.querySelector('#partners [aria-pressed="true"]')?.dataset.character;
      if (!byId[id]) return;
      const film = appearance === 'film' && Boolean(moviePortrait(id));
      const presentation = moviePortraitPresentations[id];
      applyImage(document.querySelector('#hero-image'), id);
      stage.classList.toggle('has-workshop-scene', film);
      stage.dataset.portraitLayout = film ? presentation?.layout || 'cutout' : 'cartoon';
      const version = document.querySelector('#movie-version');
      version.hidden = !film;
      version.textContent = film && presentation ? `${presentation.film}${presentation.year ? ` · ${presentation.year}` : ''}` : '';
      const source = document.querySelector('#movie-source');
      source.hidden = !film;
      source.href = `./movie-art-credits.html#${id}`;
      source.textContent = '配图出处 ↗';
      source.title = film && presentation ? presentation.kindLabel : '角色配图说明';
    }
  }

  for (const button of document.querySelectorAll('button[data-portrait-style]')) {
    button.addEventListener('click', () => {
      appearance = button.dataset.portraitStyle;
      try { localStorage.setItem(storageKey, appearance); } catch {}
      apply();
    });
  }
  window.addEventListener('robot-lab:style',event=>{
    if(!valid(event.detail))return;
    appearance=event.detail;
    apply();
  });
  // Existing views replace their own button/badge lists. Reapply pictures after
  // those renders without replacing buttons, losing focus or resetting a lesson.
  const observer = new MutationObserver(apply);
  for (const id of ['partners', 'crew-list', 'growth-badges']) {
    const list = document.getElementById(id);
    if (list) observer.observe(list, {childList: true});
  }
  apply();
}
