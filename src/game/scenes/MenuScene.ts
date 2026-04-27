import * as Phaser from 'phaser'

export class MenuScene extends Phaser.Scene {
  private starLayers: { g: Phaser.GameObjects.Graphics; speed: number; stars: {x:number;y:number;r:number;a:number}[] }[] = []
  private nebula!: Phaser.GameObjects.Graphics
  private planet!: Phaser.GameObjects.Graphics
  private shipPreview!: Phaser.GameObjects.Graphics
  private frame = 0

  constructor() { super({ key: 'MenuScene' }) }

  create() {
    const W = this.scale.width
    const H = this.scale.height

    // Nebula background
    this.nebula = this.add.graphics().setDepth(0)
    this.drawNebula()

    // Parallax star layers
    for (const speed of [0.15, 0.35, 0.65]) {
      const g = this.add.graphics().setDepth(1)
      const stars = Array.from({ length: speed > 0.5 ? 60 : 40 }, () => ({
        x: Phaser.Math.Between(0, W),
        y: Phaser.Math.Between(0, H),
        r: speed > 0.5 ? Math.random() * 1.5 + 0.5 : Math.random() * 0.8 + 0.2,
        a: Math.random() * 0.7 + 0.3,
      }))
      this.starLayers.push({ g, speed, stars })
    }

    // Distant planet
    this.planet = this.add.graphics().setDepth(1)
    this.drawPlanet()

    // Ship preview (animated)
    this.shipPreview = this.add.graphics().setDepth(5)
    this.shipPreview.setPosition(W / 2, H * 0.52)

    // Title
    const title = this.add.text(W / 2, H * 0.22, 'VOID DRIFT', {
      fontFamily: '"Share Tech Mono", monospace',
      fontSize: '42px',
      color: '#00ffe7',
      stroke: '#003333',
      strokeThickness: 2,
    }).setOrigin(0.5).setDepth(10)

    // Subtitle
    this.add.text(W / 2, H * 0.31, 'SURVIVE THE ASTEROID FIELD', {
  fontFamily: '"Share Tech Mono", monospace',
  fontSize: '11px',
  color: '#00ffe7',
}).setOrigin(0.5).setDepth(10).setAlpha(0.5)

    // Glowing title pulse
    this.tweens.add({
      targets: title,
      alpha: 0.75,
      duration: 1800,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.InOut',
    })

    // Instructions
    const instructions = [
      'MOVE MOUSE  —  PILOT SHIP',
      'CLICK        —  FIRE WEAPONS',
      '◆ PICKUP     —  RESTORE SHIELD',
      '▲ PICKUP     —  UPGRADE WEAPON',
    ]
    instructions.forEach((line, i) => {
      this.add.text(W / 2, H * 0.67 + i * 22, line, {
        fontFamily: '"Share Tech Mono", monospace',
        fontSize: '11px',
        color: '#00ffe7',
      }).setOrigin(0.5).setAlpha(0.45).setDepth(10)
    })

    // Launch button
    const btn = this.add.text(W / 2, H * 0.85, '[ LAUNCH ]', {
      fontFamily: '"Share Tech Mono", monospace',
      fontSize: '20px',
      color: '#00ffe7',
    }).setOrigin(0.5).setDepth(10).setInteractive({ useHandCursor: true })

    btn.on('pointerover', () => btn.setColor('#ffffff').setAlpha(1))
    btn.on('pointerout', () => btn.setColor('#00ffe7').setAlpha(1))
    btn.on('pointerdown', () => {
      this.cameras.main.fadeOut(400, 0, 0, 8)
      this.time.delayedCall(400, () => this.scene.start('GameScene'))
    })

    this.tweens.add({ targets: btn, alpha: 0.5, duration: 900, yoyo: true, repeat: -1 })

    // Version tag
    this.add.text(W - 8, H - 8, 'v1.0', {
      fontFamily: 'monospace', fontSize: '10px', color: '#00ffe7',
    }).setOrigin(1, 1).setAlpha(0.2).setDepth(10)

    this.cameras.main.fadeIn(600, 0, 0, 8)
  }

