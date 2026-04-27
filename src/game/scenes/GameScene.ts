import * as Phaser from 'phaser'

export class GameScene extends Phaser.Scene {
  // Game objects
  private ship!: Phaser.GameObjects.Graphics
  private asteroids!: Phaser.Physics.Arcade.Group
  private bullets!: Phaser.Physics.Arcade.Group
  private pickups!: Phaser.Physics.Arcade.Group
  private stars!: Phaser.GameObjects.Graphics
  private engineGlow!: Phaser.GameObjects.Graphics
  private trail: { x: number; y: number }[] = []

  // HUD
  private scoreText!: Phaser.GameObjects.Text
  private livesText!: Phaser.GameObjects.Text
  private waveText!: Phaser.GameObjects.Text
  private weaponText!: Phaser.GameObjects.Text
  private waveAnnounce!: Phaser.GameObjects.Text
  private shieldBar!: Phaser.GameObjects.Graphics
  private shieldBarBg!: Phaser.GameObjects.Graphics

  // Boss
  private boss: Phaser.GameObjects.Graphics | null = null
  private bossBody: Phaser.Physics.Arcade.Body | null = null
  private bossHp = 0
  private bossMaxHp = 0
  private bossHpBar!: Phaser.GameObjects.Graphics
  private bossHpBg!: Phaser.GameObjects.Graphics
  private bossHpText!: Phaser.GameObjects.Text
  private bossDir = 1
  private bossShootTimer = 0
  private bossBullets!: Phaser.Physics.Arcade.Group

  // State
  private score = 0
  private lives = 3
  private wave = 1
  private shield = 100
  private invincible = false
  private invincibleTimer = 0
  private mouseX = 240
  private mouseY = 465
  private spawnTimer = 0
  private waveTimer = 0
  private shootCooldown = 0
  private frameCount = 0
  private weaponLevel = 1 // 1=single, 2=double, 3=triple
  private starData: { x: number; y: number; r: number; speed: number; alpha: number }[] = []
  private isBossWave = false
  private bossDefeated = false

  constructor() {
    super({ key: 'GameScene' })
  }

  create() {
    const W = this.scale.width
    const H = this.scale.height

    // Stars
    for (let i = 0; i < 140; i++) {
      this.starData.push({
        x: Phaser.Math.Between(0, W),
        y: Phaser.Math.Between(0, H),
        r: Math.random() * 1.5 + 0.3,
        speed: Math.random() * 0.6 + 0.1,
        alpha: Math.random() * 0.7 + 0.2,
      })
    }

    this.stars = this.add.graphics().setDepth(0)
    this.engineGlow = this.add.graphics().setDepth(1)

    // Groups
    this.asteroids = this.physics.add.group()
    this.bullets = this.physics.add.group()
    this.pickups = this.physics.add.group()
    this.bossBullets = this.physics.add.group()

    // Ship graphics
    this.ship = this.add.graphics().setDepth(5)
    this.physics.add.existing(this.ship)
    const shipBody = this.ship.body as Phaser.Physics.Arcade.Body
    shipBody.setCircle(12, -12, -12)
    this.drawShip()

    // HUD
    const style = { fontFamily: '"Share Tech Mono", monospace', fontSize: '13px', color: '#00ffe7' }
    this.scoreText = this.add.text(12, 12, 'SCORE: 0', style).setDepth(20)
    this.livesText = this.add.text(12, 30, 'LIVES: ♦♦♦', style).setDepth(20)
    this.weaponText = this.add.text(12, 48, 'WEAPON: I', style).setDepth(20)
    this.waveText = this.add.text(W - 12, 12, 'WAVE: 1', { ...style }).setOrigin(1, 0).setDepth(20)

    // Shield bar
    this.shieldBarBg = this.add.graphics().setDepth(20)
    this.shieldBar = this.add.graphics().setDepth(20)
    this.drawShieldBar()

    // Boss HP bar (hidden initially)
    this.bossHpBg = this.add.graphics().setDepth(20)
    this.bossHpBar = this.add.graphics().setDepth(20)
    this.bossHpText = this.add.text(W / 2, H - 28, '', {
      fontFamily: '"Share Tech Mono", monospace',
      fontSize: '11px',
      color: '#ff3c6e',
    }).setOrigin(0.5, 0).setDepth(20)

    // Wave announcement
    this.waveAnnounce = this.add.text(W / 2, H / 2, '', {
      fontFamily: '"Share Tech Mono", monospace',
      fontSize: '28px',
      color: '#00ffe7',
    }).setOrigin(0.5).setDepth(30).setAlpha(0)

    // Input
    this.input.on('pointermove', (p: Phaser.Input.Pointer) => {
      this.mouseX = p.x
      this.mouseY = p.y
    })

    this.input.on('pointerdown', () => this.fireBullet())

    // Collisions
    this.physics.add.overlap(this.bullets, this.asteroids, (bullet, asteroid) => {
      bullet.destroy()
      this.explodeAsteroid(asteroid as Phaser.GameObjects.Graphics, false)
    })

    this.physics.add.overlap(this.ship, this.asteroids, () => {
      if (!this.invincible) this.hitShip(20)
    })

    this.physics.add.overlap(this.ship, this.bossBullets, (_, bb) => {
      if (!this.invincible) { bb.destroy(); this.hitShip(15) }
    })

    this.physics.add.overlap(this.bullets, this.bossBullets, (b, bb) => {
      b.destroy(); bb.destroy()
    })

    this.physics.add.overlap(this.ship, this.pickups, (_, pickup) => {
      this.collectPickup(pickup as Phaser.GameObjects.Graphics)
    })

    this.spawnWave()
    this.announceWave()
  }

