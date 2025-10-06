// 📁 src/utils/Helpers.js
import * as THREE from 'three';

export class Helpers {
    // Matemáticas y utilidades numéricas
    static math = {
        // Interpolación lineal
        lerp: (start, end, factor) => {
            return start + (end - start) * factor;
        },

        // Interpolación lineal de vectores
        lerpVector3: (v1, v2, factor) => {
            return new THREE.Vector3(
                this.lerp(v1.x, v2.x, factor),
                this.lerp(v1.y, v2.y, factor),
                this.lerp(v1.z, v2.z, factor)
            );
        },

        // Mapear valor de un rango a otro
        map: (value, inMin, inMax, outMin, outMax) => {
            return (value - inMin) * (outMax - outMin) / (inMax - inMin) + outMin;
        },

        // Clamp value between min and max
        clamp: (value, min, max) => {
            return Math.max(min, Math.min(max, value));
        },

        // Valor aleatorio entre min y max
        random: (min, max) => {
            return Math.random() * (max - min) + min;
        },

        // Valor aleatorio entero entre min y max
        randomInt: (min, max) => {
            return Math.floor(Math.random() * (max - min + 1)) + min;
        },

        // Angulo aleatorio en radianes
        randomAngle: () => {
            return Math.random() * Math.PI * 2;
        },

        // Distancia entre dos puntos 2D
        distance2D: (x1, y1, x2, y2) => {
            return Math.sqrt((x2 - x1) ** 2 + (y2 - y1) ** 2);
        },

        // Smooth damping (similar a Unity)
        smoothDamp: (current, target, currentVelocity, smoothTime, maxSpeed, deltaTime) => {
            smoothTime = Math.max(0.0001, smoothTime);
            const num = 2 / smoothTime;
            const num2 = num * deltaTime;
            const num3 = 1 / (1 + num2 + 0.48 * num2 * num2 + 0.235 * num2 * num2 * num2);
            let num4 = current - target;
            const num5 = target;
            const num6 = maxSpeed * smoothTime;
            num4 = this.clamp(num4, -num6, num6);
            target = current - num4;
            const num7 = (currentVelocity + num * num4) * deltaTime;
            currentVelocity = (currentVelocity - num * num7) * num3;
            let num8 = target + (num4 + num7) * num3;
            if (num5 - current > 0 === num8 > num5) {
                num8 = num5;
                currentVelocity = (num8 - num5) / deltaTime;
            }
            return { value: num8, velocity: currentVelocity };
        }
    };

    // Utilidades de Three.js
    static three = {
        // Crear bounding box visual
        createBoundingBoxHelper: (object, color = 0x00ff00) => {
            const bbox = new THREE.Box3().setFromObject(object);
            const helper = new THREE.Box3Helper(bbox, color);
            return helper;
        },

        // Crear ejes de coordenadas
        createAxesHelper: (size = 1) => {
            return new THREE.AxesHelper(size);
        },

        // Crear grid helper
        createGridHelper: (size = 10, divisions = 10, color1 = 0x444444, color2 = 0x222222) => {
            return new THREE.GridHelper(size, divisions, color1, color2);
        },

        // Crear luz direccional con sombras
        createDirectionalLight: (color = 0xffffff, intensity = 1, position = [10, 10, 5]) => {
            const light = new THREE.DirectionalLight(color, intensity);
            light.position.set(...position);
            light.castShadow = true;
            
            // Configurar sombras
            light.shadow.mapSize.width = 2048;
            light.shadow.mapSize.height = 2048;
            light.shadow.camera.near = 0.5;
            light.shadow.camera.far = 50;
            
            return light;
        },

        // Crear geometría de caja con medidas específicas
        createBox: (width, height, depth, color = 0xffffff) => {
            const geometry = new THREE.BoxGeometry(width, height, depth);
            const material = new THREE.MeshStandardMaterial({ color });
            return new THREE.Mesh(geometry, material);
        },

        // Crear geometría de esfera
        createSphere: (radius, color = 0xffffff, segments = 16) => {
            const geometry = new THREE.SphereGeometry(radius, segments, segments);
            const material = new THREE.MeshStandardMaterial({ color });
            return new THREE.Mesh(geometry, material);
        },

        // Centrar objeto en el origen
        centerObject: (object) => {
            const bbox = new THREE.Box3().setFromObject(object);
            const center = bbox.getCenter(new THREE.Vector3());
            object.position.sub(center);
        },

        // Ajustar escala para que quepa en un tamaño específico
        fitObject: (object, targetSize) => {
            const bbox = new THREE.Box3().setFromObject(object);
            const size = bbox.getSize(new THREE.Vector3());
            const maxDimension = Math.max(size.x, size.y, size.z);
            const scale = targetSize / maxDimension;
            object.scale.setScalar(scale);
            return scale;
        }
    };

