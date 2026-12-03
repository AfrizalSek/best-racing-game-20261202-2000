// Input: keyboard + sentuh lewat SATU state yang sama.
// WASD/panah, Spasi mulai/restart, M mute, P pause, 1/2/3 pilih mobil.
// Sentuh: tombol DOM (data-k) memanggil press/release yang sama.

export function makeInput() {
  return {
    left: false, right: false, gas: false, brake: false,
    steerAxis: 0, // joystick virtual -1..1 (menimpa tombol bila aktif)
    usingTouch: false,
    pressed: {}, // edge-trigger sekali (spasi, angka, M, P)
  };
}

const KEYMAP = {
  ArrowLeft: 'left', KeyA: 'left',
  ArrowRight: 'right', KeyD: 'right',
  ArrowUp: 'gas', KeyW: 'gas',
  ArrowDown: 'brake', KeyS: 'brake',
};

export function bindKeyboard(input, onKey) {
  window.addEventListener('keydown', (e) => {
    if (e.repeat) return;
    const k = KEYMAP[e.code];
    if (k) { input[k] = true; e.preventDefault(); }
    if (e.code === 'Space') { input.pressed.space = true; e.preventDefault(); }
    if (e.code === 'KeyM') input.pressed.mute = true;
    if (e.code === 'KeyP') input.pressed.pause = true;
    if (e.code === 'KeyR') input.pressed.reset = true;
    if (e.code === 'Digit1') input.pressed.car1 = true;
    if (e.code === 'Digit2') input.pressed.car2 = true;
    if (e.code === 'Digit3') input.pressed.car3 = true;
    if (onKey) onKey(e.code);
  });
  window.addEventListener('keyup', (e) => {
    const k = KEYMAP[e.code];
    if (k) input[k] = false;
  });
  window.addEventListener('blur', () => {
    input.left = input.right = input.gas = input.brake = false;
    input.steerAxis = 0;
  });
}

// Dipanggil tombol sentuh: press('gas') / release('gas') / axis(-0.8).
export function touchPress(input, name) {
  input.usingTouch = true;
  if (name === 'axis') return;
  input[name] = true;
}
export function touchRelease(input, name) {
  if (name === 'axis') { input.steerAxis = 0; return; }
  input[name] = false;
}
export function touchAxis(input, v) {
  input.usingTouch = true;
  input.steerAxis = Math.max(-1, Math.min(1, v));
}

// Lepas SEMUA input (failsafe: pointer hilang / tab disembunyikan).
export function releaseAll(input) {
  input.left = input.right = input.gas = input.brake = false;
  input.steerAxis = 0;
}

// State gabungan untuk fisika: steer -1..1, gas 0/1, brake 0/1.
export function readInput(input) {
  let steer = 0;
  if (input.steerAxis !== 0) steer = input.steerAxis;
  else steer = (input.right ? 1 : 0) - (input.left ? 1 : 0);
  return { steer, gas: input.gas ? 1 : 0, brake: input.brake ? 1 : 0 };
}

export function consumePressed(input) {
  const p = input.pressed;
  input.pressed = {};
  return p;
}
