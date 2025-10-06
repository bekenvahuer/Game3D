// 📁 src/utils/AnimationManager.js
import * as THREE from 'three';

export class AnimationManager {
    constructor() {
        this.mixers = new Map();        // AnimationMixers por modelo
        this.actions = new Map();       // Acciones de animación
        this.clips = new Map();         // Clips de animación
        this.clock = new THREE.Clock();
        
        // Configuración global de animaciones
        this.config = {
            defaultFadeDuration: 0.2,
            timeScale: 1.0,
            debug: false
        };
        
        console.log('🎭 AnimationManager inicializado');
    }

    // Registrar modelo con animaciones
    registerModel(model, modelName = 'unknown') {
        if (!model.animations || model.animations.length === 0) {
            if (this.config.debug) {
                console.log(`⚠️ Modelo ${modelName} no tiene animaciones`);
            }
            return null;
        }

        const mixer = new THREE.AnimationMixer(model);
        this.mixers.set(modelName, mixer);
        
        // Almacenar clips de animación
        this.clips.set(modelName, model.animations);
        
        // Crear acciones para cada clip
        const modelActions = {};
        model.animations.forEach((clip, index) => {
            const action = mixer.clipAction(clip);
            modelActions[clip.name || `animation_${index}`] = action;
            
            if (this.config.debug) {
                console.log(`📦 Animación registrada: ${modelName} -> ${clip.name || `animation_${index}`}`);
            }
        });
        
        this.actions.set(modelName, modelActions);
        
        return {
            mixer: mixer,
            actions: modelActions,
            clips: model.animations
        };
    }

    // Reproducir animación
    playAnimation(modelName, animationName, options = {}) {
        const config = {
            fadeIn: this.config.defaultFadeDuration,
            fadeOut: this.config.defaultFadeDuration,
            loop: THREE.LoopRepeat,
            repetitions: Infinity,
            timeScale: 1.0,
            ...options
        };

        const modelActions = this.actions.get(modelName);
        const mixer = this.mixers.get(modelName);

        if (!modelActions || !mixer) {
            console.error(`❌ Modelo no registrado: ${modelName}`);
            return null;
        }

        const action = modelActions[animationName];
        if (!action) {
            console.error(`❌ Animación no encontrada: ${animationName} en ${modelName}`);
            return null;
        }

        // Detener animación actual si existe
        const currentAction = this.getCurrentAction(modelName);
        if (currentAction && currentAction !== action) {
            this.crossFadeActions(currentAction, action, config.fadeIn, config.fadeOut);
        } else {
            // Fade in simple
            action.reset().fadeIn(config.fadeIn).play();
        }

        // Configurar la acción
        action.setLoop(config.loop, config.repetitions);
        action.timeScale = config.timeScale * this.config.timeScale;
        
        // Almacenar como acción actual
        mixer._currentAction = action;

        if (this.config.debug) {
            console.log(`▶️ Reproduciendo: ${modelName} -> ${animationName}`, config);
        }

        return action;
    }

    // Transición suave entre animaciones
    crossFadeActions(fromAction, toAction, fadeInDuration, fadeOutDuration) {
        if (fromAction) {
            fromAction.fadeOut(fadeOutDuration);
        }
        
        toAction.reset()
               .setEffectiveTimeScale(1)
               .setEffectiveWeight(1)
               .fadeIn(fadeInDuration)
               .play();
    }

    // Detener animación
    stopAnimation(modelName, fadeOutDuration = this.config.defaultFadeDuration) {
        const mixer = this.mixers.get(modelName);
        if (!mixer) return;

        mixer.stopAllAction(fadeOutDuration);
        mixer._currentAction = null;
        
        if (this.config.debug) {
            console.log(`⏹️ Animación detenida: ${modelName}`);
        }
    }

    // Pausar/Reanudar animaciones
    pauseAnimation(modelName) {
        const mixer = this.mixers.get(modelName);
        if (mixer) {
            mixer.timeScale = 0;
        }
    }

    resumeAnimation(modelName) {
        const mixer = this.mixers.get(modelName);
        if (mixer) {
            mixer.timeScale = this.config.timeScale;
        }
    }

    // Obtener acción actual
    getCurrentAction(modelName) {
        const mixer = this.mixers.get(modelName);
        return mixer ? mixer._currentAction : null;
    }

    // Obtener estado de la animación
    getAnimationState(modelName) {
        const mixer = this.mixers.get(modelName);
        const currentAction = this.getCurrentAction(modelName);
        
        if (!mixer || !currentAction) return null;

        return {
            name: currentAction.getClip().name,
            time: currentAction.time,
            duration: currentAction.getClip().duration,
            loop: currentAction.getLoop(),
            timeScale: currentAction.timeScale,
            weight: currentAction.getEffectiveWeight(),
            isRunning: currentAction.isRunning()
        };
    }

    // Configurar velocidad de todas las animaciones
    setGlobalTimeScale(timeScale) {
        this.config.timeScale = timeScale;
        
        this.mixers.forEach(mixer => {
            mixer.timeScale = timeScale;
        });
        
        console.log(`⏱️ Escala de tiempo global: ${timeScale}`);
    }

