import '@fontsource-variable/overpass';
import './style.css';
import { PLACES } from './content.js';
import { fillCard, fillSimple } from './render.js';

const $ = (id) => document.getElementById(id);
const modeButton = $('mode');
const gameRoot = $('game');
const simpleRoot = $('simple');
const card = $('card');

const visited = new Set();
let game = null;
let gamePromise = null;
let gameFailed = false;

fillSimple(simpleRoot);

function updateVisited() {
  $('visited').textContent = `Lieux visités : ${visited.size} / ${PLACES.length}`;
}
updateVisited();

function openPlace(place) {
  if (card.open) return;
  fillCard(card, place);
  game?.pause();
  card.showModal();
  card.querySelector('.card-body').scrollTop = 0;
  visited.add(place.id);
  game?.markVisited(place.id);
  updateVisited();
}

card.addEventListener('close', () => {
  if (!isSimple()) game?.resume();
});
// Entrée maintenue ne doit pas ouvrir la fiche puis la refermer aussitôt.
card.addEventListener('keydown', (e) => {
  if (e.key === 'Enter' && e.repeat) e.preventDefault();
});
// Un clic sur le fond ferme la fiche.
card.addEventListener('click', (e) => {
  if (e.target === card) card.close();
});

const isSimple = () => gameFailed || location.hash === '#simple';

// Three.js et les modèles ne sont chargés que si on joue.
async function startGame() {
  const [{ createGame }] = await Promise.all([
    import('./game/game.js'),
    document.fonts.load('800 64px "Overpass Variable"'),
  ]);
  return createGame({
    canvas: $('scene'),
    hint: $('hint'),
    openButton: $('open'),
    stick: $('stick'),
    knob: $('knob'),
    brake: $('brake'),
    onOpen: openPlace,
  });
}

async function applyMode() {
  const simple = isSimple();
  if (card.open) card.close();
  document.body.classList.toggle('is-simple', simple);
  simpleRoot.hidden = !simple;
  gameRoot.hidden = simple;
  modeButton.hidden = gameFailed;
  modeButton.textContent = simple ? 'Version jeu' : 'Version simple';

  if (simple) {
    game?.pause();
    window.scrollTo(0, 0);
    return;
  }
  if (!game) {
    try {
      gamePromise ??= startGame();
      game = await gamePromise;
      if (import.meta.env.DEV) window.__game = game;
    } catch (error) {
      // Pas de WebGL ou modèle introuvable : le contenu reste accessible.
      console.error(error);
      gameFailed = true;
      applyMode();
      return;
    }
  }
  if (isSimple()) game.pause();
  else game.resume();
}

modeButton.addEventListener('click', () => {
  // Sinon le bouton garde le focus et Entrée le réactive pendant le jeu.
  if (isSimple()) modeButton.blur();
  location.hash = isSimple() ? '' : 'simple';
});
window.addEventListener('hashchange', applyMode);
applyMode();
