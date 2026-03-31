export class Input {
  constructor(canvas) {
    this.keys = {};
    this.mouseX = 0;
    this.mouseY = 0;
    this.mouseDown = false;
    this.canvas = canvas;

    window.addEventListener('keydown', (e) => {
      this.keys[e.code] = true;
      if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) {
        e.preventDefault();
      }
    });

    window.addEventListener('keyup', (e) => {
      this.keys[e.code] = false;
    });

    canvas.addEventListener('mousemove', (e) => {
      const rect = canvas.getBoundingClientRect();
      this.mouseX = ((e.clientX - rect.left) / rect.width) * canvas.width;
      this.mouseY = ((e.clientY - rect.top) / rect.height) * canvas.height;
    });

    canvas.addEventListener('mousedown', (e) => {
      if (e.button === 0) this.mouseDown = true;
    });

    canvas.addEventListener('mouseup', (e) => {
      if (e.button === 0) this.mouseDown = false;
    });

    canvas.addEventListener('contextmenu', (e) => e.preventDefault());
  }

  isMovingUp() {
    return this.keys['KeyW'] || this.keys['ArrowUp'];
  }

  isMovingDown() {
    return this.keys['KeyS'] || this.keys['ArrowDown'];
  }

  isMovingLeft() {
    return this.keys['KeyA'] || this.keys['ArrowLeft'];
  }

  isMovingRight() {
    return this.keys['KeyD'] || this.keys['ArrowRight'];
  }

  isShooting() {
    return this.keys['Space'] || this.mouseDown;
  }

  isEnter() {
    return this.keys['Enter'];
  }

  isPause() {
    return this.keys['Escape'] || this.keys['KeyP'];
  }

  consumeKey(code) {
    if (this.keys[code]) {
      this.keys[code] = false;
      return true;
    }
    return false;
  }
}