  update() {
    const W = this.scale.width
    const H = this.scale.height
    this.frameCount++

    // Move ship toward mouse
    const dx = this.mouseX - (this.ship.x + 0)
    const dy = this.mouseY - (this.ship.y + 0)
    const dist = Math.sqrt(dx * dx + dy * dy)
    if (dist > 2) {
      const speed = Math.min(dist * 0.13, 6)
      this.ship.x += (dx / dist) * speed
      this.ship.y += (dy / dist) * speed
    }
    this.ship.x = Phaser.Math.Clamp(this.ship.x, 14, W - 14)
    this.ship.y = Phaser.Math.Clamp(this.ship.y, 14, H - 14)

    // Trail
    this.trail.unshift({ x: this.ship.x, y: this.ship.y })
    if (this.trail.length > 20) this.trail.pop()

    // Draw stars + trail + engine glow
    this.stars.clear()
    for (const s of this.starData) {
      s.y += s.speed
      if (s.y > H) { s.y = 0; s.x = Phaser.Math.Between(0, W) }
      this.stars.fillStyle(0xffffff, s.alpha)
      this.stars.fillCircle(s.x, s.y, s.r)
    }

    // Engine trail
    this.engineGlow.clear()
    this.trail.forEach((p, i) => {
      const a = (1 - i / this.trail.length) * 0.4
      const r = (1 - i / this.trail.length) * 5
      this.engineGlow.fillStyle(0x00ffe7, a)
      this.engineGlow.fillCircle(p.x, p.y, r)
    })

    // Invincibility flicker
    if (this.invincible) {
      this.invincibleTimer--
      this.ship.setAlpha(Math.sin(this.frameCount * 0.5) > 0 ? 1 : 0.3)
      if (this.invincibleTimer <= 0) {
        this.invincible = false
        this.ship.setAlpha(1)
      }
    }

    // Score
    if (this.frameCount % 6 === 0) {
      this.score++
      this.scoreText.setText(`SCORE: ${this.score}`)
    }

    // Shoot cooldown
    if (this.shootCooldown > 0) this.shootCooldown--

    // Wave timer
    if (!this.isBossWave) {
      this.waveTimer++
      const waveDuration = 600 + this.wave * 60
      if (this.waveTimer > waveDuration) {
        this.wave++
        this.waveTimer = 0
        this.waveText.setText(`WAVE: ${this.wave}`)
        this.spawnWave()
        this.announceWave()
      }
    }

    // Spawn timer
    if (!this.isBossWave) {
      this.spawnTimer++
      const rate = Math.max(45, 110 - this.wave * 7)
      if (this.spawnTimer > rate) {
        this.spawnAsteroid()
        this.spawnTimer = 0
      }
    }

    // Boss logic
    if (this.boss && this.bossBody) {
      this.updateBoss()
    }

    // Cleanup off-screen
    ;[this.asteroids, this.bullets, this.bossBullets, this.pickups].forEach(group => {
      group.getChildren().forEach(obj => {
        const g = obj as Phaser.GameObjects.Graphics
        if (g.x < -120 || g.x > W + 120 || g.y < -120 || g.y > H + 120) g.destroy()
      })
    })
  }

