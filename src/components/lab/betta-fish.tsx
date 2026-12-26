"use client"

import { useEffect, useRef } from "react"

/*
 * Ikan cupang untuk panel kiri halaman login.
 * Ikan mengejar titik cahaya. Cahayanya mengikuti kursor di laptop dan sentuhan
 * jari di HP, lalu bergerak sendiri kalau tidak ada gerakan. Semuanya digambar
 * di canvas tanpa gambar atau library tambahan.
 */

type Point = { x: number; y: number }
/** Satu jari-jari sirip: rantai titik yang tertinggal seperti kain di air. */
type Ray = {
  /** Posisi pangkal di badan: 0 = mulut, 1 = pangkal ekor. */
  at: number
  /** Pangkal di punggung (1), perut (-1), atau di antaranya. */
  side: number
  /** Arah relatif ke belakang badan, dalam radian. Positif = ke punggung. */
  angle: number
  length: number
  accent: string | null
  points: Point[]
}
type Fin = { kind: "tail" | "dorsal" | "anal" | "ventral" | "pectoral"; rays: Ray[] }
type Speck = { x: number; y: number; r: number; speed: number; drift: number }

const SPINE = 13
const RAY_POINTS = 7
const IDLE_AFTER = 3000
/** Setengah tinggi badan dari mulut ke pangkal ekor, relatif ke panjang badan. */
const BACK = [0.012, 0.062, 0.1, 0.128, 0.145, 0.152, 0.152, 0.146, 0.136, 0.123, 0.11, 0.098, 0.09]
const BELLY = [0.022, 0.07, 0.112, 0.14, 0.156, 0.162, 0.16, 0.152, 0.14, 0.126, 0.112, 0.1, 0.09]
const ACCENTS = ["#ff7a4d", "#ff5d8a", "#ffb25c"]

const clamp = (value: number, min: number, max: number) =>
  Math.max(min, Math.min(max, value))
const mix = (a: number, b: number, t: number) => a + (b - a) * t
/** Selisih sudut terpendek, hasilnya antara -PI dan PI. */
const turn = (from: number, to: number) =>
  Math.atan2(Math.sin(to - from), Math.cos(to - from))
/** Angka acak yang selalu sama untuk urutan yang sama. */
const noise = (n: number) => {
  const v = Math.sin(n * 127.1 + 11.7) * 43758.5453
  return v - Math.floor(v)
}

function sample(list: number[], at: number) {
  const f = clamp(at, 0, 1) * (list.length - 1)
  const i = Math.min(list.length - 2, Math.floor(f))
  return mix(list[i], list[i + 1], f - i)
}

function buildFins(): Fin[] {
  let seed = 0
  const fan = (
    kind: Fin["kind"],
    count: number,
    ray: (t: number) => { at: number; side: number; angle: number; length: number },
    accents: number
  ): Fin => ({
    kind,
    rays: Array.from({ length: count }, (_, i) => {
      const base = ray(i / (count - 1))
      seed++
      return {
        ...base,
        length: base.length * (0.93 + 0.12 * noise(seed)),
        accent: noise(seed + 50) < accents ? ACCENTS[seed % ACCENTS.length] : null,
        points: Array.from({ length: RAY_POINTS }, () => ({ x: 0, y: 0 })),
      }
    }),
  })
  return [
    fan("ventral", 4, (t) => ({ at: 0.3 + t * 0.035, side: -0.9, angle: -0.95 + t * 0.22, length: 0.5 - t * 0.16 }), 0.5),
    fan("anal", 20, (t) => ({ at: 0.42 + t * 0.52, side: -0.88, angle: -1.12 + t * 0.42, length: 0.3 + 0.36 * Math.pow(t, 0.8) }), 0.5),
    fan("dorsal", 15, (t) => ({ at: 0.5 + t * 0.32, side: 0.88, angle: 1.2 - t * 0.5, length: 0.34 + 0.24 * Math.sin(t * 2.4) }), 0.45),
    fan("tail", 30, (t) => ({ at: 1, side: 0.8 - t * 1.6, angle: 1.42 - t * 2.84, length: 0.66 + 0.1 * Math.sin(t * Math.PI) }), 0.45),
    fan("pectoral", 8, (t) => ({ at: 0.31, side: -0.12 - t * 0.2, angle: 0.25 - t * 1.15, length: 0.2 + 0.05 * Math.sin(t * Math.PI) }), 0),
  ]
}