  update() {
    const W = this.scale.width
    const H = this.scale.height
    this.frame++

    // Scroll star layers
    this.starLayers.forEach(({ g, speed, stars }) => {
      g.clear()
      stars.forEach(s => {
        s.y += speed
        if (s.y > H) { s.y = 0; s.x = Phaser.Math.Between(0, W) }
        g.fillStyle(0xffffff, s.a)
        g.fillCircle(s.x, s.y, s.r)
      })
    })

    // Animated ship preview
    this.shipPreview.clear()
    const hover = Math.sin(this.frame * 0.03) * 6
    const glow = 0.1 + Math.sin(this.frame * 0.05) * 0.07

    // Engine trail
    for (let i = 0; i < 8; i++) {
      const a = (1 - i / 8) * 0.35
      const r = (1 - i / 8) * 6
      this.shipPreview.fillStyle(0x00ffe7, a)
      this.shipPreview.fillCircle(0, 12 + i * 4 + hover, r)
    }

    this.shipPreview.y = this.scale.height * 0.52 + hover

    // Engine glow
    this.shipPreview.fillStyle(0x00ffe7, glow)
    this.shipPreview.fillCircle(0, 10, 22)

    // Ship body
    this.shipPreview.lineStyle(2, 0x00ffe7, 1)
    this.shipPreview.strokeTriangle(0, -20, 16, 14, -16, 14)
    this.shipPreview.fillStyle(0x00ffe7, 0.15)
    this.shipPreview.fillTriangle(0, -20, 16, 14, -16, 14)

    // Cockpit
    this.shipPreview.fillStyle(0x00ffe7, 0.8)
    this.shipPreview.fillCircle(0, -4, 4)

    // Wing accents
    this.shipPreview.lineStyle(1, 0x00ffe7, 0.5)
    this.shipPreview.strokeRect(-13, 5, 7, 6)
    this.shipPreview.strokeRect(6, 5, 7, 6)
  }

  private drawNebula() {
    const W = this.scale.width
    const H = this.scale.height
    this.nebula.clear()

    const clouds = [
      { x: W * 0.2, y: H * 0.3, r: 180, color: 0x0a1a3a, a: 0.6 },
      { x: W * 0.8, y: H * 0.6, r: 160, color: 0x1a0a2a, a: 0.5 },
      { x: W * 0.5, y: H * 0.15, r: 140, color: 0x001a2a, a: 0.4 },
      { x: W * 0.1, y: H * 0.8, r: 120, color: 0x0a0a2a, a: 0.45 },
      { x: W * 0.9, y: H * 0.2, r: 100, color: 0x1a0a1a, a: 0.35 },
    ]

    clouds.forEach(c => {
      for (let layer = 3; layer > 0; layer--) {
        this.nebula.fillStyle(c.color, c.a * (layer / 3) * 0.5)
        this.nebula.fillCircle(c.x, c.y, c.r * (layer / 3))
      }
    })
  }

  private drawPlanet() {
    const W = this.scale.width
    this.planet.clear()

    // Planet body
    this.planet.fillStyle(0x0a1525, 1)
    this.planet.fillCircle(W * 0.82, 90, 55)

    // Planet atmosphere glow
    for (let i = 3; i > 0; i--) {
      this.planet.fillStyle(0x0a3a5a, 0.08 * i)
      this.planet.fillCircle(W * 0.82, 90, 55 + i * 8)
    }

    // Planet surface bands
    this.planet.lineStyle(1, 0x1a4a6a, 0.4)
    this.planet.strokeEllipse(W * 0.82, 90, 90, 20)
    this.planet.lineStyle(1, 0x1a3a5a, 0.3)
    this.planet.strokeEllipse(W * 0.82, 78, 80, 14)

    // Ring
    this.planet.lineStyle(2, 0x2a5a7a, 0.35)
    this.planet.strokeEllipse(W * 0.82, 90, 130, 28)
    this.planet.lineStyle(1, 0x1a4a6a, 0.2)
    this.planet.strokeEllipse(W * 0.82, 90, 145, 32)
  }
}