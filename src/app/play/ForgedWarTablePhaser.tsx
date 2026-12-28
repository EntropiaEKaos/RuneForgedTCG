"use client";

import { useEffect, useRef } from "react";

/** Decorative Phaser layer only. React remains authoritative for all game UI,
 * targeting and pointer input. No glass, blur panels or gameplay hit targets. */
export default function ForgedWarTablePhaser({ phase }: { phase: string }) {
  const host = useRef<HTMLDivElement>(null);
  useEffect(() => {
    let disposed = false;
    let game: import("phaser").Game | undefined;
    const element = host.current;
    if (!element) return;
    void import("phaser").then(({ default: Phaser }) => {
      if (disposed || !element.isConnected) return;
      class ForgedWarTableScene extends Phaser.Scene {
        constructor() { super("ForgedWarTable"); }
        create() {
        // The engraved SVG provides crisp, static material on every screen;
        // this transparent render layer adds only the ambient forge sparks.
        const w = 1600, h = 900;
        const sparks: Array<{ sprite: Phaser.GameObjects.Arc; speed: number }> = [];
        for (let i = 0; i < 34; i++) {
          const x = (i * 463 + 97) % w;
          const y = (i * 251 + 43) % h;
          const dot = this.add.circle(x, y, i % 5 === 0 ? 2 : 1, i % 3 === 0 ? 0xffd18c : 0xb36d39, 0.15 + (i % 4) * 0.08);
          sparks.push({ sprite: dot, speed: 0.08 + (i % 5) * 0.07 });
        }
        this.events.on("update", (_time: number, delta: number) => {
          for (const spark of sparks) {
            spark.sprite.y -= Math.min(delta, 50) * spark.speed * 0.1;
            if (spark.sprite.y < 0) spark.sprite.y = h;
          }
        });
        }
      }
      game = new Phaser.Game({
        type: Phaser.AUTO,
        parent: element,
        width: 1600,
        height: 900,
        transparent: true,
        backgroundColor: "#000000",
        scale: { mode: Phaser.Scale.RESIZE, autoCenter: Phaser.Scale.NO_CENTER },
        render: { antialias: true },
        scene: ForgedWarTableScene,
        audio: { noAudio: true },
      });
    }).catch(() => { /* CSS battlefield remains available if WebGL fails. */ });
    return () => { disposed = true; game?.destroy(true); };
  }, []);
  return <div ref={host} data-forged-phaser-war-table="true" data-phase={phase} aria-hidden="true" className="forged-phaser-war-table" />;
}
