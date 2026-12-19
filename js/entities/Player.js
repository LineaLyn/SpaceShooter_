class Player {
    constructor(scene, x, y) {
        this.scene = scene;
        let data = SaveData.load();

        this.shipId = data.selectedShip || 'beginner';

        // ===== UNIQUE SHIP DEFINITIONS =====
        // maxWeapon: highest weapon level this ship can reach
        // trait: this ship's special ability
        this.shipDef = {
            beginner: {
                name: 'Beginner Ship', health: 100, speed: 400,
                damageMult: 1.0, fireRateMult: 1.0, maxWeapon: 2,
                trait: 'MAGNET', bulletTint: 0xffffff
            },
            fighter: {
                name: 'Fighter Ship', health: 120, speed: 480,
                damageMult: 1.2, fireRateMult: 1.15, maxWeapon: 3,
                trait: 'CRIT', bulletTint: 0x66ccff
            },
            destroyer: {
                name: 'Heavy Destroyer', health: 180, speed: 400,
                damageMult: 1.4, fireRateMult: 0.9, maxWeapon: 4,
                trait: 'ARMOR', bulletTint: 0xffaa33
            },
            elite: {
                name: 'Elite Ship', health: 250, speed: 460,
                damageMult: 1.8, fireRateMult: 1.3, maxWeapon: 5,
                trait: 'PIERCE+CRIT', bulletTint: 0xff66ff
            }
        }[this.shipId] || {
            name: 'Beginner Ship', health: 100, speed: 400,
            damageMult: 1.0, fireRateMult: 1.0, maxWeapon: 2,
            trait: 'MAGNET', bulletTint: 0xffffff
        };

        this.maxWeaponLevel = this.shipDef.maxWeapon;
        this.trait = this.shipDef.trait;
        this.bulletTint = this.shipDef.bulletTint;

        // Ship-specific upgrade level (bought in Shop, 0 to 5)
        if (!data.shipUpgrades) data.shipUpgrades = {};
        this.shipUpgradeLevel = data.shipUpgrades[this.shipId] || 0;
        let up = this.shipUpgradeLevel;

        // ===== TRAIT VALUES (base + upgrade bonus) =====
        this.magnetRadius = 0;   // Beginner: pulls drops/power-ups
        this.luckBonus = 0;      // Beginner: extra drop chance
        this.critChance = 0;     // Fighter/Elite: chance for x2 damage
        this.armor = 0;          // Destroyer: damage reduction 0..0.4
        this.pierceCount = 0;    // Elite: bullets pass through extra enemies

        if (this.shipId === 'beginner') {
            this.magnetRadius = 90 + (up * 25);
            this.luckBonus = up * 0.03;
        } else if (this.shipId === 'fighter') {
            this.critChance = 0.15 + (up * 0.05);
        } else if (this.shipId === 'destroyer') {
            this.armor = Math.min(0.4, 0.15 + (up * 0.05));
        } else if (this.shipId === 'elite') {
            this.critChance = 0.20 + (up * 0.03);
            this.pierceCount = up >= 4 ? 2 : 1;
        }

        // ===== GLOBAL UPGRADES FROM SHOP =====
        let healthUp = data.upgrades.health || 0;
        let speedUp = data.upgrades.speed || 0;
        let damageUp = data.upgrades.damage || 0;
        let fireUp = data.upgrades.firerate || 0;

        this.maxHealth = this.shipDef.health + (healthUp * 20);
        this.health = this.maxHealth;
        this.baseSpeed = this.shipDef.speed * (1 + (speedUp * 0.05));
        this.baseDamage = 1 * (1 + (damageUp * 0.1)) * this.shipDef.damageMult;
        this.fireRateBonus = fireUp * 0.1;
        this.fireRateMult = this.shipDef.fireRateMult;

        this.invulnerable = false;
        this.shield = false;
        this.weaponLevel = 0;
        this.weaponNames = ['BASIC', 'DOUBLE SHOT', 'TRIPLE SHOT', 'RAPID FIRE', 'LASER BEAM', 'PLASMA CANNON'];
        this.speedBoost = false;
        this.damageBoost = false;

        let tex = 'player-' + this.shipId;
        this.gameObject = scene.physics.add.sprite(x, y, tex);
        this.gameObject.setDepth(8);
        this.gameObject.setScale(0.85);
        this.gameObject.body.setSize(36, 36);
        this.gameObject.body.setOffset(14, 14);
        this.gameObject.body.setCollideWorldBounds(true);
    }

    restoreTint() {
        if (!this.gameObject || !this.gameObject.active) return;
        if (this.shield) {
            this.gameObject.setTint(0x66ccff);
        } else {
            this.gameObject.clearTint();
        }
    }

    showText(text, color) {
        let t = this.scene.add.text(this.gameObject.x, this.gameObject.y - 40, text, {
            fontSize: '20px', fill: color
        }).setOrigin(0.5).setDepth(20);

        this.scene.tweens.add({
            targets: t,
            y: t.y - 30,
            alpha: 0,
            delay: 500,
            duration: 1500,
            onComplete: () => t.destroy()
        });
        return t;
    }

    updateWeaponUI() {
        if (this.scene.weaponText) {
            this.scene.weaponText.setText('WEAPON: ' + this.weaponNames[this.weaponLevel]);
        }
    }

    upgradeWeapon(nextLevel) {
        let target = Math.min(nextLevel, this.maxWeaponLevel);
        if (this.weaponLevel >= target) return false;
        this.weaponLevel = target;

        if (this.weaponLevel >= 5) {
            let d = SaveData.load();
            d.hasPlasma = true;
            SaveData.save(d);
        }

        this.showText(this.weaponNames[this.weaponLevel], '#ffff00');
        this.updateWeaponUI();
        this.gameObject.setTintFill(0xffff00);
        this.scene.time.delayedCall(200, () => this.restoreTint());
        return true;
    }

    downgradeWeapon() {
        if (this.weaponLevel > 0) {
            this.weaponLevel--;
            this.updateWeaponUI();
            this.showText('WEAPON DOWN!', '#ff3333');
        }
    }

    update() {
        const pointer = this.scene.input.activePointer;
        let speed = this.baseSpeed;
        if (this.speedBoost) speed = this.baseSpeed * 1.6;
        this.scene.physics.moveToObject(this.gameObject, pointer, speed);

        if (Phaser.Math.Distance.Between(this.gameObject.x, this.gameObject.y, pointer.x, pointer.y) < 20) {
            this.gameObject.body.setVelocity(0, 0);
        }

        // Ship banking/tilt when moving sideways (visual polish)
        if (this.gameObject.body) {
            let vx = this.gameObject.body.velocity.x;
            this.gameObject.setAngle(Phaser.Math.Clamp(vx * 0.045, -18, 18));
        }
    }

    takeDamage(amount) {
        if (this.invulnerable || this.shield) {
            if (this.shield) {
                this.shield = false;
                this.restoreTint();
                this.showText('SHIELD BLOCKED', '#00ffff');
            }
            return false;
        }

        // Destroyer/Elite armor trait: reduce incoming damage
        let finalAmount = amount;
        if (this.armor > 0) {
            finalAmount = Math.max(1, Math.round(amount * (1 - this.armor)));
        }

        this.health -= finalAmount;
        if (this.health < 0) this.health = 0;
        this.downgradeWeapon();

        this.invulnerable = true;
        this.gameObject.setTintFill(0xff3333);

        this.scene.time.delayedCall(1000, () => {
            this.invulnerable = false;
            this.restoreTint();
        });
        return true;
    }

    applyPowerUp(type) {
        if (type === 'HEALTH') {
            this.health = Math.min(this.health + 40, this.maxHealth);
            this.showText('+40 HEALTH', '#00ff00');
        } else if (type === 'SHIELD') {
            this.shield = true;
            this.gameObject.setTint(0x66ccff);
            this.showText('SHIELD ACTIVE', '#00aaff');
            this.scene.time.delayedCall(10000, () => {
                this.shield = false;
                this.restoreTint();
            });
        } else if (type === 'SPEED') {
            this.speedBoost = true;
            this.showText('SPEED BOOST', '#ffff00');
            this.scene.time.delayedCall(8000, () => { this.speedBoost = false; });
        } else if (type === 'DAMAGE') {
            this.damageBoost = true;
            this.showText('DAMAGE BOOST', '#ffaa00');
            this.scene.time.delayedCall(8000, () => { this.damageBoost = false; });
        }
    }
}