import { defineConfig } from "vite"

export default defineConfig({
  server: {
    watch: {
      ignored: [
        "**/godot/**",
        "**/3d-game-shaders-for-beginners/**",
        "**/pixelfx/**",
        "**/recastnavigation/**",
        "**/awesome-GameDev-tool/**",
        "**/awesome-game-assets/**",
        "**/awesome-gamedev-agent-skills/**",
        "**/web-engine/**",
        "**/san_verde/**",
        "**/spark-engine/**",
        "**/ponlai/**",
        "**/dark-strands/**",
        "**/snowflow_game/**",
        "**/sky/**",
        "**/sandbox-world/**",
        "**/glTF-Sample-Assets/**",
        "**/awesome-3d-assets/**",
        "**/physics-playground/**",
        "**/DraggableRigidBody/**",
        "**/kinetic-lab/**",
        "**/PhysX-Studio/**",
        "**/react-postprocessing/**",
        "**/react-three-fiber/**",
        "**/Threejs-realistic-rendering/**",
        "**/android/**",
        "**/public/assets/**",
      ],
    },
  },
})