export function BettaFish() {
  const ref = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = ref.current
    const panel = canvas?.parentElement
    const ctx = canvas?.getContext("2d")
    if (!canvas || !panel || !ctx) return
    const c = ctx

    const still = window.matchMedia("(prefers-reduced-motion: reduce)")
    const pointer = { x: 0, y: 0, movedAt: -Infinity }
    const light = { x: 0, y: 0 }
    const fins = buildFins()
    /** Hasil gambar yang tidak berubah: dasar laut dan peredup di balik tulisan. */
    const reef = document.createElement("canvas")
    const veil = document.createElement("canvas")

    let width = 0
    let height = 0
    let size = 0
    let spine: Point[] = []
    let forward: Point[] = []
    let heading = 0
    let speed = 0
    let phase = 0
    let spread = 1
    /** 1 = menghadap kanan, -1 = menghadap kiri. Di antaranya ikan sedang berbalik. */
    let facing = 1
    let facingGoal = 1
    let time = 0
    let specks: Speck[] = []
    let bubbles: Speck[] = []
    let ripples: { x: number; y: number; age: number }[] = []
    let frame = 0
    let last = 0
    let visible = true

    /** Titik di badan ikan: `at` dari mulut ke ekor, `side` dari perut ke punggung. */
    function onBody(at: number, side: number): Point {
      const f = clamp(at, 0, 1) * (SPINE - 1)
      const i = Math.min(SPINE - 2, Math.floor(f))
      const t = f - i
      const dx = mix(forward[i].x, forward[i + 1].x, t)
      const dy = mix(forward[i].y, forward[i + 1].y, t)
      const reach = side * sample(side > 0 ? BACK : BELLY, at) * size * facing
      return {
        x: mix(spine[i].x, spine[i + 1].x, t) + dy * reach,
        y: mix(spine[i].y, spine[i + 1].y, t) - dx * reach,
      }
    }

    function updateForward() {
      forward = spine.map((_, i) => {
        const a = spine[Math.max(0, i - 1)]
        const b = spine[Math.min(SPINE - 1, i + 1)]
        const d = Math.hypot(a.x - b.x, a.y - b.y) || 1
        return { x: (a.x - b.x) / d, y: (a.y - b.y) / d }
      })
    }

    function moveFins(dt: number, snap = false) {
      for (const fin of fins) {
        fin.rays.forEach((ray, r) => {
          const root = onBody(ray.at, ray.side)
          const d = forward[Math.round(ray.at * (SPINE - 1))]
          const gap = (ray.length * size) / (RAY_POINTS - 1)
          ray.points[0] = root
          for (let j = 1; j < RAY_POINTS; j++) {
            const far = j / (RAY_POINTS - 1)
            const wave = Math.sin(phase * 0.8 - j * 0.75 + r * 0.32) * 0.2 * far
            let angle = ray.angle
            if (fin.kind === "tail") angle *= spread
            if (fin.kind === "pectoral") angle += Math.sin(phase * 1.5) * 0.4
            angle += wave
            const back = Math.cos(angle)
            const up = Math.sin(angle) * facing
            const before = ray.points[j - 1]
            const point = ray.points[j]
            const goalX = before.x + (-d.x * back + d.y * up) * gap
            const goalY = before.y + (-d.y * back - d.x * up) * gap
            const ease = snap ? 1 : 1 - Math.exp(-dt * mix(22, 6, far))
            point.x += (goalX - point.x) * ease
            point.y += (goalY - point.y) * ease
            const dx = point.x - before.x
            const dy = point.y - before.y
            const long = Math.hypot(dx, dy) || 1
            point.x = before.x + (dx / long) * gap
            point.y = before.y + (dy / long) * gap
          }
        })
      }
    }

    function swim(now: number, dt: number) {
      time += dt
      const active = now - pointer.movedAt < IDLE_AFTER
      const goal = active
        ? pointer
        : {
            x: width * (0.5 + 0.36 * Math.sin(time * 0.31 + 0.9)),
            y: height * (0.5 + 0.36 * Math.sin(time * 0.47 + 2.2)),
          }
      const pull = 1 - Math.exp(-dt * (active ? 14 : 1.4))
      light.x += (goal.x - light.x) * pull
      light.y += (goal.y - light.y) * pull

      const head = spine[0]
      const dx = light.x - head.x
      const dy = light.y - head.y
      const distance = Math.hypot(dx, dy)
      // Melambat saat hampir sampai supaya tidak berputar-putar di tempat.
      const near = clamp((distance - size * 0.12) / (size * 0.6), 0, 1)
      const wanted = 14 + near * clamp(distance * 1.9, 40, size * 3)
      speed += (wanted - speed) * Math.min(1, dt * 3)
      const bend = turn(heading, Math.atan2(dy, dx))
      const agility = mix(0.5, 3.8, near)
      heading += clamp(bend * 3.2, -agility, agility) * dt
      head.x += Math.cos(heading) * speed * dt
      head.y += Math.sin(heading) * speed * dt
      phase += dt * (2.6 + (speed / size) * 3.2)

      if (Math.cos(heading) > 0.22) facingGoal = 1
      if (Math.cos(heading) < -0.22) facingGoal = -1
      facing += clamp(facingGoal - facing, -dt * 4.2, dt * 4.2)
      const open = clamp(1.05 - (speed / size) * 0.2, 0.58, 1)
      spread += (open - spread) * Math.min(1, dt * 2.5)

      const gap = size / (SPINE - 1)
      let previous = heading + Math.sin(phase) * 0.07
      for (let i = 1; i < SPINE; i++) {
        const front = spine[i - 1]
        const joint = spine[i]
        const raw = Math.atan2(front.y - joint.y, front.x - joint.x)
        const sway = Math.sin(phase - i * 0.35) * 0.012 * i
        const angle = previous + clamp(turn(previous, raw + sway * 0.3), -0.13, 0.13)
        joint.x = front.x - Math.cos(angle) * gap
        joint.y = front.y - Math.sin(angle) * gap
        previous = angle
      }
      updateForward()
      moveFins(dt)

      for (const s of specks) {
        s.y -= s.speed * dt
        s.x += Math.sin(time * 0.6 + s.drift) * 4 * dt
        if (s.y < -5) s.y = height + 5
      }
      if (bubbles.length < 14 && Math.random() < dt * 1.1) {
        const mouth = spine[0]
        bubbles.push({ x: mouth.x, y: mouth.y, r: 1.2 + Math.random() * 2.6, speed: 26 + Math.random() * 26, drift: Math.random() * 6 })
      }
      for (const b of bubbles) {
        b.y -= b.speed * dt
        b.x += Math.sin(time * 3 + b.drift) * 9 * dt
      }
      bubbles = bubbles.filter((b) => b.y > -8)
      ripples = ripples.filter((r) => (r.age += dt) < 1.3)
    }

    function trace(points: Point[], from = 0) {
      c.moveTo(points[from].x, points[from].y)
      for (let i = from + 1; i < points.length - 1; i++) {
        const next = points[i + 1]
        c.quadraticCurveTo(points[i].x, points[i].y, (points[i].x + next.x) / 2, (points[i].y + next.y) / 2)
      }
      const end = points[points.length - 1]
      c.lineTo(end.x, end.y)
    }

    function drawFin(fin: Fin) {
      const { rays, kind } = fin
      const center = rays[Math.floor(rays.length / 2)].points[0]
      const reach = Math.max(...rays.map((ray) => ray.length)) * size * 1.12
      const color = c.createRadialGradient(center.x, center.y, 0, center.x, center.y, reach)
      color.addColorStop(0, "#0c3f6e")
      color.addColorStop(0.4, "#1080ab")
      color.addColorStop(0.78, "#27b4d0")
      color.addColorStop(1, "#8be4ec")

      // Selaput di antara jari-jari: makin terlipat, makin pekat.
      c.fillStyle = color
      for (let i = 0; i < rays.length - 1; i++) {
        const a = rays[i].points
        const b = rays[i + 1].points
        const tipA = a[RAY_POINTS - 1]
        const tipB = b[RAY_POINTS - 1]
        const open = Math.hypot(tipA.x - tipB.x, tipA.y - tipB.y) / (size * 0.075)
        c.globalAlpha = clamp(0.62 - open * 0.17, 0.26, 0.6) * (kind === "pectoral" ? 0.7 : 1)
        c.beginPath()
        trace(a)
        const midA = a[RAY_POINTS - 2]
        const midB = b[RAY_POINTS - 2]
        c.quadraticCurveTo((midA.x + midB.x + tipA.x + tipB.x) / 4, (midA.y + midB.y + tipA.y + tipB.y) / 4, tipB.x, tipB.y)
        for (let j = RAY_POINTS - 2; j >= 0; j--) c.lineTo(b[j].x, b[j].y)
        c.closePath()
        c.fill()
      }

      c.globalCompositeOperation = "lighter"
      c.lineCap = "round"
      c.strokeStyle = color
      c.lineWidth = Math.max(0.7, size * 0.0065)
      c.globalAlpha = 0.6
      c.beginPath()
      for (const ray of rays) trace(ray.points)
      c.stroke()
      c.globalCompositeOperation = "source-over"
      c.lineWidth = Math.max(0.8, size * 0.0095)
      c.globalAlpha = 0.8
      for (const accent of ACCENTS) {
        c.strokeStyle = accent
        c.beginPath()
        for (const ray of rays) if (ray.accent === accent) trace(ray.points, RAY_POINTS - 4)
        c.stroke()
      }
      c.globalAlpha = 1
    }

    function drawBody() {
      // Saat berbalik badan terlihat dari depan: menipis, tapi tidak hilang.
      const thick = Math.max(Math.abs(facing), 0.5) / (Math.abs(facing) || 0.001)
      const steps = Array.from({ length: 19 }, (_, i) => i / 18)
      const edge = [
        ...steps.map((at) => onBody(at, thick)),
        ...steps.map((at) => onBody(at, -thick)).reverse(),
      ]
      const body = new Path2D()
      const first = edge[0]
      const end = edge[edge.length - 1]
      body.moveTo((first.x + end.x) / 2, (first.y + end.y) / 2)
      edge.forEach((p, i) => {
        const next = edge[(i + 1) % edge.length]
        body.quadraticCurveTo(p.x, p.y, (p.x + next.x) / 2, (p.y + next.y) / 2)
      })
      body.closePath()

      const top = onBody(0.42, thick)
      const bottom = onBody(0.42, -thick)
      const skin = c.createLinearGradient(top.x, top.y, bottom.x, bottom.y)
      skin.addColorStop(0, "#0b2c50")
      skin.addColorStop(0.3, "#12699a")
      skin.addColorStop(0.55, "#1c97b8")
      skin.addColorStop(0.8, "#155f8c")
      skin.addColorStop(1, "#0b2f55")
      c.fillStyle = skin
      c.fill(body)

      c.save()
      c.clip(body)

      // Sisik.
      c.lineWidth = Math.max(0.6, size * 0.006)
      for (const shine of [false, true]) {
        c.strokeStyle = shine ? "rgba(140,240,248,.62)" : "rgba(4,24,48,.5)"
        c.beginPath()
        for (let row = -4; row <= 4; row++) {
          for (let col = 0; col < 19; col++) {
            const at = 0.3 + (col + (row % 2 ? 0.5 : 0)) * 0.038
            if (at > 1.01) continue
            const side = row * 0.225
            const push = shine ? 0.006 : 0
            const a = onBody(at + push, side + 0.12)
            const m = onBody(at + 0.036 + push, side)
            const b = onBody(at + push, side - 0.12)
            c.moveTo(a.x, a.y)
            c.quadraticCurveTo(m.x, m.y, b.x, b.y)
          }
        }
        c.stroke()
      }

      // Kepala lebih gelap, dengan tutup insang.
      const nose = onBody(0, 0)
      const neck = onBody(0.36, 0)
      const face = c.createLinearGradient(nose.x, nose.y, neck.x, neck.y)
      face.addColorStop(0, "rgba(9,34,62,.95)")
      face.addColorStop(0.65, "rgba(13,62,98,.8)")
      face.addColorStop(1, "rgba(13,62,98,0)")
      c.fillStyle = face
      c.fill(body)
      const gillTop = onBody(0.24, 0.62)
      const gillMid = onBody(0.35, -0.1)
      const gillLow = onBody(0.22, -0.85)
      c.strokeStyle = "rgba(120,224,238,.6)"
      c.lineWidth = Math.max(0.8, size * 0.009)
      c.beginPath()
      c.moveTo(gillTop.x, gillTop.y)
      c.quadraticCurveTo(gillMid.x, gillMid.y, gillLow.x, gillLow.y)
      c.stroke()

      // Bercak jingga di belakang insang.
      const spot = onBody(0.325, -0.22)
      const warm = c.createRadialGradient(spot.x, spot.y, 0, spot.x, spot.y, size * 0.062)
      warm.addColorStop(0, "rgba(255,112,64,.95)")
      warm.addColorStop(0.5, "rgba(255,92,84,.6)")
      warm.addColorStop(1, "rgba(255,92,84,0)")
      c.fillStyle = warm
      c.beginPath()
      c.arc(spot.x, spot.y, size * 0.062, 0, Math.PI * 2)
      c.fill()
      c.restore()

      // Cahaya tipis di punggung, garis mulut, dan mata.
      c.strokeStyle = "rgba(126,226,240,.55)"
      c.lineWidth = Math.max(0.8, size * 0.008)
      c.beginPath()
      trace(steps.slice(1, 16).map((at) => onBody(at, thick * 0.97)))
      c.stroke()
      const lip = onBody(0.012, 0.2)
      const jaw = onBody(0.06, -0.3)
      c.strokeStyle = "rgba(3,16,32,.8)"
      c.beginPath()
      c.moveTo(lip.x, lip.y)
      c.lineTo(jaw.x, jaw.y)
      c.stroke()

      const eye = onBody(0.135, 0.3)
      const r = size * 0.031
      c.fillStyle = "#e9a23b"
      c.beginPath()
      c.arc(eye.x, eye.y, r, 0, Math.PI * 2)
      c.fill()
      c.strokeStyle = "#071c33"
      c.lineWidth = r * 0.3
      c.stroke()
      c.fillStyle = "#050d18"
      c.beginPath()
      c.arc(eye.x, eye.y, r * 0.58, 0, Math.PI * 2)
      c.fill()
      c.fillStyle = "#fff"
      c.beginPath()
      c.arc(eye.x - r * 0.22, eye.y - r * 0.28, r * 0.2, 0, Math.PI * 2)
      c.fill()
    }

    function draw() {
      c.clearRect(0, 0, width, height)
      c.drawImage(reef, 0, 0, width, height)

      c.fillStyle = "#b5e6ee"
      for (const s of specks) {
        c.globalAlpha = 0.12 + s.r * 0.14
        c.beginPath()
        c.arc(s.x, s.y, s.r, 0, Math.PI * 2)
        c.fill()
      }
      c.globalAlpha = 1

      for (const fin of fins) if (fin.kind !== "pectoral") drawFin(fin)
      drawBody()
      drawFin(fins[fins.length - 1])

      c.strokeStyle = "rgba(200,240,246,.55)"
      c.lineWidth = 1
      for (const b of bubbles) {
        c.beginPath()
        c.arc(b.x, b.y, b.r, 0, Math.PI * 2)
        c.stroke()
      }
      for (const ripple of ripples) {
        c.strokeStyle = `rgba(190,238,246,${0.5 * (1 - ripple.age / 1.3)})`
        c.lineWidth = 1.5
        c.beginPath()
        c.arc(ripple.x, ripple.y, 6 + ripple.age * 62, 0, Math.PI * 2)
        c.stroke()
      }

      // Redupkan apa pun yang lewat di balik tulisan supaya tetap terbaca.
      c.globalCompositeOperation = "destination-out"
      c.drawImage(veil, 0, 0, width, height)
      c.globalCompositeOperation = "source-over"

      const glow = c.createRadialGradient(light.x, light.y, 0, light.x, light.y, 26)
      glow.addColorStop(0, "rgba(255,255,255,1)")
      glow.addColorStop(0.13, "rgba(240,254,255,.95)")
      glow.addColorStop(0.24, "rgba(150,236,246,.3)")
      glow.addColorStop(1, "rgba(120,226,240,0)")
      c.fillStyle = glow
      c.fillRect(light.x - 26, light.y - 26, 52, 52)
    }

    function drawReef() {
      const r = reef.getContext("2d")!
      reef.width = Math.round(width)
      reef.height = Math.round(height)
      const layers: [number, number, string][] = [
        [0.2, 0.11, "rgba(9,66,84,.55)"],
        [0.12, 0.09, "rgba(4,30,46,.9)"],
        [0.055, 0.055, "rgba(2,14,24,1)"],
      ]
      layers.forEach(([base, rise, color], layer) => {
        r.fillStyle = color
        r.beginPath()
        r.moveTo(0, height)
        for (let x = 0; x <= width + 6; x += 6) {
          const bump =
            Math.sin(x * 0.011 + layer * 2.3) * 0.5 +
            Math.sin(x * 0.031 + layer * 4.1) * 0.28 +
            Math.sin(x * 0.083 + layer) * 0.12 +
            noise(x + layer * 991) * 0.1
          r.lineTo(x, height * (1 - base - rise * bump))
        }
        r.lineTo(width, height)
        r.closePath()
        r.fill()
      })
    }

    function drawVeil(ratio: number, box: DOMRect) {
      const v = veil.getContext("2d")!
      veil.width = canvas!.width
      veil.height = canvas!.height
      v.setTransform(ratio, 0, 0, ratio, 0, 0)
      const range = document.createRange()
      // Digambar di luar layar lalu diambil bayangannya, jadi tepinya lembut.
      const away = width + 200
      v.shadowColor = "rgba(0,0,0,.66)"
      v.shadowBlur = 20 * ratio
      v.shadowOffsetX = away * ratio
      v.beginPath()
      for (const child of Array.from(panel!.children)) {
        if (child === canvas) continue
        const words = document.createTreeWalker(child, NodeFilter.SHOW_TEXT)
        while (words.nextNode()) {
          range.selectNodeContents(words.currentNode)
          for (const line of Array.from(range.getClientRects())) {
            v.rect(line.left - box.left - 8 - away, line.top - box.top - 3, line.width + 16, line.height + 6)
          }
        }
      }
      v.fill()
    }

    function reset() {
      size = clamp(Math.min(width * 0.33, height * 0.37), 70, 230)
      heading = -0.25
      facing = facingGoal = 1
      speed = 30
      bubbles = []
      spine = Array.from({ length: SPINE }, (_, i) => ({
        x: width * 0.72 - (i * size) / (SPINE - 1),
        y: height * (height < 360 ? 0.5 : 0.24) + i * 2,
      }))
      light.x = width * 0.86
      light.y = spine[0].y - size * 0.12
      updateForward()
      moveFins(0, true)
      specks = Array.from({ length: Math.round(clamp((width * height) / 9000, 14, 50)) }, (_, i) => ({
        x: noise(i) * width,
        y: noise(i + 300) * height,
        r: 0.5 + noise(i + 600) * 1.1,
        speed: 3 + noise(i + 900) * 9,
        drift: i,
      }))
    }

    function resize() {
      const box = panel!.getBoundingClientRect()
      const changed = Math.abs(box.width - width) > 1 || Math.abs(box.height - height) > 1
      width = box.width
      height = box.height
      if (!width || !height) return
      const ratio = Math.min(window.devicePixelRatio || 1, 2)
      canvas!.width = Math.round(width * ratio)
      canvas!.height = Math.round(height * ratio)
      c.setTransform(ratio, 0, 0, ratio, 0, 0)
      if (changed) reset()
      drawReef()
      drawVeil(ratio, box)
      draw()
    }

    function tick(now: number) {
      const dt = clamp((now - last) / 1000, 0, 0.04)
      last = now
      if (width && height) {
        swim(now, dt)
        draw()
      }
      frame = requestAnimationFrame(tick)
    }

    /** Animasi berhenti total saat tab ditutup atau panel tidak terlihat. */
    function sync() {
      cancelAnimationFrame(frame)
      if (visible && !document.hidden && !still.matches) {
        last = performance.now()
        frame = requestAnimationFrame(tick)
      }
    }

    function follow(clientX: number, clientY: number) {
      const box = canvas!.getBoundingClientRect()
      pointer.x = clamp(clientX - box.left, 16, Math.max(16, width - 16))
      pointer.y = clamp(clientY - box.top, 16, Math.max(16, height - 16))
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

    let mounted = true
    const sizes = new ResizeObserver(resize)
    const views = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting
      sync()
    })
    resize()
    sync()
    // Letak tulisan bisa bergeser setelah font selesai dimuat.
    document.fonts?.ready.then(() => mounted && resize())
    sizes.observe(panel)
    views.observe(canvas)
    window.addEventListener("pointermove", onMouse, { passive: true })
    window.addEventListener("touchmove", onTouch, { passive: true })
    panel.addEventListener("pointerdown", onPress)
    document.addEventListener("visibilitychange", sync)
    still.addEventListener("change", sync)

    return () => {
      mounted = false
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

  return <canvas ref={ref} className="betta" aria-hidden="true" />
}