    // Utilidades de DOM y UI
    static dom = {
        // Crear elemento con estilos
        createElement: (tag, styles = {}, attributes = {}) => {
            const element = document.createElement(tag);
            
            // Aplicar estilos
            Object.assign(element.style, styles);
            
            // Aplicar atributos
            Object.entries(attributes).forEach(([key, value]) => {
                element.setAttribute(key, value);
            });
            
            return element;
        },

        // Crear botón
        createButton: (text, onClick, styles = {}) => {
            const button = this.createElement('button', {
                padding: '10px 20px',
                border: 'none',
                borderRadius: '5px',
                background: '#4361ee',
                color: 'white',
                cursor: 'pointer',
                fontSize: '16px',
                ...styles
            }, { type: 'button' });
            
            button.textContent = text;
            button.addEventListener('click', onClick);
            
            return button;
        },

        // Crear panel de debug
        createDebugPanel: (title = 'Debug Panel') => {
            const panel = this.createElement('div', {
                position: 'fixed',
                top: '10px',
                right: '10px',
                background: 'rgba(0, 0, 0, 0.8)',
                color: 'white',
                padding: '15px',
                borderRadius: '8px',
                fontFamily: 'monospace',
                fontSize: '12px',
                zIndex: '10000',
                maxWidth: '300px',
                maxHeight: '400px',
                overflow: 'auto'
            });

            const titleEl = this.createElement('h3', {
                margin: '0 0 10px 0',
                borderBottom: '1px solid #444',
                paddingBottom: '5px'
            });
            titleEl.textContent = title;

            const content = this.createElement('div');

            panel.appendChild(titleEl);
            panel.appendChild(content);

            return {
                element: panel,
                content: content,
                addText: (text) => {
                    const p = this.createElement('p', { margin: '5px 0' });
                    p.textContent = text;
                    content.appendChild(p);
                },
                addButton: (text, onClick) => {
                    const button = this.createButton(text, onClick, {
                        width: '100%',
                        margin: '5px 0'
                    });
                    content.appendChild(button);
                },
                clear: () => {
                    content.innerHTML = '';
                }
            };
        },

        // Mostrar/ocultar elemento
        toggleVisibility: (element, visible) => {
            element.style.display = visible ? 'block' : 'none';
        }
    };

    // Utilidades de colores
    static color = {
        // Convertir hex a RGB
        hexToRgb: (hex) => {
            const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
            return result ? {
                r: parseInt(result[1], 16),
                g: parseInt(result[2], 16),
                b: parseInt(result[3], 16)
            } : null;
        },

        // Convertir RGB a hex
        rgbToHex: (r, g, b) => {
            return '#' + [r, g, b].map(x => {
                const hex = Math.round(x).toString(16);
                return hex.length === 1 ? '0' + hex : hex;
            }).join('');
        },

        // Generar color aleatorio
        random: () => {
            return Math.floor(Math.random() * 0xffffff);
        },

        // Interpolar entre dos colores
        lerp: (color1, color2, factor) => {
            const r1 = (color1 >> 16) & 255;
            const g1 = (color1 >> 8) & 255;
            const b1 = color1 & 255;
            
            const r2 = (color2 >> 16) & 255;
            const g2 = (color2 >> 8) & 255;
            const b2 = color2 & 255;
            
            const r = this.math.lerp(r1, r2, factor);
            const g = this.math.lerp(g1, g2, factor);
            const b = this.math.lerp(b1, b2, factor);
            
            return (Math.round(r) << 16) | (Math.round(g) << 8) | Math.round(b);
        }
    };