  // ─── Drawing ──────────────────────────────────────────────────────────────

  private drawShip() {
    this.ship.clear()
    // Engine glow
    this.ship.fillStyle(0x00ffe7, 0.12)
    this.ship.fillCircle(0, 8, 18)
    // Body
    this.ship.lineStyle(1.5, 0x00ffe7, 1)
    this.ship.strokeTriangle(0, -14, 11, 10, -11, 10)
    this.ship.fillStyle(0x00ffe7, 0.15)
    this.ship.fillTriangle(0, -14, 11, 10, -11, 10)
    // Cockpit
    this.ship.fillStyle(0x00ffe7, 0.7)
    this.ship.fillCircle(0, -2, 3)
    // Wing accents
    this.ship.lineStyle(1, 0x00ffe7, 0.5)
    this.ship.strokeRect(-9, 4, 5, 4)
    this.ship.strokeRect(4, 4, 5, 4)
  }

  private drawShieldBar() {
    const W = this.scale.width
    const H = this.scale.height
    this.shieldBarBg.clear()
    this.shieldBarBg.lineStyle(1, 0x00ffe7, 0.3)
    this.shieldBarBg.strokeRect(W - 112, H - 20, 100, 8)

    this.shieldBar.clear()
    const pct = Math.max(0, this.shield / 100)
    const color = pct > 0.5 ? 0x00ffe7 : pct > 0.25 ? 0xffaa00 : 0xff3c6e
    this.shieldBar.fillStyle(color, 0.8)
    this.shieldBar.fillRect(W - 111, H - 19, 98 * pct, 6)

    this.add.text(W - 112, H - 34, 'SHIELD', {
      fontFamily: 'monospace', fontSize: '10px', color: '#00ffe7'
    }).setDepth(20).setAlpha(0.6)
  }

  private drawBossHpBar() {
    const W = this.scale.width
    const H = this.scale.height
    const barW = 260
    const x = (W - barW) / 2

    this.bossHpBg.clear()
    this.bossHpBg.lineStyle(1, 0xff3c6e, 0.4)
    this.bossHpBg.strokeRect(x, H - 22, barW, 8)

    this.bossHpBar.clear()
    const pct = Math.max(0, this.bossHp / this.bossMaxHp)
    this.bossHpBar.fillStyle(0xff3c6e, 0.85)
    this.bossHpBar.fillRect(x + 1, H - 21, (barW - 2) * pct, 6)

    this.bossHpText.setText(`BOSS ${Math.ceil(pct * 100)}%`)
  }

  // ─── Spawning ─────────────────────────────────────────────────────────────

  private spawnWave() {
    this.isBossWave = this.wave % 5 === 0
    if (this.isBossWave) {
      this.time.delayedCall(1500, () => this.spawnBoss())
    } else {
      const count = 3 + this.wave * 2
      for (let i = 0; i < count; i++) {
        this.time.delayedCall(i * 250, () => this.spawnAsteroid())
      }
    }
  }

