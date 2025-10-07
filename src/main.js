// 📁 src/main.js
import { Game } from './game/Game.js';
import { GameManager } from './systems/GameManager.js';

document.addEventListener('DOMContentLoaded', async () => {
    try {
        console.log('🚀 Iniciando aplicación Three.js...');
        
        const gameManager = new GameManager();
        await gameManager.initialize();
        
        console.log('✅ Aplicación lista!');
        
    } catch (error) {
        console.error('❌ Error iniciando aplicación:', error);
        const loadingScreen = document.getElementById('loading-screen');
        if (loadingScreen) {
            loadingScreen.innerHTML = '<div style="color: #ff4444;">Error cargando la aplicación</div>';
        }
    }
});