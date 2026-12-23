// Clavier et tactile réunis : throttle (-1..1), steer (1 = gauche), brake.
// event.code désigne la position des touches : ZQSD sur AZERTY = WASD sur QWERTY.
const KEYS = {
  ArrowUp: 'up',
  KeyW: 'up',
  ArrowDown: 'down',
  KeyS: 'down',
  ArrowLeft: 'left',
  KeyA: 'left',
  ArrowRight: 'right',
  KeyD: 'right',
  Space: 'brake',
};

export function createInput({ stick, knob, brake, isActive, onAction }) {
  const held = new Set();
  const touch = { x: 0, y: 0, brake: false };

  window.addEventListener('keydown', (e) => {
    if (!isActive() || e.ctrlKey || e.metaKey || e.altKey) return;
    const onButton = e.target.closest?.('button, a');
    if (KEYS[e.code]) {
      if (e.code === 'Space' && onButton) return; // laisse l'espace activer le bouton
      e.preventDefault();
      onButton?.blur(); // on conduit : Entrée doit ouvrir la fiche, pas ce bouton
      held.add(KEYS[e.code]);
    } else if ((e.code === 'Enter' && !onButton) || e.code === 'KeyE') {
      if (!e.repeat) {
        e.preventDefault();
        onAction();
      }
    }
  });
  window.addEventListener('keyup', (e) => held.delete(KEYS[e.code]));

  function reset() {
    held.clear();
    touch.x = touch.y = 0;
    touch.brake = false;
    knob.style.transform = '';
  }
  window.addEventListener('blur', reset);

  // Affiche les commandes tactiles sur écran tactile, ou dès le premier toucher.
  const showTouch = () => document.body.classList.add('touch');
  if (matchMedia('(pointer: coarse)').matches) showTouch();
  window.addEventListener('pointerdown', (e) => e.pointerType === 'touch' && showTouch());

  let stickPointer = null;
  function moveStick(e) {
    const rect = stick.getBoundingClientRect();
    const max = rect.width * 0.36;
    let x = e.clientX - (rect.left + rect.width / 2);
    let y = e.clientY - (rect.top + rect.height / 2);
    const len = Math.hypot(x, y);
    if (len > max) {
      x *= max / len;
      y *= max / len;
    }
    knob.style.transform = `translate(${x}px, ${y}px)`;
    touch.x = x / max;
    touch.y = y / max;
  }
  stick.addEventListener('pointerdown', (e) => {
    stickPointer = e.pointerId;
    stick.setPointerCapture(e.pointerId);
    moveStick(e);
  });
  stick.addEventListener('pointermove', (e) => e.pointerId === stickPointer && moveStick(e));
  const release = (e) => {
    if (e.pointerId !== stickPointer) return;
    stickPointer = null;
    touch.x = touch.y = 0;
    knob.style.transform = '';
  };
  stick.addEventListener('pointerup', release);
  stick.addEventListener('pointercancel', release);

  brake.addEventListener('pointerdown', (e) => {
    brake.setPointerCapture(e.pointerId);
    touch.brake = true;
  });
  for (const type of ['pointerup', 'pointercancel']) {
    brake.addEventListener(type, () => (touch.brake = false));
  }
  for (const node of [stick, brake]) node.addEventListener('contextmenu', (e) => e.preventDefault());

  function read() {
    let throttle = (held.has('up') ? 1 : 0) - (held.has('down') ? 1 : 0);
    let steer = (held.has('left') ? 1 : 0) - (held.has('right') ? 1 : 0);
    if (Math.hypot(touch.x, touch.y) > 0.2) {
      steer = -touch.x;
      // Pousser sur le côté fait aussi avancer ; seul le bas recule.
      throttle = touch.y > 0.5 ? -touch.y : Math.max(-touch.y, Math.abs(touch.x) * 0.6);
    }
    return { throttle, steer, brake: held.has('brake') || touch.brake };
  }

  return { read, reset };
}
