"use client"

import { useEffect, useRef } from "react"

/*
 * Kolam koi untuk panel kiri halaman login.
 * Ikan mengikuti kursor di laptop dan sentuhan jari di HP. Kalau tidak ada
 * gerakan, ikan berenang sendiri. Digambar di canvas tanpa library tambahan.
 */

type Rgb = [number, number, number]
type Point = { x: number; y: number }
type Rect = { left: number; top: number; right: number; bottom: number }
/** Bercak: posisi di sepanjang badan (0-1), geser ke samping, panjang, lebar. */
type Patch = [at: number, side: number, long: number, wide: number]

type Look = { size: number; body: Rgb; spot: Rgb; fin: Rgb; patches: Patch[] }
type Koi = Look & {
  length: number
  spine: Point[]
  angle: number
  speed: number
  phase: number
  depth: number
  orbit: number
}

const WATER: Rgb = [10, 37, 71]
const WHITE: Rgb = [246, 241, 230]
const ORANGE: Rgb = [232, 98, 42]
const GOLD: Rgb = [244, 180, 26]

const LOOKS: Look[] = [
  {
    size: 1,
    body: WHITE,
    spot: ORANGE,
    fin: [250, 226, 205],
    patches: [[0.12, 0, 0.09, 0.09], [0.4, 0.03, 0.13, 0.085], [0.72, -0.01, 0.1, 0.08]],
  },
  {
    size: 0.84,
    body: GOLD,
    spot: [255, 214, 110],
    fin: [255, 208, 96],
    patches: [[0.45, 0, 0.32, 0.03]],
  },
  {
    size: 0.76,
    body: ORANGE,
    spot: WHITE,
    fin: [250, 150, 96],
    patches: [[0.3, -0.05, 0.1, 0.06], [0.62, 0.03, 0.09, 0.06]],
  },
  {
    size: 0.9,
    body: WHITE,
    spot: [38, 62, 98],
    fin: [214, 226, 238],
    patches: [[0.2, 0.05, 0.07, 0.05], [0.46, -0.03, 0.1, 0.07], [0.76, 0.02, 0.07, 0.05]],
  },
  {
    size: 0.66,
    body: WHITE,
    spot: GOLD,
    fin: [252, 232, 190],
    patches: [[0.14, 0, 0.1, 0.09], [0.55, 0, 0.16, 0.08]],
  },
]

/** Setengah lebar badan dari kepala ke pangkal ekor, relatif ke panjang ikan. */
const PROFILE = [0.05, 0.08, 0.098, 0.107, 0.109, 0.105, 0.097, 0.086, 0.073, 0.059, 0.046, 0.035, 0.027, 0.022]
const JOINTS = PROFILE.length + 3
const TAIL = PROFILE.length - 1
const IDLE_AFTER = 3000

const clamp = (value: number, min: number, max: number) =>
  Math.max(min, Math.min(max, value))

/** Selisih sudut terpendek, hasilnya antara -PI dan PI. */
const turn = (from: number, to: number) =>
  Math.atan2(Math.sin(to - from), Math.cos(to - from))

/** Makin dalam ikannya, makin menyatu warnanya dengan air. */
function shade(color: Rgb, depth: number, alpha = 1) {
  const mixed = color.map((c, i) => Math.round(c + (WATER[i] - c) * depth))
  return `rgba(${mixed.join(",")},${alpha})`
}

