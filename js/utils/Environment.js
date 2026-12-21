class Environment {
    static THEMES = [
        { name: 'Futuristic Cyberpunk City', bg: 0x12002b, accent: 0xff00ff, particle: 0x00ffff, particleSpeed: 90, particleDir: 1, decor: 'buildings' },
        { name: 'Abandoned Industrial Facility', bg: 0x1a1a1a, accent: 0xff8800, particle: 0xaaaaaa, particleSpeed: 60, particleDir: 1, decor: 'pipes' },
        { name: 'Alien Jungle', bg: 0x062b12, accent: 0x00ff66, particle: 0x66ff99, particleSpeed: 55, particleDir: 1, decor: 'trees' },
        { name: 'Underwater Research Base', bg: 0x00263b, accent: 0x00aaff, particle: 0x99ddff, particleSpeed: 70, particleDir: -1, decor: 'bubbles' },
        { name: 'Volcanic Planet', bg: 0x2b0a00, accent: 0xff4400, particle: 0xffaa00, particleSpeed: 110, particleDir: -1, decor: 'rocks' },
        { name: 'Frozen Arctic Battlefield', bg: 0x0a1e35, accent: 0x99ddff, particle: 0xffffff, particleSpeed: 65, particleDir: 1, decor: 'ice' },
        { name: 'Digital Neon Grid', bg: 0x050510, accent: 0x00ffff, particle: 0xff00ff, particleSpeed: 140, particleDir: 1, decor: 'grid' },
        { name: 'Desert Wasteland', bg: 0x2b1d00, accent: 0xffcc66, particle: 0xffdd99, particleSpeed: 100, particleDir: 1, decor: 'dunes' },
        { name: 'Mechanical Factory', bg: 0x111111, accent: 0xffaa00, particle: 0xcccccc, particleSpeed: 80, particleDir: 1, decor: 'gears' },
        { name: 'Alien Civilization', bg: 0x1b0033, accent: 0xcc66ff, particle: 0xdd99ff, particleSpeed: 75, particleDir: -1, decor: 'crystals' },
        { name: 'Space Station Interior', bg: 0x0d0d1a, accent: 0x6699ff, particle: 0xaaccff, particleSpeed: 50, particleDir: 1, decor: 'panels' },
        { name: 'Fantasy Energy Dimension', bg: 0x220033, accent: 0xff66cc, particle: 0xffccff, particleSpeed: 85, particleDir: -1, decor: 'orbs' }
    ];

    constructor(scene) {
        this.scene = scene;
        this.themeIndex = Phaser.Math.Between(0, Environment.THEMES.length - 1);
        this.theme = Environment.THEMES[this.themeIndex];
        this.particles = [];

        this.bgGraphics = scene.add.graphics().setDepth(-10);
        this.decorGraphics = scene.add.graphics().setDepth(-9);

        this.drawBackground();
        this.createParticles();
    }

    randomThemeIndex() {
        let idx = this.themeIndex;
        while (idx === this.themeIndex) {
            idx = Phaser.Math.Between(0, Environment.THEMES.length - 1);
        }
        return idx;
    }

    setTheme(index) {
        this.themeIndex = index;
        this.theme = Environment.THEMES[index];
        this.drawBackground();
        this.recolorParticles();
    }

    drawBackground() {
        let g = this.bgGraphics;
        g.clear();
        g.fillStyle(this.theme.bg, 1);
        g.fillRect(0, 0, 800, 600);
        this.drawDecor();
    }

    drawDecor() {
        let g = this.decorGraphics;
        let c = this.theme.accent;
        g.clear();

        if (this.theme.decor === 'buildings') {
            g.fillStyle(c, 0.18);
            for (let x = 0; x < 800; x += 65) {
                let h = 70 + ((x * 37) % 110);
                g.fillRect(x, 600 - h, 52, h);
            }
        }
        else if (this.theme.decor === 'grid') {
            g.lineStyle(1, c, 0.22);
            for (let x = 0; x <= 800; x += 50) g.lineBetween(x, 0, x, 600);
            for (let y = 0; y <= 600; y += 50) g.lineBetween(0, y, 800, y);
        }
        else if (this.theme.decor === 'trees') {
            g.fillStyle(c, 0.22);
            for (let x = 20; x < 800; x += 80) {
                g.fillTriangle(x, 600, x + 35, 600, x + 17, 500);
                g.fillTriangle(x - 8, 565, x + 43, 565, x + 17, 475);
            }
        }
        else if (this.theme.decor === 'crystals') {
            g.fillStyle(c, 0.25);
            for (let x = 15; x < 800; x += 95) {
                g.fillTriangle(x, 600, x + 45, 600, x + 22, 505);
                g.fillTriangle(x + 25, 600, x + 65, 600, x + 45, 535);
            }
        }
        else if (this.theme.decor === 'ice' || this.theme.decor === 'rocks' || this.theme.decor === 'dunes') {
            g.fillStyle(c, 0.2);
            for (let x = 0; x < 800; x += 90) {
                g.fillTriangle(x, 600, x + 110, 600, x + 45, 545);
            }
        }
        else if (this.theme.decor === 'panels' || this.theme.decor === 'pipes' || this.theme.decor === 'gears') {
            g.lineStyle(3, c, 0.18);
            for (let x = 60; x < 800; x += 160) {
                g.strokeCircle(x, 90, 26);
                g.strokeCircle(x + 40, 520, 34);
            }
            g.beginPath();
            g.moveTo(0, 300); g.lineTo(800, 300);
            g.strokePath();
        }
        else {
            g.fillStyle(c, 0.16);
            for (let x = 40; x < 800; x += 130) {
                g.fillCircle(x, 540, 30);
                g.fillCircle(x + 55, 80, 18);
            }
        }
    }

    createParticles() {
        for (let i = 0; i < 38; i++) {
            let x = Phaser.Math.Between(0, 800);
            let y = Phaser.Math.Between(0, 600);
            let r = Phaser.Math.Between(2, 5);
            let p = this.scene.add.circle(x, y, r, this.theme.particle, 0.75).setDepth(-5);
            this.particles.push(p);
        }
    }

    recolorParticles() {
        this.particles.forEach(p => {
            if (p && p.active) p.setFillStyle(this.theme.particle);
        });
    }

    update(deltaMs) {
        let move = this.theme.particleSpeed * this.theme.particleDir * (deltaMs / 1000);

        this.particles.forEach(p => {
            if (!p || !p.active) return;
            p.y += move;
            if (p.y > 615) p.y = -15;
            if (p.y < -15) p.y = 615;
        });
    }

    destroy() {
        if (this.bgGraphics) this.bgGraphics.destroy();
        if (this.decorGraphics) this.decorGraphics.destroy();
        this.particles.forEach(p => { if (p && p.active) p.destroy(); });
        this.particles = [];
    }
}