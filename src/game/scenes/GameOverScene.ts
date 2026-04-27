import * as Phaser from 'phaser'
import { submitScore, getTopScores } from '../../lib/supabase'

export class GameOverScene extends Phaser.Scene {
  private playerName = ''
  private submitted = false

  constructor() { super({ key: 'GameOverScene' }) }

  async create(data: { score: number; wave: number }) {
    const W = this.scale.width
    const H = this.scale.height
    const score = data?.score ?? 0
    const wave = data?.wave ?? 1

    // Background
    this.add.rectangle(W / 2, H / 2, W, H, 0x000008)

    // Nebula clouds
    const nebula = this.add.graphics()
    nebula.fillStyle(0x0a0a2a, 0.5)
    nebula.fillCircle(W * 0.2, H * 0.3, 160)
    nebula.fillStyle(0x1a0a2a, 0.4)
    nebula.fillCircle(W * 0.8, H * 0.7, 140)

    // Stars
    const stars = this.add.graphics()
    for (let i = 0; i < 100; i++) {
      stars.fillStyle(0xffffff, Math.random() * 0.5 + 0.1)
      stars.fillCircle(Phaser.Math.Between(0, W), Phaser.Math.Between(0, H), Math.random() * 1.2 + 0.3)
    }

    // Title
    this.add.text(W / 2, H * 0.12, 'SHIP LOST', {
      fontFamily: '"Share Tech Mono", monospace',
      fontSize: '38px', color: '#ff3c6e',
      stroke: '#330010', strokeThickness: 2,
    }).setOrigin(0.5).setDepth(10)

    // Score
    this.add.text(W / 2, H * 0.25, 'FINAL SCORE', {
      fontFamily: '"Share Tech Mono", monospace',
      fontSize: '12px', color: '#00ffe7',
    }).setOrigin(0.5).setAlpha(0.5).setDepth(10)

    this.add.text(W / 2, H * 0.32, `${score}`, {
      fontFamily: '"Share Tech Mono", monospace',
      fontSize: '56px', color: '#00ffe7',
    }).setOrigin(0.5).setDepth(10)

    this.add.text(W / 2, H * 0.42, `WAVE REACHED: ${wave}`, {
      fontFamily: '"Share Tech Mono", monospace',
      fontSize: '13px', color: '#00ffe7',
    }).setOrigin(0.5).setAlpha(0.6).setDepth(10)

    // Leaderboard
    this.add.text(W / 2, H * 0.5, '— TOP SCORES —', {
      fontFamily: '"Share Tech Mono", monospace',
      fontSize: '11px', color: '#00ffe7',
    }).setOrigin(0.5).setAlpha(0.4).setDepth(10)

    const { data: scores } = await getTopScores()
    if (scores) {
      scores.slice(0, 5).forEach((s, i) => {
        const isPlayer = s.score === score && s.name === this.playerName
        this.add.text(W / 2, H * 0.56 + i * 22,
          `${String(i + 1).padStart(2, '0')}  ${s.name.padEnd(10, ' ')}  ${s.score}`,
          {
            fontFamily: '"Share Tech Mono", monospace',
            fontSize: '12px',
            color: isPlayer ? '#ffaa00' : '#00ffe7',
          }
        ).setOrigin(0.5).setAlpha(isPlayer ? 1 : 0.55).setDepth(10)
      })
    }

    // Name input hint
    this.add.text(W / 2, H * 0.82, 'ENTER NAME TO SUBMIT SCORE:', {
      fontFamily: '"Share Tech Mono", monospace',
      fontSize: '10px', color: '#00ffe7',
    }).setOrigin(0.5).setAlpha(0.4).setDepth(10)

    const nameDisplay = this.add.text(W / 2, H * 0.87, '_ _ _ _ _', {
      fontFamily: '"Share Tech Mono", monospace',
      fontSize: '18px', color: '#00ffe7',
    }).setOrigin(0.5).setDepth(10)

    // Submit button
    const submitBtn = this.add.text(W / 2, H * 0.93, '[ SUBMIT ]', {
      fontFamily: '"Share Tech Mono", monospace',
      fontSize: '14px', color: '#ffaa00',
    }).setOrigin(0.5).setDepth(10).setInteractive({ useHandCursor: true })

    submitBtn.on('pointerdown', async () => {
      if (this.submitted || this.playerName.length < 1) return
      this.submitted = true
      await submitScore(this.playerName || 'ACE', score, wave)
      submitBtn.setText('[ SUBMITTED ✓ ]').setColor('#00ffe7')
    })

    // Keyboard input for name
    this.input.keyboard?.on('keydown', (e: KeyboardEvent) => {
      if (this.submitted) return
      if (e.key === 'Backspace') {
        this.playerName = this.playerName.slice(0, -1)
      } else if (e.key.length === 1 && /[a-zA-Z0-9]/.test(e.key) && this.playerName.length < 5) {
        this.playerName += e.key.toUpperCase()
      }
      const display = this.playerName.padEnd(5, '_').split('').join(' ')
      nameDisplay.setText(display)
    })

    // Play again
    const btn = this.add.text(W / 2, H * 0.975, '[ PLAY AGAIN ]', {
      fontFamily: '"Share Tech Mono", monospace',
      fontSize: '13px', color: '#00ffe7',
    }).setOrigin(0.5).setDepth(10).setInteractive({ useHandCursor: true })

    btn.on('pointerover', () => btn.setColor('#ffffff'))
    btn.on('pointerout', () => btn.setColor('#00ffe7'))
    btn.on('pointerdown', () => {
      this.cameras.main.fadeOut(300, 0, 0, 8)
      this.time.delayedCall(300, () => this.scene.start('MenuScene'))
    })

    this.cameras.main.fadeIn(500, 0, 0, 8)
  }
}