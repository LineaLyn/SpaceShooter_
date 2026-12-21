class WeaponDrop {
    constructor(scene, x, y) {
        this.scene = scene;

        let currentLevel = 0;
        let maxLevel = 5;
        if (scene.player) {
            currentLevel = scene.player.weaponLevel;
            maxLevel = scene.player.maxWeaponLevel || 5;
        }

        // Next drop is only ONE small upgrade, capped at this ship's max weapon
        this.nextLevel = Math.min(currentLevel + 1, maxLevel);

        this.names = {
            1: 'DOUBLE SHOT',
            2: 'TRIPLE SHOT',
            3: 'RAPID FIRE',
            4: 'LASER BEAM',
            5: 'PLASMA CANNON'
        };

        const colors = {
            1: 0xffff00,
            2: 0x00ffff,
            3: 0xff00ff,
            4: 0xffaa00,
            5: 0xff3333
        };

        this.gameObject = scene.physics.add.sprite(x, y, 'drop-weapon');
        this.gameObject.setDepth(4);
        this.gameObject.setTint(colors[this.nextLevel]);
        this.gameObject.body.setVelocityY(120);
        this.gameObject.setAngularVelocity(120);
    }

    update() {
        if (!this.gameObject || !this.gameObject.active) return;
        if (this.gameObject.y > 620) {
            this.gameObject.destroy();
        }
    }

    destroy() {
        if (this.gameObject && this.gameObject.active) {
            this.gameObject.destroy();
        }
    }
}