    // Actualizar todos los mixers
    update() {
        const delta = this.clock.getDelta();
        
        this.mixers.forEach((mixer, modelName) => {
            mixer.update(delta);
            
            // Debug: log estado de animaciones
            if (this.config.debug && mixer._currentAction) {
                const state = this.getAnimationState(modelName);
                if (state && Math.floor(state.time * 10) % 10 === 0) {
                    console.log(`🎭 ${modelName}: ${state.name} - ${state.time.toFixed(2)}/${state.duration.toFixed(2)}`);
                }
            }
        });
    }

    // Sistema de eventos de animación
    addAnimationListener(modelName, callback) {
        const mixer = this.mixers.get(modelName);
        if (mixer) {
            mixer.addEventListener('finished', callback);
        }
    }

    removeAnimationListener(modelName, callback) {
        const mixer = this.mixers.get(modelName);
        if (mixer) {
            mixer.removeEventListener('finished', callback);
        }
    }

    // Utilidades para animaciones comunes
    createBounceAnimation(object, options = {}) {
        const config = {
            height: 1.0,
            duration: 1.0,
            loop: true,
            ...options
        };

        const track = new THREE.VectorKeyframeTrack(
            '.position[y]',
            [0, config.duration / 2, config.duration],
            [0, config.height, 0]
        );

        const clip = new THREE.AnimationClip('bounce', config.duration, [track]);
        return this.registerCustomAnimation(object, clip, 'bounce_animation');
    }

    createRotationAnimation(object, options = {}) {
        const config = {
            axis: 'y',
            speed: 1.0,
            loop: true,
            ...options
        };

        const axisMap = { x: 0, y: 1, z: 2 };
        const track = new THREE.NumberKeyframeTrack(
            `.rotation[${config.axis}]`,
            [0, 1],
            [0, Math.PI * 2 * config.speed]
        );

        const clip = new THREE.AnimationClip('rotation', 1, [track]);
        return this.registerCustomAnimation(object, clip, 'rotation_animation');
    }

    createScaleAnimation(object, options = {}) {
        const config = {
            scale: 2.0,
            duration: 0.5,
            loop: true,
            yoyo: true,
            ...options
        };

        const track = new THREE.VectorKeyframeTrack(
            '.scale',
            [0, config.duration],
            [
                1, 1, 1,
                config.scale, config.scale, config.scale
            ]
        );

        const clip = new THREE.AnimationClip('scale', config.duration, [track]);
        return this.registerCustomAnimation(object, clip, 'scale_animation');
    }

    // Registrar animación personalizada
    registerCustomAnimation(object, clip, animationName) {
        const mixer = new THREE.AnimationMixer(object);
        const action = mixer.clipAction(clip);
        
        const customId = `custom_${Date.now()}`;
        this.mixers.set(customId, mixer);
        
        const actions = {};
        actions[animationName] = action;
        this.actions.set(customId, actions);
        
        return {
            id: customId,
            action: action,
            mixer: mixer,
            play: (options = {}) => this.playAnimation(customId, animationName, options),
            stop: () => this.stopAnimation(customId)
        };
    }

    // Sistema de blending entre animaciones
    setAnimationWeight(modelName, animationName, weight, fadeDuration = 0.2) {
        const modelActions = this.actions.get(modelName);
        if (!modelActions) return;

        const action = modelActions[animationName];
        if (action) {
            action.enabled = true;
            action.setEffectiveWeight(weight);
            
            if (this.config.debug) {
                console.log(`🎚️ Peso de animación ${animationName}: ${weight}`);
            }
        }
    }

    // Blend entre múltiples animaciones
    blendAnimations(modelName, animationWeights) {
        const modelActions = this.actions.get(modelName);
        if (!modelActions) return;

        let totalWeight = 0;
        
        // Primero, deshabilitar todas las acciones
        Object.values(modelActions).forEach(action => {
            action.enabled = false;
            action.setEffectiveWeight(0);
        });

        // Configurar pesos
        Object.entries(animationWeights).forEach(([animName, weight]) => {
            const action = modelActions[animName];
            if (action && weight > 0) {
                action.enabled = true;
                action.setEffectiveWeight(weight);
                action.play();
                totalWeight += weight;
            }
        });

        // Normalizar pesos si es necesario
        if (totalWeight > 0) {
            Object.entries(animationWeights).forEach(([animName, weight]) => {
                const action = modelActions[animName];
                if (action && weight > 0) {
                    action.setEffectiveWeight(weight / totalWeight);
                }
            });
        }
    }

    // Limpieza
    disposeModel(modelName) {
        const mixer = this.mixers.get(modelName);
        if (mixer) {
            mixer.stopAllAction();
            this.mixers.delete(modelName);
        }
        
        this.actions.delete(modelName);
        this.clips.delete(modelName);
        
        console.log(`🧹 Animaciones limpiadas: ${modelName}`);
    }

    dispose() {
        this.mixers.forEach(mixer => {
            mixer.stopAllAction();
        });
        
        this.mixers.clear();
        this.actions.clear();
        this.clips.clear();
        
        console.log('🧹 AnimationManager limpiado completamente');
    }

    // Debug
    toggleDebug() {
        this.config.debug = !this.config.debug;
        console.log(`🐛 Debug animaciones: ${this.config.debug ? 'ON' : 'OFF'}`);
    }

    printAnimations() {
        console.group('📋 Animaciones registradas:');
        this.actions.forEach((modelActions, modelName) => {
            console.log(`🎭 ${modelName}:`, Object.keys(modelActions));
        });
        console.groupEnd();
    }
}