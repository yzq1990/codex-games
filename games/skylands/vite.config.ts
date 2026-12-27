import { defineConfig } from 'vite'

export default defineConfig({
  build: {
    target: 'es2022',
    rollupOptions: {
      output: {
        // Keep the WASM physics library off the title screen's critical path.
        manualChunks(id) {
          if (id.includes('node_modules/@dimforge/')) return 'physics'
          if (id.includes('node_modules/three/build/')) return 'three'
        },
      },
    },
  },
})