  private spawnAsteroid() {
    const W = this.scale.width
    const H = this.scale.height
    const edge = Phaser.Math.Between(0, 3)
    let x: number, y: number

    if (edge === 0) { x = Phaser.Math.Between(0, W); y = -30 }
    else if (edge === 1) { x = W + 30; y = Phaser.Math.Between(0, H) }
    else if (edge === 2) { x = Phaser.Math.Between(0, W); y = H + 30 }
    else { x = -30; y = Phaser.Math.Between(0, H) }

    const size = Phaser.Math.Between(12, 28)
    const speed = (60 + this.wave * 8) * (Math.random() * 0.5 + 0.75)
    const angle = Phaser.Math.Angle.Between(x, y,
      W / 2 + Phaser.Math.Between(-120, 120),
      H / 2 + Phaser.Math.Between(-120, 120)
    )

    const g = this.add.graphics().setDepth(3)
    g.setPosition(x, y)

    // Draw asteroid shape
    const pts: number[] = []
    const n = Phaser.Math.Between(6, 9)
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2
      const r = size * (0.7 + Math.random() * 0.4)
      pts.push(Math.cos(a) * r, Math.sin(a) * r)
    }
    g.lineStyle(1.2, 0x998877, 0.9)
    g.fillStyle(0x443322, 0.5)
    g.beginPath()
    g.moveTo(pts[0], pts[1])
    for (let i = 2; i < pts.length; i += 2) g.lineTo(pts[i], pts[i + 1])
    g.closePath()
    g.strokePath()
    g.fillPath()

    this.physics.add.existing(g)
    this.asteroids.add(g)
    const body = g.body as Phaser.Physics.Arcade.Body
    body.setVelocity(Math.cos(angle) * speed, Math.sin(angle) * speed)
    body.setCircle(size * 0.75, -size * 0.75, -size * 0.75)

