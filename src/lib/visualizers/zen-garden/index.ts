import * as THREE from 'three'
import type { VisualizerPlugin } from '../types'
import type { AudioAnalysisData } from '@/types/visualizer'

// Color palettes that shift with tension
const CALM_PALETTE = {
  background: new THREE.Color(0xf5e6c8),
  fog: new THREE.Color(0xf5e6c8),
  sand: new THREE.Color(0xe8d5a8),
  sandAlt: new THREE.Color(0xdfc99e),
  stone: new THREE.Color(0x8a8278),
  water: new THREE.Color(0x7aacb8),
  particle: new THREE.Color(0xfff8e7),
  ambient: new THREE.Color(0xffeedd),
  sun: new THREE.Color(0xfff5e0),
}

const TENSE_PALETTE = {
  background: new THREE.Color(0x2a2535),
  fog: new THREE.Color(0x2a2535),
  sand: new THREE.Color(0x4a3f55),
  sandAlt: new THREE.Color(0x3d3348),
  stone: new THREE.Color(0x5a5068),
  water: new THREE.Color(0x4a6a8a),
  particle: new THREE.Color(0xb8a0d8),
  ambient: new THREE.Color(0x8877aa),
  sun: new THREE.Color(0xaa99cc),
}

function lerpColor(a: THREE.Color, b: THREE.Color, t: number): THREE.Color {
  return new THREE.Color().lerpColors(a, b, t)
}

export class ZenGardenVisualizer implements VisualizerPlugin {
  readonly id = 'zen-garden'
  readonly name = 'Zen Garden'
  readonly description = 'Meditative sand, stones, and water responding to audio'

  private scene!: THREE.Scene
  private camera!: THREE.PerspectiveCamera
  private renderer!: THREE.WebGLRenderer

  // Scene elements
  private sandPlane!: THREE.Mesh
  private sandGeometry!: THREE.PlaneGeometry
  private sandMaterial!: THREE.MeshStandardMaterial
  private stones: THREE.Mesh[] = []
  private waterPool!: THREE.Mesh
  private waterMaterial!: THREE.MeshPhysicalMaterial
  private particles!: THREE.Points
  private particlePositions!: Float32Array
  private particleVelocities!: Float32Array
  private particleMaterial!: THREE.PointsMaterial
  private rakeLines!: THREE.LineSegments
  private ambientLight!: THREE.AmbientLight
  private sunLight!: THREE.DirectionalLight

  // Camera
  private cameraAngle = 0
  private cameraRadius = 18
  private cameraHeight = 12
  private targetCameraHeight = 12

  // Animation state
  private waterTime = 0
  private sandDisplacement = 0

  init(container: HTMLElement): void {
    const width = container.clientWidth
    const height = container.clientHeight

    // Scene
    this.scene = new THREE.Scene()
    this.scene.background = CALM_PALETTE.background.clone()
    this.scene.fog = new THREE.FogExp2(CALM_PALETTE.fog.clone(), 0.015)

    // Camera
    this.camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 200)
    this.camera.position.set(0, this.cameraHeight, this.cameraRadius)
    this.camera.lookAt(0, 0, 0)

    // Renderer
    this.renderer = new THREE.WebGLRenderer({ antialias: true })
    this.renderer.setSize(width, height)
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
    this.renderer.shadowMap.enabled = true
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping
    this.renderer.toneMappingExposure = 1.2
    container.appendChild(this.renderer.domElement)

    // Lighting
    this.ambientLight = new THREE.AmbientLight(CALM_PALETTE.ambient, 0.6)
    this.scene.add(this.ambientLight)

    this.sunLight = new THREE.DirectionalLight(CALM_PALETTE.sun, 1.2)
    this.sunLight.position.set(8, 15, 8)
    this.sunLight.castShadow = true
    this.sunLight.shadow.mapSize.width = 1024
    this.sunLight.shadow.mapSize.height = 1024
    this.sunLight.shadow.camera.near = 0.5
    this.sunLight.shadow.camera.far = 50
    this.sunLight.shadow.camera.left = -20
    this.sunLight.shadow.camera.right = 20
    this.sunLight.shadow.camera.top = 20
    this.sunLight.shadow.camera.bottom = -20
    this.scene.add(this.sunLight)

