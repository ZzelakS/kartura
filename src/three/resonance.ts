import {
  Mesh,
  OrthographicCamera,
  PlaneGeometry,
  Scene,
  ShaderMaterial,
  Vector2,
  Vector3,
  WebGLRenderer,
} from 'three'

/**
 * "Resonance": hairline gold contours that ripple outward from a point (the
 * bottle) and bend slightly toward the cursor. It is a single full-screen
 * shader: no geometry, no textures, a few dozen instructions per pixel.
 */
const vertex = /* glsl */ `
  varying vec2 vUv;
  void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }
`

const fragment = /* glsl */ `
  precision highp float;
  varying vec2 vUv;
  uniform vec2 uRes;
  uniform float uTime;
  uniform vec2 uOrigin;   // 0..1, y up
  uniform vec2 uPointer;  // 0..1, y up
  uniform float uPointerMix;
  uniform vec3 uColor;

  void main() {
    float aspect = uRes.x / uRes.y;
    vec2 p = vec2(vUv.x * aspect, vUv.y);
    vec2 o = vec2(uOrigin.x * aspect, uOrigin.y);
    vec2 m = vec2(uPointer.x * aspect, uPointer.y);
    float t = uTime;

    // A little silk in the air so the rings never look mechanical.
    p += 0.012 * vec2(sin(p.y * 9.0 + t * 0.35), cos(p.x * 8.0 + t * 0.3));

    float d = length(p - o);
    float dm = length(p - m);

    // Rings travelling outward, interfered with by a slower second source.
    float f = d * 17.0 - t * 0.32;
    f += 0.55 * sin(length(p - (o + vec2(0.42 * sin(t * 0.07), 0.2 * cos(t * 0.06)))) * 6.5 + t * 0.18);
    f += uPointerMix * 0.9 * sin(dm * 11.0 - t * 0.7) * smoothstep(0.55, 0.0, dm);

    // One-pixel antialiased line at every whole number of f.
    float g = abs(fract(f - 0.5) - 0.5) / max(fwidth(f), 1e-4);
    float line = 1.0 - clamp(g, 0.0, 1.0);

    // Strongest near the bottle, dissolving toward the edges of the screen.
    float fade = smoothstep(1.35, 0.12, d) * (0.9 + 0.1 * sin(t * 0.2));
    float alpha = line * fade * 0.78;
    gl_FragColor = vec4(uColor, alpha);
  }
`

export interface ResonanceHandle {
  /** Where the rings start, in CSS pixels relative to the container. */
  setOrigin(x: number, y: number): void
  dispose(): void
}

export function mountResonance(container: HTMLElement, reducedMotion: boolean): ResonanceHandle | null {
  let renderer: WebGLRenderer
  try {
    renderer = new WebGLRenderer({ alpha: true, antialias: false, powerPreference: 'low-power' })
  } catch {
    return null
  }
  if (!renderer.getContext()) return null

  renderer.setClearColor(0x000000, 0)
  const canvas = renderer.domElement
  canvas.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;display:block;'
  canvas.setAttribute('aria-hidden', 'true')
  container.appendChild(canvas)

  const scene = new Scene()
  const camera = new OrthographicCamera(-1, 1, 1, -1, 0, 1)
  const uniforms = {
    uRes: { value: new Vector2(1, 1) },
    uTime: { value: 18 },
    uOrigin: { value: new Vector2(0.72, 0.5) },
    uPointer: { value: new Vector2(0.5, 0.5) },
    uPointerMix: { value: 0 },
    uColor: { value: new Vector3(0.722, 0.588, 0.247) }, // brass, #B8963F
  }
  const material = new ShaderMaterial({ vertexShader: vertex, fragmentShader: fragment, uniforms, transparent: true, depthTest: false, depthWrite: false })
  // Needed for fwidth() on WebGL1 contexts; harmless on WebGL2.
  material.extensions = { ...(material.extensions ?? {}), derivatives: true } as typeof material.extensions
  scene.add(new Mesh(new PlaneGeometry(2, 2), material))

  const size = { w: 1, h: 1 }
  const origin = { x: 0.72, y: 0.5 }
  const pointer = { x: 0.5, y: 0.5, tx: 0.5, ty: 0.5, active: 0, target: 0 }
  let visible = true
  let raf = 0
  let last = performance.now()

  const resize = () => {
    const rect = container.getBoundingClientRect()
    size.w = Math.max(1, rect.width)
    size.h = Math.max(1, rect.height)
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75))
    renderer.setSize(size.w, size.h, false)
    uniforms.uRes.value.set(size.w, size.h)
  }

  const onMove = (event: PointerEvent) => {
    const rect = container.getBoundingClientRect()
    pointer.tx = (event.clientX - rect.left) / rect.width
    pointer.ty = 1 - (event.clientY - rect.top) / rect.height
    pointer.target = 1
  }
  const onLeave = () => { pointer.target = 0 }

  const frame = (now: number) => {
    raf = requestAnimationFrame(frame)
    if (!visible || document.hidden) { last = now; return }
    const dt = Math.min(0.05, (now - last) / 1000)
    last = now
    uniforms.uTime.value += dt
    const ease = 1 - Math.exp(-dt * 3.2)
    pointer.x += (pointer.tx - pointer.x) * ease
    pointer.y += (pointer.ty - pointer.y) * ease
    pointer.active += (pointer.target - pointer.active) * (1 - Math.exp(-dt * 2))
    uniforms.uPointer.value.set(pointer.x, pointer.y)
    uniforms.uPointerMix.value = pointer.active
    renderer.render(scene, camera)
  }

  resize()
  renderer.render(scene, camera)
  const observer = new ResizeObserver(() => { resize(); renderer.render(scene, camera) })
  observer.observe(container)
  const visibility = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting }, { threshold: 0 })
  visibility.observe(container)

  if (!reducedMotion) {
    window.addEventListener('pointermove', onMove, { passive: true })
    container.addEventListener('pointerleave', onLeave)
    raf = requestAnimationFrame(frame)
  }

  return {
    setOrigin(x, y) {
      origin.x = x / size.w
      origin.y = 1 - y / size.h
      uniforms.uOrigin.value.set(origin.x, origin.y)
      if (reducedMotion) renderer.render(scene, camera)
    },
    dispose() {
      cancelAnimationFrame(raf)
      observer.disconnect()
      visibility.disconnect()
      window.removeEventListener('pointermove', onMove)
      container.removeEventListener('pointerleave', onLeave)
      material.dispose()
      renderer.dispose()
      canvas.remove()
    },
  }
}
