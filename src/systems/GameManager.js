// 📁 src/systems/GameManager.js
export class GameManager {
    constructor() {
        this.score = 0;
        this.lives = 3;
        this.level = 1;
        this.isPaused = false;
        this.isGameOver = false;
        this.gameTime = 0;
        
        this.highScores = JSON.parse(localStorage.getItem('highScores') || '[]');
        this.settings = JSON.parse(localStorage.getItem('gameSettings') || '{}');
        
        this.eventListeners = new Map();
        
        console.log('🎯 GameManager inicializado');
    }

    // Sistema de puntuación
    addScore(points, reason = '') {
        if (this.isGameOver) return;
        
        this.score += points;
        this.triggerEvent('scoreChanged', { score: this.score, points, reason });
        
        // Verificar si se pasa de nivel
        const nextLevelThreshold = this.level * 1000;
        if (this.score >= nextLevelThreshold) {
            this.levelUp();
        }
        
        console.log(`⭐ +${points} puntos! Total: ${this.score}`, reason ? `(${reason})` : '');
    }

    levelUp() {
        this.level++;
        this.triggerEvent('levelUp', { level: this.level });
        console.log(`🎉 Nivel ${this.level} alcanzado!`);
    }

    // Sistema de vidas
    loseLife() {
        if (this.isGameOver) return;
        
        this.lives--;
        this.triggerEvent('lifeLost', { lives: this.lives });
        
        if (this.lives <= 0) {
            this.gameOver();
        } else {
            console.log(`💔 Vida perdida. Vidas restantes: ${this.lives}`);
        }
    }

    gainLife() {
        this.lives++;
        this.triggerEvent('lifeGained', { lives: this.lives });
        console.log(`❤️ Vida ganada. Vidas totales: ${this.lives}`);
    }

    // Control del juego
    pause() {
        if (this.isGameOver) return;
        
        this.isPaused = true;
        this.triggerEvent('gamePaused');
        console.log('⏸️ Juego pausado');
    }

    resume() {
        if (this.isGameOver) return;
        
        this.isPaused = false;
        this.triggerEvent('gameResumed');
        console.log('▶️ Juego reanudado');
    }

    togglePause() {
        if (this.isPaused) {
            this.resume();
        } else {
            this.pause();
        }
    }

    gameOver() {
        this.isGameOver = true;
        this.isPaused = true;
        
        // Guardar high score
        this.saveHighScore();
        
        this.triggerEvent('gameOver', { 
            score: this.score, 
            level: this.level,
            time: this.gameTime 
        });
        
        console.log(`💀 Game Over! Puntuación final: ${this.score}, Nivel: ${this.level}`);
    }

    restart() {
        this.score = 0;
        this.lives = 3;
        this.level = 1;
        this.isPaused = false;
        this.isGameOver = false;
        this.gameTime = 0;
        
        this.triggerEvent('gameRestarted');
        console.log('🔄 Juego reiniciado');
    }

    // Sistema de high scores
    saveHighScore() {
        const highScore = {
            score: this.score,
            level: this.level,
            time: this.gameTime,
            date: new Date().toISOString()
        };
        
        this.highScores.push(highScore);
        
        // Ordenar por puntuación y mantener solo top 10
        this.highScores.sort((a, b) => b.score - a.score);
        this.highScores = this.highScores.slice(0, 10);
        
        // Guardar en localStorage
        localStorage.setItem('highScores', JSON.stringify(this.highScores));
        
        console.log('🏆 High score guardado:', highScore);
    }

    getHighScores() {
        return [...this.highScores];
    }

    // Sistema de configuración
    saveSetting(key, value) {
        this.settings[key] = value;
        localStorage.setItem('gameSettings', JSON.stringify(this.settings));
        this.triggerEvent('settingChanged', { key, value });
    }

    getSetting(key, defaultValue = null) {
        return this.settings[key] !== undefined ? this.settings[key] : defaultValue;
    }

    // Sistema de eventos
    on(event, callback) {
        if (!this.eventListeners.has(event)) {
            this.eventListeners.set(event, new Set());
        }
        this.eventListeners.get(event).add(callback);
    }

    off(event, callback) {
        if (this.eventListeners.has(event)) {
            this.eventListeners.get(event).delete(callback);
        }
    }

    triggerEvent(event, data = {}) {
        if (this.eventListeners.has(event)) {
            this.eventListeners.get(event).forEach(callback => {
                try {
                    callback({ ...data, event });
                } catch (error) {
                    console.error(`Error en event listener para ${event}:`, error);
                }
            });
        }
    }

    // Actualización del juego
    update(deltaTime) {
        if (this.isPaused || this.isGameOver) return;
        
        this.gameTime += deltaTime;
        
        // Evento cada 10 segundos
        if (Math.floor(this.gameTime) % 10 === 0) {
            this.triggerEvent('timeUpdate', { time: this.gameTime });
        }
    }

    // UI y estado
    getGameState() {
        return {
            score: this.score,
            lives: this.lives,
            level: this.level,
            isPaused: this.isPaused,
            isGameOver: this.isGameOver,
            gameTime: this.gameTime,
            highScores: this.getHighScores()
        };
    }

    updateUI() {
        // Actualizar elementos de UI si existen
        const scoreElement = document.getElementById('score');
        const livesElement = document.getElementById('lives');
        const levelElement = document.getElementById('level');
        const timeElement = document.getElementById('game-time');

        if (scoreElement) scoreElement.textContent = this.score;
        if (livesElement) livesElement.textContent = this.lives;
        if (levelElement) levelElement.textContent = this.level;
        if (timeElement) {
            timeElement.textContent = Math.floor(this.gameTime) + 's';
        }

        // Mostrar/ocultar elementos según estado
        const pauseScreen = document.getElementById('pause-screen');
        const gameOverScreen = document.getElementById('game-over-screen');

        if (pauseScreen) {
            pauseScreen.style.display = this.isPaused && !this.isGameOver ? 'block' : 'none';
        }
        if (gameOverScreen) {
            gameOverScreen.style.display = this.isGameOver ? 'block' : 'none';
            
            if (this.isGameOver) {
                const finalScoreElement = document.getElementById('final-score');
                if (finalScoreElement) {
                    finalScoreElement.textContent = this.score;
                }
            }
        }
    }

    // Utilidades
    formatTime(seconds) {
        const mins = Math.floor(seconds / 60);
        const secs = Math.floor(seconds % 60);
        return `${mins}:${secs.toString().padStart(2, '0')}`;
    }

    // Debug
    debugAddResources() {
        this.addScore(1000, 'DEBUG');
        this.gainLife();
        this.levelUp();
        console.log('🔧 Recursos de debug agregados');
    }

    // Limpieza
    dispose() {
        this.eventListeners.clear();
    }
}