    // Add hemisphere light for softer fill
    const hemiLight = new THREE.HemisphereLight(0xfff5e0, 0x8a7962, 0.3)
    this.scene.add(hemiLight)

    this.createSandPlane()
    this.createRakeLines()
    this.createStones()
    this.createWaterPool()
    this.createParticleSystem()
  }

  private createSandPlane(): void {
    this.sandGeometry = new THREE.PlaneGeometry(40, 40, 80, 80)
    this.sandMaterial = new THREE.MeshStandardMaterial({
      color: CALM_PALETTE.sand,
      roughness: 0.95,
      metalness: 0.0,
      flatShading: false,
    })
    this.sandPlane = new THREE.Mesh(this.sandGeometry, this.sandMaterial)
    this.sandPlane.rotation.x = -Math.PI / 2
    this.sandPlane.receiveShadow = true
    this.scene.add(this.sandPlane)
  }

  private createRakeLines(): void {
    // Create concentric circular rake patterns
    const points: number[] = []
    const rakeCount = 8
    for (let r = 0; r < rakeCount; r++) {
      const radius = 3 + r * 1.8
      const segments = 64
      for (let i = 0; i < segments; i++) {
        const angle1 = (i / segments) * Math.PI * 2
        const angle2 = ((i + 1) / segments) * Math.PI * 2
        points.push(
          Math.cos(angle1) * radius, 0.02, Math.sin(angle1) * radius,
          Math.cos(angle2) * radius, 0.02, Math.sin(angle2) * radius,
        )
      }
    }

    const geometry = new THREE.BufferGeometry()
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(points, 3))
    const material = new THREE.LineBasicMaterial({
      color: CALM_PALETTE.sandAlt,
      transparent: true,
      opacity: 0.4,
    })
    this.rakeLines = new THREE.LineSegments(geometry, material)
    this.scene.add(this.rakeLines)
  }

  private createStones(): void {
    const stoneConfigs = [
      { pos: [-3, 0.6, -2], scale: [1.2, 0.8, 1.0] },
      { pos: [-3.5, 0.4, -1], scale: [0.7, 0.5, 0.8] },
      { pos: [4, 0.5, 3], scale: [0.9, 0.6, 1.1] },
      { pos: [5, 0.3, 2.5], scale: [0.5, 0.4, 0.5] },
      { pos: [-1, 0.7, 5], scale: [1.0, 0.9, 0.8] },
      { pos: [2, 0.4, -4], scale: [0.6, 0.5, 0.7] },
      { pos: [-5, 0.5, 4], scale: [0.8, 0.6, 0.9] },
    ]

    for (const config of stoneConfigs) {
      const geometry = new THREE.DodecahedronGeometry(1, 1)
      // Slightly randomize vertices for organic look
      const posAttr = geometry.attributes.position
      for (let i = 0; i < posAttr.count; i++) {
        posAttr.setX(i, posAttr.getX(i) + (Math.random() - 0.5) * 0.15)
        posAttr.setY(i, posAttr.getY(i) + (Math.random() - 0.5) * 0.15)
        posAttr.setZ(i, posAttr.getZ(i) + (Math.random() - 0.5) * 0.15)
      }
      geometry.computeVertexNormals()

      const material = new THREE.MeshStandardMaterial({
        color: CALM_PALETTE.stone,
        roughness: 0.85,
        metalness: 0.05,
      })

      const stone = new THREE.Mesh(geometry, material)
      stone.position.set(...config.pos as [number, number, number])
      stone.scale.set(...config.scale as [number, number, number])
      stone.rotation.set(
        Math.random() * 0.3,
        Math.random() * Math.PI * 2,
        Math.random() * 0.2
      )
      stone.castShadow = true
      stone.receiveShadow = true
      this.stones.push(stone)
      this.scene.add(stone)
    }
  }

  private createWaterPool(): void {
    const geometry = new THREE.CircleGeometry(3, 48)
    this.waterMaterial = new THREE.MeshPhysicalMaterial({
      color: CALM_PALETTE.water,
      roughness: 0.1,
      metalness: 0.1,
      transmission: 0.6,
      thickness: 0.5,
      transparent: true,
      opacity: 0.8,
    })
    this.waterPool = new THREE.Mesh(geometry, this.waterMaterial)
    this.waterPool.rotation.x = -Math.PI / 2
    this.waterPool.position.set(0, 0.05, 0)
    this.scene.add(this.waterPool)
  }

  private createParticleSystem(): void {
    const count = 500
    this.particlePositions = new Float32Array(count * 3)
    this.particleVelocities = new Float32Array(count * 3)
    const colors = new Float32Array(count * 3)
    const sizes = new Float32Array(count)

    for (let i = 0; i < count; i++) {
      const i3 = i * 3
      // Start in a dome above the scene
      const theta = Math.random() * Math.PI * 2
      const phi = Math.random() * Math.PI * 0.5
      const r = 5 + Math.random() * 10
      this.particlePositions[i3] = Math.sin(phi) * Math.cos(theta) * r
      this.particlePositions[i3 + 1] = Math.cos(phi) * r * 0.5 + 2
      this.particlePositions[i3 + 2] = Math.sin(phi) * Math.sin(theta) * r

      this.particleVelocities[i3] = (Math.random() - 0.5) * 0.02
      this.particleVelocities[i3 + 1] = -Math.random() * 0.01
      this.particleVelocities[i3 + 2] = (Math.random() - 0.5) * 0.02

      const c = CALM_PALETTE.particle
      colors[i3] = c.r
      colors[i3 + 1] = c.g
      colors[i3 + 2] = c.b

      sizes[i] = 0.05 + Math.random() * 0.1
    }

    const geometry = new THREE.BufferGeometry()
    geometry.setAttribute('position', new THREE.BufferAttribute(this.particlePositions, 3))
    geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3))
    geometry.setAttribute('size', new THREE.BufferAttribute(sizes, 1))

    this.particleMaterial = new THREE.PointsMaterial({
      size: 0.08,
      vertexColors: true,
      transparent: true,
      opacity: 0.6,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      sizeAttenuation: true,
    })

    this.particles = new THREE.Points(geometry, this.particleMaterial)
    this.scene.add(this.particles)
  }

  update(data: AudioAnalysisData, deltaTime: number): void {
    const dt = Math.min(deltaTime, 0.05) // Cap delta to avoid jumps

    // === Camera orbit ===
    const orbitSpeed = 0.03 + data.tension * 0.08
    this.cameraAngle += dt * orbitSpeed
    this.targetCameraHeight = 10 - data.bassEnergy * 3
    this.cameraHeight += (this.targetCameraHeight - this.cameraHeight) * dt * 2

    this.camera.position.x = Math.cos(this.cameraAngle) * this.cameraRadius
    this.camera.position.z = Math.sin(this.cameraAngle) * this.cameraRadius
    this.camera.position.y = this.cameraHeight
    this.camera.lookAt(0, 0, 0)

    // === Sand displacement ===
    this.sandDisplacement += (data.bassEnergy * 0.3 - this.sandDisplacement) * dt * 3
    const posAttr = this.sandGeometry.attributes.position
    for (let i = 0; i < posAttr.count; i++) {
      const x = posAttr.getX(i)
      const y = posAttr.getY(i)
      const dist = Math.sqrt(x * x + y * y)
      const wave = Math.sin(dist * 0.5 - this.waterTime * 2) * this.sandDisplacement
      posAttr.setZ(i, wave)
    }
    posAttr.needsUpdate = true
    this.sandGeometry.computeVertexNormals()

    // === Water animation ===
    this.waterTime += dt
    const waterScale = 1 + Math.sin(this.waterTime * 2) * 0.02 * (1 + data.midEnergy * 2)
    this.waterPool.scale.set(waterScale, waterScale, 1)
    this.waterMaterial.opacity = 0.6 + data.midEnergy * 0.2

    // === Stone subtle movement ===
    for (let i = 0; i < this.stones.length; i++) {
      const stone = this.stones[i]
      const baseY = 0.3 + (i % 3) * 0.2
      stone.position.y = baseY + Math.sin(this.waterTime + i * 1.5) * 0.03 * (1 + data.amplitude)
      stone.rotation.y += dt * 0.01 * (1 + data.tension)
    }

    // === Particles ===
    const particlePos = this.particles.geometry.attributes.position
    const particleColors = this.particles.geometry.attributes.color
    const count = particlePos.count

    for (let i = 0; i < count; i++) {
      const i3 = i * 3

      // Apply velocity + audio reactivity
      this.particlePositions[i3] += this.particleVelocities[i3] + data.trebleEnergy * (Math.random() - 0.5) * 0.05
      this.particlePositions[i3 + 1] += this.particleVelocities[i3 + 1] + data.amplitude * 0.02
      this.particlePositions[i3 + 2] += this.particleVelocities[i3 + 2] + data.trebleEnergy * (Math.random() - 0.5) * 0.05

      // Reset particles that go too low or too far
      const px = this.particlePositions[i3]
      const py = this.particlePositions[i3 + 1]
      const pz = this.particlePositions[i3 + 2]
      if (py < 0 || Math.sqrt(px * px + pz * pz) > 20) {
        const theta = Math.random() * Math.PI * 2
        const r = 3 + Math.random() * 8
        this.particlePositions[i3] = Math.cos(theta) * r
        this.particlePositions[i3 + 1] = 5 + Math.random() * 8
        this.particlePositions[i3 + 2] = Math.sin(theta) * r
      }
    }
    particlePos.needsUpdate = true

    // Particle opacity reacts to amplitude
    this.particleMaterial.opacity = 0.3 + data.amplitude * 0.7
    this.particleMaterial.size = 0.06 + data.amplitude * 0.12

    // === Color palette shift ===
    const t = data.tension

    this.scene.background = lerpColor(CALM_PALETTE.background, TENSE_PALETTE.background, t)
    if (this.scene.fog instanceof THREE.FogExp2) {
      this.scene.fog.color = lerpColor(CALM_PALETTE.fog, TENSE_PALETTE.fog, t)
    }

    this.sandMaterial.color = lerpColor(CALM_PALETTE.sand, TENSE_PALETTE.sand, t)
    this.waterMaterial.color = lerpColor(CALM_PALETTE.water, TENSE_PALETTE.water, t)
    this.ambientLight.color = lerpColor(CALM_PALETTE.ambient, TENSE_PALETTE.ambient, t)
    this.sunLight.color = lerpColor(CALM_PALETTE.sun, TENSE_PALETTE.sun, t)

    // Update particle colors
    const particleColor = lerpColor(CALM_PALETTE.particle, TENSE_PALETTE.particle, t)
    for (let i = 0; i < count; i++) {
      const i3 = i * 3
      particleColors.array[i3] = particleColor.r
      particleColors.array[i3 + 1] = particleColor.g
      particleColors.array[i3 + 2] = particleColor.b
    }
    particleColors.needsUpdate = true

    // Update stone colors
    for (const stone of this.stones) {
      const mat = stone.material as THREE.MeshStandardMaterial
      mat.color = lerpColor(CALM_PALETTE.stone, TENSE_PALETTE.stone, t)
    }

    // Rake lines fade with tension
    const rakeMat = this.rakeLines.material as THREE.LineBasicMaterial
    rakeMat.color = lerpColor(CALM_PALETTE.sandAlt, TENSE_PALETTE.sandAlt, t)
    rakeMat.opacity = 0.4 - t * 0.2

    // === Render ===
    this.renderer.render(this.scene, this.camera)
  }

  resize(width: number, height: number): void {
    this.camera.aspect = width / height
    this.camera.updateProjectionMatrix()
    this.renderer.setSize(width, height)
  }

  dispose(): void {
    this.renderer.dispose()
    this.scene.traverse((obj) => {
      if (obj instanceof THREE.Mesh) {
        obj.geometry.dispose()
        if (Array.isArray(obj.material)) {
          obj.material.forEach((m) => m.dispose())
        } else {
          obj.material.dispose()
        }
      }
      if (obj instanceof THREE.Points) {
        obj.geometry.dispose()
        ;(obj.material as THREE.Material).dispose()
      }
      if (obj instanceof THREE.LineSegments) {
        obj.geometry.dispose()
        ;(obj.material as THREE.Material).dispose()
      }
    })
    this.renderer.domElement.remove()
  }
}
