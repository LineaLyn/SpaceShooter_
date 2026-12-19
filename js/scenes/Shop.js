class Shop extends Phaser.Scene {
    constructor() {
        super({ key: 'Shop' });
    }

    create() {
        SpriteFactory.createAll(this);
        this.data = SaveData.load();
        if (!this.data.shipUpgrades) {
            this.data.shipUpgrades = { beginner: 0, fighter: 0, destroyer: 0, elite: 0 };
        }

        this.add.text(400, 30, 'SHOP', {
            fontSize: '34px', fill: '#ffffff'
        }).setOrigin(0.5);

        this.coinsText = this.add.text(400, 62, 'Coins: ' + (this.data.coins || 0), {
            fontSize: '22px', fill: '#ffff00'
        }).setOrigin(0.5);

        // ===== GLOBAL UPGRADES (all ships) =====
        this.add.text(400, 88, 'GLOBAL UPGRADES', {
            fontSize: '16px', fill: '#aaaaaa'
        }).setOrigin(0.5);

        this.upgrades = [
            { id: 'health', name: 'HEALTH', desc: '+20 Max HP', price: 100, maxLevel: 10 },
            { id: 'damage', name: 'DAMAGE', desc: '+10% Bullet Damage', price: 150, maxLevel: 10 },
            { id: 'speed', name: 'SPEED', desc: '+5% Move Speed', price: 120, maxLevel: 10 },
            { id: 'firerate', name: 'FIRE RATE', desc: '+10% Fire Rate', price: 180, maxLevel: 10 }
        ];

        this.upgrades.forEach((item, index) => {
            let y = 118 + (index * 34);
            let level = this.data.upgrades[item.id] || 0;
            let priceTxt = level >= item.maxLevel ? 'MAX' : (item.price + 'c');

            this.add.text(90, y, item.name + ' Lv.' + level + ' - ' + item.desc + ' - ' + priceTxt, {
                fontSize: '16px', fill: '#ffffff'
            }).setOrigin(0, 0.5);

            let canAfford = (this.data.coins || 0) >= item.price && level < item.maxLevel;
            let btn = this.add.text(700, y, level >= item.maxLevel ? 'MAX' : 'BUY', {
                fontSize: '16px',
                fill: canAfford ? '#00ff00' : '#666666',
                backgroundColor: '#222222', padding: { x: 10, y: 5 }
            }).setOrigin(0.5).setInteractive({ useHandCursor: true });

            btn.on('pointerdown', () => this.buyGlobal(item.id));
        });

        // ===== SPACESHIPS (unique max weapon + trait) =====
        this.add.text(400, 262, 'SPACESHIPS - EACH HAS A UNIQUE MAX WEAPON + TRAIT', {
            fontSize: '16px', fill: '#aaaaaa'
        }).setOrigin(0.5);

        this.ships = [
            { id: 'beginner', name: 'Beginner Ship', price: 0, desc: 'HP 100  SPD 400  DMG x1.0  Fire x1.0', maxWeapon: 'Triple Shot', trait: 'MAGNET: pulls drops to you' },
            { id: 'fighter', name: 'Fighter Ship', price: 500, desc: 'HP 120  SPD 480  DMG x1.2  Fire x1.15', maxWeapon: 'Rapid Fire', trait: 'CRIT: 15% chance x2 damage' },
            { id: 'destroyer', name: 'Heavy Destroyer', price: 2000, desc: 'HP 180  SPD 400  DMG x1.4  Fire x0.9', maxWeapon: 'Laser Beam', trait: 'ARMOR: takes 15% less damage' },
            { id: 'elite', name: 'Elite Ship', price: 5000, desc: 'HP 250  SPD 460  DMG x1.8  Fire x1.3', maxWeapon: 'Plasma Cannon', trait: 'PIERCE+CRIT: shoots through enemies' }
        ];

        this.ships.forEach((ship, index) => {
            let y = 295 + (index * 52);
            let owned = this.data.ships && this.data.ships[ship.id];
            let selected = this.data.selectedShip === ship.id;

            let img = this.add.image(95, y, 'player-' + ship.id);
            img.setScale(0.85);
            if (selected) img.setTint(0x99ff99);
            if (!owned) img.setAlpha(0.6);

            let status = selected ? '[SELECTED]' : owned ? '[OWNED]' : '[' + ship.price + 'c]';
            let color = selected ? '#00ff00' : owned ? '#aaaaaa' : '#ffffff';

            this.add.text(145, y - 18, ship.name + ' ' + status + '  |  MAX: ' + ship.maxWeapon, {
                fontSize: '16px', fill: color
            });
            this.add.text(145, y - 1, ship.desc, {
                fontSize: '13px', fill: '#cccccc'
            });
            this.add.text(145, y + 15, ship.trait, {
                fontSize: '13px', fill: '#00ffff'
            });

            let label = selected ? 'SELECTED' : owned ? 'EQUIP' : 'BUY';
            let btnColor = selected ? '#666666' : '#ffff00';
            let btn = this.add.text(700, y, label, {
                fontSize: '16px', fill: btnColor, backgroundColor: '#222222', padding: { x: 9, y: 5 }
            }).setOrigin(0.5).setInteractive({ useHandCursor: true });

            btn.on('pointerdown', () => this.buyShip(ship.id));
        });

        // ===== SELECTED SHIP UPGRADE (unique per ship) =====
        let selId = this.data.selectedShip || 'beginner';
        let selName = 'Beginner Ship';
        let selTraitDesc = '';
        if (selId === 'fighter') { selName = 'Fighter Ship'; selTraitDesc = 'CRIT +5% per level'; }
        else if (selId === 'destroyer') { selName = 'Heavy Destroyer'; selTraitDesc = 'ARMOR +5% per level (max 40%)'; }
        else if (selId === 'elite') { selName = 'Elite Ship'; selTraitDesc = 'CRIT +3% per level. Lv4: pierce 2 enemies'; }
        else { selName = 'Beginner Ship'; selTraitDesc = 'Magnet bigger +25, luck +3% per level'; }

        let upLevel = this.data.shipUpgrades[selId] || 0;
        let prices = [300, 600, 900, 1200, 1500];
        let nextPrice = upLevel >= 5 ? null : prices[upLevel];
        let dots = '●'.repeat(upLevel) + '○'.repeat(5 - upLevel);

        this.add.text(400, 508, 'SELECTED SHIP UPGRADE: ' + selName + ' Lv.' + upLevel + ' ' + dots, {
            fontSize: '17px', fill: '#00ff00'
        }).setOrigin(0.5);

        this.add.text(400, 530, selTraitDesc + (nextPrice ? '  |  Next: ' + nextPrice + 'c' : '  |  MAX LEVEL'), {
            fontSize: '14px', fill: '#aaaaaa'
        }).setOrigin(0.5);

        let upBtnLabel = nextPrice ? 'UPGRADE SHIP' : 'MAX';
        let upBtnColor = nextPrice && (this.data.coins || 0) >= nextPrice ? '#00ff00' : '#666666';
        let upBtn = this.add.text(400, 555, upBtnLabel, {
            fontSize: '18px', fill: upBtnColor, backgroundColor: '#222222', padding: { x: 14, y: 7 }
        }).setOrigin(0.5).setInteractive({ useHandCursor: true });
        upBtn.on('pointerdown', () => this.buyShipUpgrade());

        let backBtn = this.add.text(400, 588, 'BACK (ESC)', {
            fontSize: '18px', fill: '#ffffff', backgroundColor: '#222222', padding: { x: 14, y: 6 }
        }).setOrigin(0.5).setInteractive({ useHandCursor: true });
        backBtn.on('pointerdown', () => {
            AudioManager.click();
            this.scene.start('Menu');
        });

        this.input.keyboard.on('keydown-ESC', () => {
            this.scene.start('Menu');
        });
    }

    buyGlobal(id) {
        let item = this.upgrades.find(u => u.id === id);
        let level = this.data.upgrades[id] || 0;
        if (level >= item.maxLevel) return;
        if ((this.data.coins || 0) < item.price) return;

        this.data.coins -= item.price;
        this.data.upgrades[id] = level + 1;
        SaveData.save(this.data);
        AudioManager.pickup();
        this.scene.restart();
    }

    buyShip(id) {
        let ship = this.ships.find(s => s.id === id);
        let owned = this.data.ships && this.data.ships[id];

        if (!owned) {
            if ((this.data.coins || 0) < ship.price) return;
            this.data.coins -= ship.price;
            if (!this.data.ships) this.data.ships = { beginner: true };
            this.data.ships[id] = true;
        }

        this.data.selectedShip = id;
        SaveData.save(this.data);
        AudioManager.pickup();
        this.scene.restart();
    }

    buyShipUpgrade() {
        let selId = this.data.selectedShip || 'beginner';
        if (!this.data.shipUpgrades) this.data.shipUpgrades = { beginner: 0, fighter: 0, destroyer: 0, elite: 0 };
        let level = this.data.shipUpgrades[selId] || 0;
        if (level >= 5) return;

        let prices = [300, 600, 900, 1200, 1500];
        let price = prices[level];
        if ((this.data.coins || 0) < price) return;

        this.data.coins -= price;
        this.data.shipUpgrades[selId] = level + 1;
        SaveData.save(this.data);
        AudioManager.pickup();
        this.scene.restart();
    }
}