    // Rotate asteroid
    this.tweens.add({ targets: g, angle: 360, duration: Phaser.Math.Between(2000, 5000), repeat: -1 })
  }

  private spawnBoss() {
    const W = this.scale.width
    this.bossDefeated = false
    this.bossHp = 20 + this.wave * 8
    this.bossMaxHp = this.bossHp

    this.boss = this.add.graphics().setDepth(4)
    this.boss.setPosition(W / 2, -60)

    // Draw boss ship
    this.boss.fillStyle(0xff3c6e, 0.2)
    this.boss.fillCircle(0, 0, 38)
    this.boss.lineStyle(2, 0xff3c6e, 1)
    this.boss.strokeCircle(0, 0, 38)
    this.boss.lineStyle(1.5, 0xff3c6e, 0.8)
    this.boss.strokeTriangle(0, -38, 28, 20, -28, 20)
    this.boss.fillStyle(0xff3c6e, 0.6)
    this.boss.fillCircle(0, 0, 10)
    // Wing details
    this.boss.lineStyle(1, 0xff3c6e, 0.4)
    this.boss.strokeRect(-32, -6, 14, 12)
    this.boss.strokeRect(18, -6, 14, 12)

    this.physics.add.existing(this.boss)
    this.bossBody = this.boss.body as Phaser.Physics.Arcade.Body
    this.bossBody.setCircle(32, -32, -32)

    // Fly in
    this.tweens.add({
      targets: this.boss,
      y: 100,
      duration: 1200,
      ease: 'Back.Out',
    })

    this.drawBossHpBar()

    // Boss collision with bullets
    this.physics.add.overlap(this.bullets, this.boss, (bullet) => {
      bullet.destroy()
      this.hitBoss()
    })

    this.physics.add.overlap(this.ship, this.boss, () => {
      if (!this.invincible) this.hitShip(25)
    })
  }

  private spawnPickup(x: number, y: number) {
    const type = Math.random() < 0.6 ? 'shield' : 'weapon'
    const g = this.add.graphics().setDepth(3)
    g.setPosition(x, y)
    g.setData('type', type)

    if (type === 'shield') {
      g.fillStyle(0x00ffe7, 0.3)
      g.fillCircle(0, 0, 8)
      g.lineStyle(1.5, 0x00ffe7, 1)
      g.strokeCircle(0, 0, 8)
      g.fillStyle(0x00ffe7, 0.8)
      g.fillRect(-5, -1.5, 10, 3)
      g.fillRect(-1.5, -5, 3, 10)
    } else {
      g.fillStyle(0xffaa00, 0.3)
      g.fillCircle(0, 0, 8)
      g.lineStyle(1.5, 0xffaa00, 1)
      g.strokeCircle(0, 0, 8)
      g.fillStyle(0xffaa00, 0.8)
      g.fillTriangle(0, -6, 5, 4, -5, 4)
    }

    this.physics.add.existing(g)
    this.pickups.add(g)
    const body = g.body as Phaser.Physics.Arcade.Body
    body.setVelocityY(60)
    body.setCircle(8, -8, -8)

    // Pulse animation
    this.tweens.add({ targets: g, scaleX: 1.3, scaleY: 1.3, duration: 500, yoyo: true, repeat: -1 })
  }

  // ─── Boss Logic ───────────────────────────────────────────────────────────

  private updateBoss() {
    if (!this.boss || !this.bossBody) return
    const W = this.scale.width

    // Side-to-side movement
    this.boss.x += this.bossDir * (1.2 + this.wave * 0.1)
    if (this.boss.x > W - 60 || this.boss.x < 60) this.bossDir *= -1

    // Shoot
    this.bossShootTimer++
    const shootRate = Math.max(40, 90 - this.wave * 5)
    if (this.bossShootTimer > shootRate) {
      this.bossFire()
      this.bossShootTimer = 0
    }

    this.drawBossHpBar()
  }

  private bossFire() {
    if (!this.boss) return
    const angles = this.wave >= 10
      ? [-0.3, 0, 0.3, -0.6, 0.6]
      : this.wave >= 5
      ? [-0.3, 0, 0.3]
      : [0]

    angles.forEach(offset => {
      const bb = this.add.graphics().setDepth(3)
      bb.setPosition(this.boss!.x, this.boss!.y + 30)
      bb.fillStyle(0xff3c6e, 1)
      bb.fillCircle(0, 0, 4)
      bb.lineStyle(1, 0xff3c6e, 0.5)
      bb.strokeCircle(0, 0, 7)

      this.physics.add.existing(bb)
      this.bossBullets.add(bb)
      const body = bb.body as Phaser.Physics.Arcade.Body
      body.setVelocity(Math.sin(offset) * 200, 240)
      body.setCircle(4, -4, -4)
    })
  }

  private hitBoss() {
    if (!this.boss) return
    this.bossHp--
    this.score += 5
    this.scoreText.setText(`SCORE: ${this.score}`)

    // Flash
    this.tweens.add({
      targets: this.boss, alpha: 0.3, duration: 60,
      yoyo: true, onComplete: () => this.boss?.setAlpha(1)
    })

    if (this.bossHp <= 0) this.defeatBoss()
    else this.drawBossHpBar()
  }

  private defeatBoss() {
    if (!this.boss) return
    this.bossDefeated = true

    // Big explosion
    for (let i = 0; i < 5; i++) {
      this.time.delayedCall(i * 120, () => {
        if (!this.boss) return
        this.spawnExplosion(
          this.boss.x + Phaser.Math.Between(-30, 30),
          this.boss.y + Phaser.Math.Between(-30, 30),
          0xff3c6e, 20
        )
      })
    }

    this.time.delayedCall(600, () => {
      this.boss?.destroy()
      this.boss = null
      this.bossBody = null
      this.bossHpBg.clear()
      this.bossHpBar.clear()
      this.bossHpText.setText('')
    })

    this.score += 500
    this.scoreText.setText(`SCORE: ${this.score}`)

    // Next wave after boss
    this.time.delayedCall(1500, () => {
      this.wave++
      this.isBossWave = false
      this.waveTimer = 0
      this.waveText.setText(`WAVE: ${this.wave}`)
      this.spawnWave()
      this.announceWave()
    })

    // Drop pickups
    spawnPickup: for (let i = 0; i < 3; i++) {
      this.time.delayedCall(i * 200, () => {
        if (this.boss) this.spawnPickup(
          this.boss.x + Phaser.Math.Between(-40, 40),
          this.boss.y + Phaser.Math.Between(-20, 20)
        )
      })
    }
  }

  // ─── Combat ───────────────────────────────────────────────────────────────

  private fireBullet() {
    if (this.shootCooldown > 0) return
    const offsets = this.weaponLevel === 1 ? [0] : this.weaponLevel === 2 ? [-8, 8] : [-14, 0, 14]

    offsets.forEach(offset => {
      const b = this.add.graphics().setDepth(4)
      b.setPosition(this.ship.x + offset, this.ship.y - 16)
      b.fillStyle(0x00ffe7, 1)
      b.fillRect(-1.5, -8, 3, 16)
      b.fillStyle(0x00ffe7, 0.4)
      b.fillRect(-3, -8, 6, 16)

      this.physics.add.existing(b)
      this.bullets.add(b)
      const body = b.body as Phaser.Physics.Arcade.Body
      const spread = this.weaponLevel === 3 ? (offset * 0.015) : 0
      body.setVelocity(spread * 600, -620)
      body.setSize(3, 16)
    })

    this.shootCooldown = this.weaponLevel >= 2 ? 10 : 14
  }

  private explodeAsteroid(asteroid: Phaser.GameObjects.Graphics, fromBoss: boolean) {
    this.spawnExplosion(asteroid.x, asteroid.y, 0x886644, 14)

    // Chance to drop pickup
    if (Math.random() < 0.15) this.spawnPickup(asteroid.x, asteroid.y)

    asteroid.destroy()
    if (!fromBoss) {
      this.score += 10
      this.scoreText.setText(`SCORE: ${this.score}`)
    }
  }

  private hitShip(damage: number) {
    this.shield -= damage
    this.drawShieldBar()

    this.invincible = true
    this.invincibleTimer = 120

    this.spawnExplosion(this.ship.x, this.ship.y, 0x00ffe7, 16)

    // Screen shake
    this.cameras.main.shake(200, 0.008)

    if (this.shield <= 0) {
      this.lives--
      this.shield = this.lives > 0 ? 60 : 0
      this.livesText.setText(`LIVES: ${'♦'.repeat(Math.max(0, this.lives))}`)
      this.drawShieldBar()

      if (this.lives <= 0) {
        this.time.delayedCall(600, () => {
          this.scene.start('GameOverScene', { score: this.score, wave: this.wave })
        })
      }
    }
  }

  private collectPickup(pickup: Phaser.GameObjects.Graphics) {
    const type = pickup.getData('type')
    if (type === 'shield') {
      this.shield = Math.min(100, this.shield + 35)
      this.drawShieldBar()
      this.showFloatText(pickup.x, pickup.y, '+SHIELD', '#00ffe7')
    } else {
      this.weaponLevel = Math.min(3, this.weaponLevel + 1)
      const labels = ['I', 'II', 'III']
      this.weaponText.setText(`WEAPON: ${labels[this.weaponLevel - 1]}`)
      this.showFloatText(pickup.x, pickup.y, '+WEAPON', '#ffaa00')
    }
    this.spawnExplosion(pickup.x, pickup.y, type === 'shield' ? 0x00ffe7 : 0xffaa00, 8)
    pickup.destroy()
  }

  // ─── Effects ──────────────────────────────────────────────────────────────

  private spawnExplosion(x: number, y: number, color: number, count: number) {
    for (let i = 0; i < count; i++) {
      const p = this.add.graphics().setDepth(6)
      p.fillStyle(color, 1)
      const size = Math.random() * 3 + 1
      p.fillCircle(0, 0, size)
      p.setPosition(x, y)

      const angle = Math.random() * Math.PI * 2
      const speed = Math.random() * 120 + 40

      this.tweens.add({
        targets: p,
        x: x + Math.cos(angle) * speed * 0.5,
        y: y + Math.sin(angle) * speed * 0.5,
        alpha: 0,
        scaleX: 0,
        scaleY: 0,
        duration: 400 + Math.random() * 300,
        ease: 'Power2',
        onComplete: () => p.destroy(),
      })
    }
  }

  private announceWave() {
    const text = this.wave % 5 === 0 ? `⚠ BOSS WAVE ${this.wave} ⚠` : `WAVE ${this.wave}`
    const color = this.wave % 5 === 0 ? '#ff3c6e' : '#00ffe7'
    this.waveAnnounce.setText(text).setColor(color).setAlpha(0)

    this.tweens.add({
      targets: this.waveAnnounce,
      alpha: 1,
      duration: 400,
      yoyo: true,
      hold: 1000,
    })
  }

  private showFloatText(x: number, y: number, text: string, color: string) {
    const t = this.add.text(x, y, text, {
      fontFamily: 'monospace', fontSize: '13px', color,
    }).setOrigin(0.5).setDepth(25)

    this.tweens.add({
      targets: t, y: y - 40, alpha: 0,
      duration: 900, ease: 'Power2',
      onComplete: () => t.destroy(),
    })
  }
}