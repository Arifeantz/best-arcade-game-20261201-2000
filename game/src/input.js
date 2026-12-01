// Lantern Diver — input.
// One clear job: turn keyboard and mouse into one clean control state the
// world updates from. Same-frame response: keys are read every frame from a
// live set, the mouse target updates on every pointer move.

export function createInput(canvas) {
  const keys = new Set();
  const state = {
    left: false,
    right: false,
    up: false,
    down: false,
    flare: false, // space, edge-triggered by the world
    flarePressed: false,
    confirm: false, // Enter / click, edge-triggered
    confirmPressed: false,
    restart: false, // R, edge-triggered
    restartPressed: false,
    mute: false, // M, edge-triggered
    mutePressed: false,
    mouseX: null,
    mouseY: null,
    mouseActive: false,
    usingMouse: false,
  };

  function sync() {
    state.left = keys.has('ArrowLeft') || keys.has('KeyA');
    state.right = keys.has('ArrowRight') || keys.has('KeyD');
    state.up = keys.has('ArrowUp') || keys.has('KeyW');
    state.down = keys.has('ArrowDown') || keys.has('KeyS');
  }

  window.addEventListener('keydown', (event) => {
    if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space'].includes(event.code)) {
      event.preventDefault();
    }
    if (event.repeat) return;
    keys.add(event.code);
    if (event.code === 'Space') state.flarePressed = true;
    if (event.code === 'Enter') state.confirmPressed = true;
    if (event.code === 'KeyR') state.restartPressed = true;
    if (event.code === 'KeyM') state.mutePressed = true;
    sync();
  });
  window.addEventListener('keyup', (event) => {
    keys.delete(event.code);
    sync();
  });
  window.addEventListener('blur', () => {
    keys.clear();
    sync();
  });

  function pointerToWorld(event) {
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    return {
      x: (event.clientX - rect.left) * scaleX,
      y: (event.clientY - rect.top) * scaleY,
    };
  }

  canvas.addEventListener('pointermove', (event) => {
    const p = pointerToWorld(event);
    state.mouseX = p.x;
    state.mouseY = p.y;
    state.mouseActive = true;
    state.usingMouse = true;
  });
  canvas.addEventListener('pointerdown', (event) => {
    const p = pointerToWorld(event);
    state.mouseX = p.x;
    state.mouseY = p.y;
    state.mouseActive = true;
    state.usingMouse = true;
    state.confirmPressed = true;
  });

  // Edge-triggered flags are consumed once per frame by the world.
  state.consumeEdges = () => {
    state.flare = state.flarePressed;
    state.confirm = state.confirmPressed;
    state.restart = state.restartPressed;
    state.mute = state.mutePressed;
    state.flarePressed = false;
    state.confirmPressed = false;
    state.restartPressed = false;
    state.mutePressed = false;
  };

  return state;
}
