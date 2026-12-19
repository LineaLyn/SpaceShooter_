class Enemy {
    constructor(scene, x, y) {
        this.scene = scene;

        // 0 = Straight, 1 = Sine wave, 2 = Zigzag, 3 = Chase player, 4 = Fast dive
        this.pattern = Phaser.Math.Between(0, 4);
        this.startX = x;
        this.startTime = scene.time.now;
        this.phase = Math.random() * Math.PI * 2;
        this.zigzagDir = Math.random() < 0.5 ? -1 : 1;
        this.lastZigzagTime = 0;

        const settings = [
            { color: 0xff0000, speed: 180, health: 1 },
            { color: 0xff8800, speed: 165, health: 1 },
            { color: 0xff00ff, speed: 200, health: 2 },
            { color: 0xaa00ff, speed: 175, health: 3 },
            { color: 0xff2222, speed: 320, health: 2 }
        ];

        const s = settings[this.pattern];
        this.originalColor = s.color;
        this.speed = s.speed;
        this.health = s.health;

        this.gameObject = scene.physics.add.sprite(x, y, 'enemy-' + this.pattern);
        this.gameObject.setDepth(5);
        if (this.pattern === 4) this.gameObject.setScale(0.8);
        this.gameObject.body.setSize(26, 26);
        this.gameObject.body.setOffset(11, 11);
        this.gameObject.body.setVelocityY(s.speed);

        if (this.pattern === 4) {
            this.gameObject.body.setVelocityX(Phaser.Math.Between(-60, 60));
        }
    }

    update(now) {
        if (!this.gameObject || !this.gameObject.active) return;
        if (!now) now = this.scene.time.now;

        const g = this.gameObject;

        if (this.pattern === 0) {
            g.body.setVelocity(0, this.speed);
        }
        else if (this.pattern === 1) {
            let elapsed = (now - this.startTime) / 1000;
            let newX = this.startX + Math.sin(elapsed * 3 + this.phase) * 90;
            newX = Phaser.Math.Clamp(newX, 20, 780);
            g.x = newX;
            g.body.setVelocityY(this.speed);
        }
        else if (this.pattern === 2) {
            if (now - this.lastZigzagTime > 700) {
                this.lastZigzagTime = now;
                this.zigzagDir = Math.random() < 0.5 ? -1 : 1;
                if (g.x < 60) this.zigzagDir = 1;
                if (g.x > 740) this.zigzagDir = -1;
            }
            g.body.setVelocity(this.zigzagDir * 160, this.speed);
        }
        else if (this.pattern === 3) {
            let player = this.scene.player;
            let vx = 0;
            if (player && player.gameObject && player.gameObject.active) {
                vx = Phaser.Math.Clamp((player.gameObject.x - g.x) * 1.6, -150, 150);
            }
            g.body.setVelocity(vx, this.speed);
        }
        else if (this.pattern === 4) {
            g.body.setVelocityY(this.speed);
        }

        if (g.y > 620) {
            g.destroy();
        }
    }

    takeHit(damage) {
        this.health -= damage;
        if (this.health > 0) {
            this.gameObject.setTintFill(0xffffff);
            this.scene.time.delayedCall(90, () => {
                if (this.gameObject && this.gameObject.active) {
                    this.gameObject.clearTint();
                }
            });
            return false;
        }
        return true;
    }

    destroy() {
        if (this.gameObject && this.gameObject.active) {
            this.gameObject.destroy();
        }
    }

    getDropType() {
        const rand = Math.random();
        if (rand < 0.16) return 'WEAPON';
        if (rand < 0.26) return 'POWERUP';
        return null;
    }
}