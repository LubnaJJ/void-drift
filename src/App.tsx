import { useEffect, useRef } from 'react'
import * as Phaser from 'phaser'
import { GameScene } from './game/scenes/GameScene'
import { GameOverScene } from './game/scenes/GameOverScene'
import { MenuScene } from './game/scenes/MenuScene'

export default function App() {
  const gameRef = useRef<Phaser.Game | null>(null)

  useEffect(() => {
    if (gameRef.current) return

    gameRef.current = new Phaser.Game({
      type: Phaser.AUTO,
      width: 480,
      height: 700,
      backgroundColor: '#000008',
      parent: 'game-container',
      physics: {
        default: 'arcade',
        arcade: { debug: false }
      },
      scene: [MenuScene, GameScene, GameOverScene],
      scale: {
        mode: Phaser.Scale.FIT,
        autoCenter: Phaser.Scale.CENTER_BOTH,
      },
    })

    return () => {
      gameRef.current?.destroy(true)
      gameRef.current = null
    }
  }, [])

  return (
    <div style={{
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      minHeight: '100vh',
      minWidth: '100vw',
      background: 'radial-gradient(ellipse at center, #0a0a1a 0%, #000008 70%)',
    }}>
      <div style={{
        position: 'relative',
        boxShadow: '0 0 80px rgba(0,255,231,0.08), 0 0 160px rgba(0,255,231,0.04)',
        borderRadius: '4px',
        border: '1px solid rgba(0,255,231,0.12)',
      }}>
        <div id="game-container" />
      </div>
    </div>
  )
}