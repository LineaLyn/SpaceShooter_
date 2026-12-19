class SpriteFactory {
    static make(scene, key, w, h, drawFn) {
        if (scene.textures.exists(key)) return;
        let g = scene.add.graphics();
        drawFn(g);
        g.generateTexture(key, w, h);
        g.destroy();
    }

    static createAll(scene) {
        // Player ships (different colors per ship type)
        SpriteFactory.make(scene, 'player-beginner', 64, 64, (g) => SpriteFactory.drawPlayer(g, 0x00cc44, 0x00ff66));
        SpriteFactory.make(scene, 'player-fighter', 64, 64, (g) => SpriteFactory.drawPlayer(g, 0x0066cc, 0x00aaff));
        SpriteFactory.make(scene, 'player-destroyer', 64, 64, (g) => SpriteFactory.drawPlayer(g, 0xcc7700, 0xffaa00));
        SpriteFactory.make(scene, 'player-elite', 64, 64, (g) => SpriteFactory.drawPlayer(g, 0xaa00cc, 0xff00ff));

        // Enemy ships (pointing down)
        SpriteFactory.make(scene, 'enemy-0', 48, 48, (g) => SpriteFactory.drawEnemy(g, 0xff0000, 0x880000));
        SpriteFactory.make(scene, 'enemy-1', 48, 48, (g) => SpriteFactory.drawEnemy(g, 0xff8800, 0x884400));
        SpriteFactory.make(scene, 'enemy-2', 48, 48, (g) => SpriteFactory.drawEnemy(g, 0xff00ff, 0x880088));
        SpriteFactory.make(scene, 'enemy-3', 48, 48, (g) => SpriteFactory.drawEnemy(g, 0xaa00ff, 0x550088));
        SpriteFactory.make(scene, 'enemy-4', 48, 48, (g) => SpriteFactory.drawEnemy(g, 0xff2222, 0x550000));

        // Boss (big ship pointing down)
        SpriteFactory.make(scene, 'boss', 200, 130, (g) => SpriteFactory.drawBoss(g));

        // Bullets
        SpriteFactory.make(scene, 'bullet', 10, 22, (g) => {
            g.fillStyle(0xffff00, 1);
            g.fillEllipse(5, 11, 9, 21);
            g.fillStyle(0xffffff, 1);
            g.fillEllipse(5, 9, 4, 12);
        });

        SpriteFactory.make(scene, 'enemyBullet', 16, 16, (g) => {
            g.fillStyle(0xff0000, 1);
            g.fillCircle(8, 8, 7);
            g.fillStyle(0xffffff, 1);
            g.fillCircle(8, 8, 3);
        });

        // Weapon drop (diamond, will be tinted by level color)
        SpriteFactory.make(scene, 'drop-weapon', 32, 32, (g) => {
            g.fillStyle(0xffffff, 1);
            g.fillTriangle(16, 2, 30, 16, 16, 30);
            g.fillTriangle(16, 2, 2, 16, 16, 30);
            g.fillStyle(0x333333, 1);
            g.fillCircle(16, 16, 6);
        });

        // Power-up (circle with plus, tinted by type color)
        SpriteFactory.make(scene, 'powerup', 32, 32, (g) => {
            g.fillStyle(0xffffff, 1);
            g.fillCircle(16, 16, 14);
            g.fillStyle(0x333333, 1);
            g.fillRect(13, 7, 6, 18);
            g.fillRect(7, 13, 18, 6);
        });

        // Soft particle dot (explosions / engine trail)
        SpriteFactory.make(scene, 'particle', 16, 16, (g) => {
            g.fillStyle(0xffffff, 0.9);
            g.fillCircle(8, 8, 7);
        });
    }

    static drawPlayer(g, main, accent) {
        // Engine flame
        g.fillStyle(0xff8800, 1);
        g.fillTriangle(27, 56, 37, 56, 32, 63);
        // Wings
        g.fillStyle(accent, 1);
        g.fillTriangle(32, 10, 8, 54, 56, 54);
        // Cannons
        g.fillStyle(0x333333, 1);
        g.fillRect(5, 46, 7, 11);
        g.fillRect(52, 46, 7, 11);
        // Body
        g.fillStyle(main, 1);
        g.fillTriangle(32, 2, 19, 58, 45, 58);
        // Cockpit
        g.fillStyle(0xffffff, 1);
        g.fillCircle(32, 28, 6);
        g.fillStyle(accent, 1);
        g.fillCircle(32, 28, 3);
    }

    static drawEnemy(g, main, dark) {
        // Wings
        g.fillStyle(dark, 1);
        g.fillTriangle(24, 40, 4, 8, 44, 8);
        // Cannons
        g.fillStyle(0x222222, 1);
        g.fillRect(6, 4, 6, 8);
        g.fillRect(36, 4, 6, 8);
        // Body (nose pointing down)
        g.fillStyle(main, 1);
        g.fillTriangle(24, 46, 14, 4, 34, 4);
        // Cockpit
        g.fillStyle(0xffffff, 1);
        g.fillCircle(24, 20, 5);
        g.fillStyle(dark, 1);
        g.fillCircle(24, 20, 2);
    }

    static drawBoss(g) {
        // Side wings
        g.fillStyle(0x880000, 1);
        g.fillTriangle(100, 40, 5, 58, 38, 98);
        g.fillTriangle(100, 40, 195, 58, 162, 98);
        // Top bar
        g.fillStyle(0x333333, 1);
        g.fillRect(42, 6, 116, 18);
        // Main hull
        g.fillStyle(0xff0000, 1);
        g.fillTriangle(100, 125, 52, 16, 148, 16);
        // Cannons
        g.fillStyle(0x222222, 1);
        g.fillRect(28, 68, 16, 36);
        g.fillRect(156, 68, 16, 36);
        g.fillRect(92, 98, 16, 28);
        // Armour plates
        g.fillStyle(0xaa0000, 1);
        g.fillRect(62, 30, 76, 12);
        g.fillRect(78, 86, 44, 10);
        // Core
        g.fillStyle(0xffff00, 1);
        g.fillCircle(100, 62, 20);
        g.fillStyle(0xff6600, 1);
        g.fillCircle(100, 62, 11);
        g.fillStyle(0xffffff, 1);
        g.fillCircle(100, 62, 5);
    }
}