    // Utilidades de tiempo y animación
    static time = {
        // Formatear tiempo en MM:SS
        formatTime: (seconds) => {
            const mins = Math.floor(seconds / 60);
            const secs = Math.floor(seconds % 60);
            return `${mins}:${secs.toString().padStart(2, '0')}`;
        },

        // Crear temporizador
        createTimer: () => {
            let startTime = 0;
            let elapsed = 0;
            let running = false;

            return {
                start: () => {
                    if (!running) {
                        startTime = Date.now() - elapsed;
                        running = true;
                    }
                },
                pause: () => {
                    if (running) {
                        elapsed = Date.now() - startTime;
                        running = false;
                    }
                },
                reset: () => {
                    elapsed = 0;
                    running = false;
                },
                get elapsed() {
                    if (running) {
                        return (Date.now() - startTime) / 1000;
                    }
                    return elapsed / 1000;
                },
                get isRunning() {
                    return running;
                }
            };
        },

        // Delay promisificado
        delay: (ms) => {
            return new Promise(resolve => setTimeout(resolve, ms));
        }
    };

    // Utilidades de arrays y objetos
    static array = {
        // Barajar array (Fisher-Yates shuffle)
        shuffle: (array) => {
            const newArray = [...array];
            for (let i = newArray.length - 1; i > 0; i--) {
                const j = Math.floor(Math.random() * (i + 1));
                [newArray[i], newArray[j]] = [newArray[j], newArray[i]];
            }
            return newArray;
        },

        // Obtener elemento aleatorio
        randomElement: (array) => {
            return array[Math.floor(Math.random() * array.length)];
        },

        // Remover elemento por valor
        remove: (array, value) => {
            const index = array.indexOf(value);
            if (index > -1) {
                array.splice(index, 1);
            }
            return array;
        }
    };

    // Debug y logging
    static debug = {
        // Log con timestamp
        log: (...args) => {
            const timestamp = new Date().toLocaleTimeString();
            console.log(`[${timestamp}]`, ...args);
        },

        // Log de objeto formateado
        logObject: (obj, name = 'Object') => {
            console.group(`🔍 ${name}:`);
            Object.entries(obj).forEach(([key, value]) => {
                console.log(`${key}:`, value);
            });
            console.groupEnd();
        },

        // Medir performance de una función
        measurePerformance: (fn, name = 'Function') => {
            const start = performance.now();
            const result = fn();
            const end = performance.now();
            console.log(`⏱️ ${name} tomó ${(end - start).toFixed(2)}ms`);
            return result;
        }
    };

    // Utilidades de game development
    static game = {
        // Crear spawn point aleatorio en círculo
        randomSpawnInCircle: (center, radius) => {
            const angle = Math.random() * Math.PI * 2;
            const distance = Math.random() * radius;
            
            return new THREE.Vector3(
                center.x + Math.cos(angle) * distance,
                center.y,
                center.z + Math.sin(angle) * distance
            );
        },

        // Verificar si un punto está dentro de un área
        isPointInArea: (point, area) => {
            return point.x >= area.min.x && point.x <= area.max.x &&
                   point.z >= area.min.z && point.z <= area.max.z;
        },

        // Calcular dirección hacia un objetivo
        directionTo: (from, to) => {
            return new THREE.Vector3()
                .subVectors(to, from)
                .normalize();
        },

        // Calcular distancia entre dos objetos
        distanceBetween: (obj1, obj2) => {
            return obj1.position.distanceTo(obj2.position);
        }
    };
}

// Exportar funciones individuales para uso conveniente
export const {
    math,
    three,
    dom,
    color,
    time,
    array,
    debug,
    game
} = Helpers;

// Exportar como default también
export default Helpers;