export function KoiPond() {
  const ref = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = ref.current
    const panel = canvas?.parentElement
    const ctx = canvas?.getContext("2d")
    if (!canvas || !panel || !ctx) return

    const still = window.matchMedia("(prefers-reduced-motion: reduce)")
    const pointer = { x: 0, y: 0, movedAt: -Infinity }
    let width = 0
    let height = 0
    let koi: Koi[] = []
    let texts: Rect[] = []
    let ripples: { x: number; y: number; age: number }[] = []
    let frame = 0
    let last = 0
    let visible = true

    function createKoi() {
      const base = clamp(Math.min(width * 0.3, height * 0.42), 84, 190)
      const count = height < 360 ? 3 : LOOKS.length
      koi = LOOKS.slice(0, count).map((look, i) => {
        const length = base * look.size
        const angle = -0.5 + i * 1.3
        const x = width * (0.3 + 0.45 * ((i * 0.62) % 1))
        const y = height * (0.24 + 0.55 * ((i * 0.38 + 0.1) % 1))
        const gap = length / (JOINTS - 1)
        return {
          ...look,
          length,
          angle,
          speed: 40,
          phase: i * 2,
          depth: 0,
          orbit: (i / count) * Math.PI * 2,
          spine: Array.from({ length: JOINTS }, (_, j) => ({
            x: x - Math.cos(angle) * gap * j,
            y: y - Math.sin(angle) * gap * j,
          })),
        }
      })
    }

    function resize() {
      const box = panel!.getBoundingClientRect()
      const sizeChanged =
        Math.abs(box.width - width) > 1 || Math.abs(box.height - height) > 1
      width = box.width
      height = box.height
      if (!width || !height) return
      const ratio = Math.min(window.devicePixelRatio || 1, 2)
      canvas!.width = Math.round(width * ratio)
      canvas!.height = Math.round(height * ratio)
      ctx!.setTransform(ratio, 0, 0, ratio, 0, 0)
      // Kotak per baris tulisan, bukan per blok, supaya ikan hanya meredup di
      // bawah hurufnya saja.
      texts = Array.from(panel!.children)
        .filter((child) => child !== canvas)
        .flatMap((child) => {
          const range = document.createRange()
          const lines: Rect[] = []
          const walker = document.createTreeWalker(child, NodeFilter.SHOW_TEXT)
          while (walker.nextNode()) {
            range.selectNodeContents(walker.currentNode)
            lines.push(...Array.from(range.getClientRects()))
          }
          return lines
        })
        .filter((rect) => rect.right > rect.left)
        .map((rect) => ({
          left: rect.left - box.left - 14,
          top: rect.top - box.top - 10,
          right: rect.right - box.left + 14,
          bottom: rect.bottom - box.top + 10,
        }))
      if (sizeChanged) createKoi()
      if (still.matches) {
        for (const fish of koi) fish.depth = underText(fish) ? 0.72 : 0
        draw()
      }
    }

    function underText(fish: Koi) {
      return [0, 5, 10, JOINTS - 1].some((i) => {
        const p = fish.spine[i]
        return texts.some(
          (r) => p.x > r.left && p.x < r.right && p.y > r.top && p.y < r.bottom
        )
      })
    }

    function goal(fish: Koi, index: number, now: number): Point {
      const t = now / 1000
      if (now - pointer.movedAt < IDLE_AFTER) {
        // Berputar kecil di sekitar kursor supaya ikan tidak saling menumpuk.
        const radius = fish.length * (index === 0 ? 0.3 : 0.75)
        const around = fish.orbit + t * (index % 2 ? -0.9 : 0.9)
        return {
          x: pointer.x + Math.cos(around) * radius,
          y: pointer.y + Math.sin(around) * radius,
        }
      }
      // Tanpa kursor: keliling di tepi kolam, sebagian besar di luar tulisan.
      const around = fish.orbit + t * 0.16
      const reach = 0.4 + 0.06 * Math.sin(t * 0.3 + index * 2)
      return {
        x: width * (0.5 + reach * Math.cos(around)),
        y: height * (0.5 + reach * Math.sin(around)),
      }
    }

    function swim(fish: Koi, index: number, now: number, dt: number) {
      const head = fish.spine[0]
      const target = goal(fish, index, now)
      let dx = target.x - head.x
      let dy = target.y - head.y
      const distance = Math.hypot(dx, dy)

      for (const other of koi) {
        if (other === fish) continue
        const ox = head.x - other.spine[0].x
        const oy = head.y - other.spine[0].y
        const near = Math.hypot(ox, oy) || 1
        const room = (fish.length + other.length) * 0.3
        if (near < room) {
          const push = ((room - near) / near) * 2.5
          dx += ox * push
          dy += oy * push
        }
      }

      const following = now - pointer.movedAt < IDLE_AFTER
      const wanted = following ? clamp(distance * 1.7, 46, 340) : clamp(distance * 0.5, 30, 62)
      fish.speed += (wanted - fish.speed) * Math.min(1, dt * 2.6)

      const agility = following ? 3.6 : 1.5
      const bend = turn(fish.angle, Math.atan2(dy, dx))
      fish.angle += clamp(bend * 3, -agility, agility) * dt
      head.x += Math.cos(fish.angle) * fish.speed * dt
      head.y += Math.sin(fish.angle) * fish.speed * dt
      fish.phase += dt * (2.4 + fish.speed * 0.045)

      const gap = fish.length / (JOINTS - 1)
      let previous = fish.angle
      for (let i = 1; i < JOINTS; i++) {
        const front = fish.spine[i - 1]
        const joint = fish.spine[i]
        const raw = Math.atan2(front.y - joint.y, front.x - joint.x)
        const angle = previous + clamp(turn(previous, raw), -0.24, 0.24)
        joint.x = front.x - Math.cos(angle) * gap
        joint.y = front.y - Math.sin(angle) * gap
        previous = angle
      }

      // Menyelam saat lewat di bawah tulisan supaya tulisannya tetap terbaca.
      const deep = underText(fish) ? 0.72 : 0
      fish.depth += (deep - fish.depth) * Math.min(1, dt * 6)
    }

    function drawKoi(fish: Koi) {
      const { length, spine, phase, depth } = fish
      const c = ctx!
      const sway = length * 0.055
      const dir: Point[] = spine.map((_, i) => {
        const a = spine[Math.max(0, i - 1)]
        const b = spine[Math.min(JOINTS - 1, i + 1)]
        const d = Math.hypot(a.x - b.x, a.y - b.y) || 1
        return { x: (a.x - b.x) / d, y: (a.y - b.y) / d }
      })
      const line: Point[] = spine.map((p, i) => {
        const k = Math.sin(phase - i * 0.42) * sway * Math.pow(i / (JOINTS - 1), 1.4)
        return { x: p.x - dir[i].y * k, y: p.y + dir[i].x * k }
      })
      /** Titik di badan: `side` ke samping, `along` ke depan. */
      const at = (i: number, side: number, along = 0): Point => ({
        x: line[i].x - dir[i].y * side * length + dir[i].x * along * length,
        y: line[i].y + dir[i].x * side * length + dir[i].y * along * length,
      })

      const body = new Path2D()
      const edge = [
        at(0, 0, 0.055),
        ...PROFILE.map((w, i) => at(i, w)),
        ...PROFILE.map((w, i) => at(i, -w)).reverse(),
      ]
      const first = edge[0]
      const end = edge[edge.length - 1]
      body.moveTo((first.x + end.x) / 2, (first.y + end.y) / 2)
      edge.forEach((p, i) => {
        const next = edge[(i + 1) % edge.length]
        body.quadraticCurveTo(p.x, p.y, (p.x + next.x) / 2, (p.y + next.y) / 2)
      })
      body.closePath()

      const fins = new Path2D()
      const flap = Math.sin(phase * 0.6) * 0.025
      const addFin = (joint: number, side: number, reach: number, back: number) => {
        const w = PROFILE[joint] * 0.8 * side
        const root = at(joint, w, 0.03)
        const base = at(joint, w, -0.05)
        const tip = at(joint, w + (reach + flap) * side, -back)
        const front = at(joint, w + reach * 0.75 * side, 0.01)
        const rear = at(joint, w + reach * 0.45 * side, -back * 1.15)
        fins.moveTo(root.x, root.y)
        fins.quadraticCurveTo(front.x, front.y, tip.x, tip.y)
        fins.quadraticCurveTo(rear.x, rear.y, base.x, base.y)
        fins.closePath()
      }
      for (const side of [1, -1]) {
        addFin(3, side, 0.15, 0.1)
        addFin(8, side, 0.075, 0.07)
        const root = at(TAIL, 0.018 * side)
        const bulge = at(TAIL + 1, 0.05 * side)
        const tip = at(JOINTS - 1, 0.1 * side, -0.07)
        const notch = at(JOINTS - 1, 0.012 * side, 0.03)
        const middle = at(TAIL, 0)
        fins.moveTo(middle.x, middle.y)
        fins.lineTo(root.x, root.y)
        fins.quadraticCurveTo(bulge.x, bulge.y, tip.x, tip.y)
        fins.quadraticCurveTo(notch.x, notch.y, middle.x, middle.y)
        fins.closePath()
      }

      c.save()
      c.translate(length * 0.06, length * 0.1)
      c.fillStyle = `rgba(2,12,28,${0.32 * (1 - depth)})`
      c.fill(body)
      c.fill(fins)
      c.restore()

      c.fillStyle = shade(fish.fin, depth, 0.72)
      c.fill(fins)
      c.fillStyle = shade(fish.body, depth)
      c.fill(body)

      c.save()
      c.clip(body)
      c.fillStyle = shade(fish.spot, depth)
      for (const [place, side, long, wide] of fish.patches) {
        const joint = Math.round(place * TAIL)
        const p = at(joint, side)
        c.beginPath()
        c.ellipse(p.x, p.y, long * length, wide * length, Math.atan2(dir[joint].y, dir[joint].x), 0, Math.PI * 2)
        c.fill()
      }
      c.restore()

      // Sirip punggung dan mata.
      const from = at(4, 0)
      const middle = at(6, 0.012 * Math.sin(phase - 2.5))
      const to = at(9, 0)
      c.strokeStyle = shade(fish.fin, Math.min(1, depth + 0.12), 0.9)
      c.lineWidth = length * 0.018
      c.lineCap = "round"
      c.beginPath()
      c.moveTo(from.x, from.y)
      c.quadraticCurveTo(middle.x, middle.y, to.x, to.y)
      c.stroke()
      c.fillStyle = shade([16, 24, 40], depth)
      for (const side of [1, -1]) {
        const eye = at(1, 0.062 * side, 0.012)
        c.beginPath()
        c.arc(eye.x, eye.y, length * 0.013, 0, Math.PI * 2)
        c.fill()
      }
    }

    function draw() {
      ctx!.clearRect(0, 0, width, height)
      for (const ripple of ripples) {
        for (const delay of [0, 0.22]) {
          const age = ripple.age - delay
          if (age <= 0 || age > 1.2) continue
          ctx!.strokeStyle = `rgba(204,226,244,${0.45 * (1 - age / 1.2)})`
          ctx!.lineWidth = 1.5
          ctx!.beginPath()
          ctx!.arc(ripple.x, ripple.y, 6 + age * 62, 0, Math.PI * 2)
          ctx!.stroke()
        }
      }
      for (let i = koi.length - 1; i >= 0; i--) drawKoi(koi[i])
    }

    function tick(now: number) {
      const dt = Math.min(0.04, (now - last) / 1000)
      last = now
      koi.forEach((fish, i) => swim(fish, i, now, dt))
      ripples = ripples.filter((r) => (r.age += dt) < 1.45)
      draw()
      frame = requestAnimationFrame(tick)
    }

    /** Animasi berhenti total saat tab ditutup atau kolam tidak terlihat. */
    function sync() {
      cancelAnimationFrame(frame)
      if (still.matches) {
        resize()
      } else if (visible && !document.hidden) {
        last = performance.now()
        frame = requestAnimationFrame(tick)
      }
    }

    function follow(clientX: number, clientY: number) {
      const box = canvas!.getBoundingClientRect()
      pointer.x = clamp(clientX - box.left, 30, Math.max(30, width - 30))
      pointer.y = clamp(clientY - box.top, 30, Math.max(30, height - 30))
      pointer.movedAt = performance.now()
    }
    const onMouse = (event: PointerEvent) => {
      if (event.pointerType !== "touch") follow(event.clientX, event.clientY)
    }
    // touchmove tetap jalan saat halaman digulir, pointermove tidak.
    const onTouch = (event: TouchEvent) => {
      const touch = event.touches[0]
      if (touch) follow(touch.clientX, touch.clientY)
    }
    const onPress = (event: PointerEvent) => {
      if (still.matches) return
      follow(event.clientX, event.clientY)
      const box = canvas!.getBoundingClientRect()
      ripples.push({ x: event.clientX - box.left, y: event.clientY - box.top, age: 0 })
    }

    const sizes = new ResizeObserver(resize)
    const views = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting
      sync()
    })
    resize()
    sync()
    sizes.observe(panel)
    views.observe(canvas)
    window.addEventListener("pointermove", onMouse, { passive: true })
    window.addEventListener("touchmove", onTouch, { passive: true })
    panel.addEventListener("pointerdown", onPress)
    document.addEventListener("visibilitychange", sync)
    still.addEventListener("change", sync)

    return () => {
      cancelAnimationFrame(frame)
      sizes.disconnect()
      views.disconnect()
      window.removeEventListener("pointermove", onMouse)
      window.removeEventListener("touchmove", onTouch)
      panel.removeEventListener("pointerdown", onPress)
      document.removeEventListener("visibilitychange", sync)
      still.removeEventListener("change", sync)
    }
  }, [])

  return <canvas ref={ref} className="koi-pond" aria-hidden="true" />
}
