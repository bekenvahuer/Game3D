// 📁 src/systems/InputManager.js
export class InputManager {
    constructor() {
        // Estados de input
        this.keys = new Set();
        this.previousKeys = new Set();
        this.mouse = {
            position: { x: 0, y: 0 },
            delta: { x: 0, y: 0 },
            buttons: new Set(),
            wheel: 0
        };
        this.touch = {
            joystick: { active: false, x: 0, y: 0, force: 0 },
            jump: false,
            touches: new Map()
        };
        this.gamepads = new Map();
        
        // Elementos UI
        this.joystickBase = null;
        this.joystickHandle = null;
        this.jumpButton = null;
        
        this.deadZone = 0.1;
        this.isMobile = this.detectMobile();
        
        console.log('🎮 InputManager inicializado', { isMobile: this.isMobile });
    }

    init() {
        this.setupEventListeners();
        if (this.isMobile) {
            this.setupTouchControls();
        }
    }

    detectMobile() {
        return /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent) ||
               'ontouchstart' in window;
    }

    setupEventListeners() {
        // Teclado
        document.addEventListener('keydown', (e) => {
            this.keys.add(e.code);
            if (e.code === 'Space') e.preventDefault();
        });

        document.addEventListener('keyup', (e) => {
            this.keys.delete(e.code);
        });

        // Mouse
        document.addEventListener('mousemove', (e) => {
            this.mouse.delta.x = e.movementX;
            this.mouse.delta.y = e.movementY;
            this.mouse.position.x = e.clientX;
            this.mouse.position.y = e.clientY;
        });

        document.addEventListener('mousedown', (e) => {
            this.mouse.buttons.add(e.button);
        });

        document.addEventListener('mouseup', (e) => {
            this.mouse.buttons.delete(e.button);
        });

        document.addEventListener('wheel', (e) => {
            this.mouse.wheel = Math.sign(e.deltaY);
            e.preventDefault();
        }, { passive: false });

        // Touch - CON EVENT LISTENERS CORREGIDOS
        document.addEventListener('touchstart', (e) => this.handleTouchStart(e), { passive: false });
        document.addEventListener('touchmove', (e) => this.handleTouchMove(e), { passive: false });
        document.addEventListener('touchend', (e) => this.handleTouchEnd(e), { passive: false });

        // Gamepad
        window.addEventListener('gamepadconnected', (e) => this.handleGamepadConnect(e));
        window.addEventListener('gamepaddisconnected', (e) => this.handleGamepadDisconnect(e));
    }

    setupTouchControls() {
        this.createJoystick();
        this.createJumpButton();
    }

    createJoystick() {
        const container = document.createElement('div');
        container.style.cssText = `
            position: fixed;
            left: 30px;
            bottom: 30px;
            width: 120px;
            height: 120px;
            z-index: 1000;
            touch-action: none;
            pointer-events: auto;
        `;

        this.joystickBase = document.createElement('div');
        this.joystickBase.style.cssText = `
            width: 100%;
            height: 100%;
            background: rgba(255, 255, 255, 0.15);
            border: 2px solid rgba(255, 255, 255, 0.3);
            border-radius: 50%;
            position: absolute;
            backdrop-filter: blur(10px);
            pointer-events: none;
        `;

        this.joystickHandle = document.createElement('div');
        this.joystickHandle.style.cssText = `
            width: 60px;
            height: 60px;
            background: rgba(255, 255, 255, 0.8);
            border-radius: 50%;
            position: absolute;
            top: 50%;
            left: 50%;
            transform: translate(-50%, -50%);
            transition: transform 0.1s;
            pointer-events: none;
        `;

        container.appendChild(this.joystickBase);
        container.appendChild(this.joystickHandle);
        document.body.appendChild(container);

        this.joystickBounds = container.getBoundingClientRect();
        this.joystickCenter = {
            x: this.joystickBounds.left + this.joystickBounds.width / 2,
            y: this.joystickBounds.top + this.joystickBounds.height / 2
        };
        this.joystickRadius = this.joystickBounds.width / 2 - 15;
    }

    createJumpButton() {
        this.jumpButton = document.createElement('div');
        this.jumpButton.innerHTML = '▲';
        this.jumpButton.style.cssText = `
            position: fixed;
            right: 30px;
            bottom: 30px;
            width: 80px;
            height: 80px;
            background: rgba(255, 255, 255, 0.15);
            border: 2px solid rgba(255, 255, 255, 0.3);
            border-radius: 50%;
            display: flex;
            align-items: center;
            justify-content: center;
            font-size: 24px;
            color: white;
            z-index: 1000;
            backdrop-filter: blur(10px);
            user-select: none;
            pointer-events: auto;
            touch-action: none;
        `;

        this.jumpButton.addEventListener('touchstart', (e) => {
            e.preventDefault();
            this.touch.jump = true;
            this.jumpButton.style.background = 'rgba(255, 255, 255, 0.3)';
        }, { passive: false });

        this.jumpButton.addEventListener('touchend', (e) => {
            e.preventDefault();
            this.touch.jump = false;
            this.jumpButton.style.background = 'rgba(255, 255, 255, 0.15)';
        }, { passive: false });

        document.body.appendChild(this.jumpButton);
    }

    handleTouchStart(e) {
        e.preventDefault();
        for (let touch of e.changedTouches) {
            this.touch.touches.set(touch.identifier, {
                x: touch.clientX,
                y: touch.clientY,
                startX: touch.clientX,
                startY: touch.clientY
            });

            // Verificar si el touch es en el joystick
            if (this.isTouchInJoystickArea(touch.clientX, touch.clientY)) {
                this.touch.joystick.active = true;
                this.updateJoystickPosition(touch);
            }
        }
    }

    handleTouchMove(e) {
        if (!this.touch.joystick.active) return;
        
        e.preventDefault();
        
        for (let touch of e.changedTouches) {
            const touchData = this.touch.touches.get(touch.identifier);
            if (touchData) {
                touchData.x = touch.clientX;
                touchData.y = touch.clientY;
                
                if (this.touch.joystick.active) {
                    this.updateJoystickPosition(touch);
                }
            }
        }
    }

    handleTouchEnd(e) {
        e.preventDefault();
        for (let touch of e.changedTouches) {
            this.touch.touches.delete(touch.identifier);
        }

        // Si no hay más touches activos, resetear joystick
        if (this.touch.touches.size === 0) {
            this.resetJoystick();
        }
    }

    isTouchInJoystickArea(x, y) {
        return x < window.innerWidth / 2 && y > window.innerHeight / 2;
    }

    updateJoystickPosition(touch) {
        const touchX = touch.clientX;
        const touchY = touch.clientY;
        
        let deltaX = touchX - this.joystickCenter.x;
        let deltaY = touchY - this.joystickCenter.y;
        
        const distance = Math.sqrt(deltaX * deltaX + deltaY * deltaY);
        
        if (distance > this.joystickRadius) {
            deltaX = (deltaX / distance) * this.joystickRadius;
            deltaY = (deltaY / distance) * this.joystickRadius;
        }
        
        // Actualizar visual
        this.joystickHandle.style.transform = 
            `translate(calc(-50% + ${deltaX}px), calc(-50% + ${deltaY}px))`;
        
        // Normalizar valores
        this.touch.joystick.x = deltaX / this.joystickRadius;
        this.touch.joystick.y = deltaY / this.joystickRadius;
        this.touch.joystick.force = Math.min(distance / this.joystickRadius, 1);
        
        // Aplicar deadzone
        if (Math.abs(this.touch.joystick.x) < this.deadZone) this.touch.joystick.x = 0;
        if (Math.abs(this.touch.joystick.y) < this.deadZone) this.touch.joystick.y = 0;
    }

    resetJoystick() {
        this.touch.joystick.active = false;
        this.touch.joystick.x = 0;
        this.touch.joystick.y = 0;
        this.touch.joystick.force = 0;
        this.joystickHandle.style.transform = 'translate(-50%, -50%)';
    }

    handleGamepadConnect(e) {
        this.gamepads.set(e.gamepad.index, e.gamepad);
        console.log(`🎮 Gamepad conectado: ${e.gamepad.id}`);
    }

    handleGamepadDisconnect(e) {
        this.gamepads.delete(e.gamepad.index);
        console.log(`🎮 Gamepad desconectado: ${e.gamepad.id}`);
    }

    update() {
        this.updateGamepads();
        this.mouse.delta.x = 0;
        this.mouse.delta.y = 0;
        this.mouse.wheel = 0;
        this.previousKeys = new Set(this.keys);
    }

    updateGamepads() {
        const gamepads = navigator.getGamepads ? navigator.getGamepads() : [];
        
        for (let i = 0; i < gamepads.length; i++) {
            const gamepad = gamepads[i];
            if (gamepad) {
                this.gamepads.set(i, gamepad);
            }
        }
    }

    // Métodos de consulta de input
    getMovement() {
        if (this.touch.joystick.active) {
            return {
                x: this.touch.joystick.x,
                y: -this.touch.joystick.y, // Invertir Y para consistencia
                force: this.touch.joystick.force
            };
        }

        // Gamepad
        if (this.gamepads.size > 0) {
            const gamepad = Array.from(this.gamepads.values())[0];
            if (gamepad.axes.length >= 2) {
                let x = gamepad.axes[0];
                let y = gamepad.axes[1];
                
                // Aplicar deadzone
                if (Math.abs(x) < this.deadZone) x = 0;
                if (Math.abs(y) < this.deadZone) y = 0;
                
                return { x, y: -y, force: Math.sqrt(x*x + y*y) };
            }
        }

        // Teclado
        let x = 0, y = 0;
        if (this.isKeyPressed('KeyA') || this.isKeyPressed('ArrowLeft')) x -= 1;
        if (this.isKeyPressed('KeyD') || this.isKeyPressed('ArrowRight')) x += 1;
        if (this.isKeyPressed('KeyW') || this.isKeyPressed('ArrowUp')) y += 1;
        if (this.isKeyPressed('KeyS') || this.isKeyPressed('ArrowDown')) y -= 1;

        // Normalizar para movimiento diagonal
        if (x !== 0 || y !== 0) {
            const length = Math.sqrt(x * x + y * y);
            x /= length;
            y /= length;
        }

        return { x, y, force: 1 };
    }

    isKeyPressed(keyCode) {
        return this.keys.has(keyCode);
    }

    isKeyJustPressed(keyCode) {
        return this.keys.has(keyCode) && !this.previousKeys.has(keyCode);
    }

    isKeyJustReleased(keyCode) {
        return !this.keys.has(keyCode) && this.previousKeys.has(keyCode);
    }

    isJumpPressed() {
        return this.isKeyPressed('Space') || this.touch.jump ||
               (this.gamepads.size > 0 && Array.from(this.gamepads.values())[0].buttons[0]?.pressed);
    }

    isMouseButtonPressed(button = 0) {
        return this.mouse.buttons.has(button);
    }

    getMouseDelta() {
        return { ...this.mouse.delta };
    }

    getMouseWheel() {
        return this.mouse.wheel;
    }

    // Utilidades
    getInputState() {
        return {
            movement: this.getMovement(),
            jump: this.isJumpPressed(),
            usingTouch: this.touch.joystick.active,
            usingGamepad: this.gamepads.size > 0,
            isMobile: this.isMobile
        };
    }

    // Limpieza
    dispose() {
        if (this.joystickBase) this.joystickBase.remove();
        if (this.jumpButton) this.jumpButton.remove();
    }
}