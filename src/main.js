// 📁 src/main.js
import { GameManager } from './systems/GameManager.js';

document.addEventListener('DOMContentLoaded', async () => {
    try {
        console.log('🚀 Iniciando aplicación Three.js...');

        // Verificar si estamos en modo gameplay
        if (GameManager.isGameplayMode()) {
            console.log('🎮 Modo Gameplay detectado');
            window.gameManager = await GameManager.initializeAsGameplay();
        } else {
            console.log('🏗️ Modo GameConstruct (editor)');
            const gameManager = new GameManager();
            await gameManager.initialize();
            window.gameManager = gameManager;
        }

    } catch (error) {
        console.error('❌ Error iniciando aplicación:', error);
        const loadingScreen = document.getElementById('loading-screen');
        if (loadingScreen) {
            loadingScreen.innerHTML = '<div style="color: #ff4444;">Error cargando la aplicación</div>';
        }
    }
});