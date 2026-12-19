class PowerUp {
    constructor(scene, x, y) {
        this.scene = scene;

        const types = ['HEALTH', 'SHIELD', 'SPEED', 'BOMB', 'DAMAGE'];
        this.type = types[Math.floor(Math.random() * types.length)];

        const colors = {
            HEALTH: 0x00ff00,
            SHIELD: 0x00aaff,
            SPEED: 0xffff00,
            BOMB: 0xff0000,
            DAMAGE: 0xffaa00
        };
        this.color = colors[this.type];

        this.gameObject = scene.physics.add.sprite(x, y, 'powerup');
        this.gameObject.setDepth(4);
        this.gameObject.setTint(this.color);
        this.gameObject.body.setVelocityY(120);
        this.gameObject.setAngularVelocity(80);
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