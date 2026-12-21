class Boss {
    constructor(scene, x, y, difficulty) {
        this.scene = scene;
        this.difficulty = difficulty || 1;
        this.maxHealth = 600 + (this.difficulty * 250);
        this.health = this.maxHealth;
        this.phase = 1;
        this.lastAttackTime = 0;
        this.moveDir = 1;
        this.lastDodgeTime = 0;
        this.originalColor = 0xff0000;

        this.gameObject = scene.physics.add.sprite(x, y, 'boss');
        this.gameObject.setDepth(5);
        this.gameObject.body.setSize(160, 95);
        this.gameObject.body.setOffset(20, 17);
        this.gameObject.body.setCollideWorldBounds(true);

        this.bullets = [];
    }

    update(now, player) {
        if (!this.gameObject || !this.gameObject.active) return;
        if (!now) now = this.scene.time.now;

        const g = this.gameObject;

        if (isNaN(g.x) || isNaN(g.y)) {
            g.setPosition(400, 95);
            if (g.body) g.body.reset(400, 95);
        }

        if (this.health <= this.maxHealth * 0.33) {
            this.phase = 3;
        } else if (this.health <= this.maxHealth * 0.66) {
            this.phase = 2;
        } else {
            this.phase = 1;
        }

        if (this.phase === 1) {
            if (g.x <= 130) this.moveDir = 1;
            if (g.x >= 670) this.moveDir = -1;
            g.body.setVelocity(this.moveDir * 110, 0);
            if (Math.abs(g.y - 95) > 2) g.y = 95;
        }
        else if (this.phase === 2) {
            if (player && player.gameObject && player.gameObject.active) {
                this.scene.physics.moveToObject(g, player.gameObject, 75);
            } else {
                g.body.setVelocity(0, 0);
            }
            g.x = Phaser.Math.Clamp(g.x, 80, 720);
            g.y = Phaser.Math.Clamp(g.y, 70, 220);
        }
        else if (this.phase === 3) {
            if (now - this.lastDodgeTime > 550) {
                this.lastDodgeTime = now;
                g.body.setVelocity(
                    Phaser.Math.Between(-230, 230),
                    Phaser.Math.Between(-110, 110)
                );
            }
            g.x = Phaser.Math.Clamp(g.x, 80, 720);
            g.y = Phaser.Math.Clamp(g.y, 70, 260);
        }

        if (now - this.lastAttackTime > this.getAttackDelay()) {
            this.lastAttackTime = now;
            this.shootAttack(player);
        }

        for (let i = this.bullets.length - 1; i >= 0; i--) {
            let b = this.bullets[i];
            if (!b.active || b.y > 650 || b.y < -50 || b.x < -50 || b.x > 850) {
                if (b.active) b.destroy();
                this.bullets.splice(i, 1);
            }
        }
    }

    getAttackDelay() {
        if (this.phase === 1) return 1100;
        if (this.phase === 2) return 350;
        return 500;
    }

    shootAttack(player) {
        if (!this.gameObject || !this.gameObject.active) return;

        const startY = this.gameObject.y + 55;

        if (this.phase === 1) {
            [-1, 0, 1].forEach(dir => {
                let b = this.scene.physics.add.sprite(this.gameObject.x, startY, 'enemyBullet');
                b.setDepth(6);
                b.setVelocity(dir * 140, 320);
                this.bullets.push(b);
            });
        }
        else if (this.phase === 2) {
            let b = this.scene.physics.add.sprite(this.gameObject.x, startY, 'enemyBullet');
            b.setDepth(6);
            b.setVelocityY(480);
            this.bullets.push(b);
        }
        else if (this.phase === 3) {
            if (player && player.gameObject && player.gameObject.active) {
                let angle = Phaser.Math.Angle.Between(
                    this.gameObject.x, startY,
                    player.gameObject.x, player.gameObject.y
                );
                let b = this.scene.physics.add.sprite(this.gameObject.x, startY, 'enemyBullet');
                b.setDepth(6);
                b.setVelocity(Math.cos(angle) * 380, Math.sin(angle) * 380);
                this.bullets.push(b);
            }
        }
    }

    takeHit(damage) {
        this.health -= damage;
        if (this.health > 0) {
            this.gameObject.setTintFill(0xffffff);
            this.scene.time.delayedCall(120, () => {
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
        this.bullets.forEach(b => { if (b.active) b.destroy(); });
        this.bullets = [];
    }
}