import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { viteSingleFile } from 'vite-plugin-singlefile'

// `npm run build` makes the normal site (dist).
// `npm run build:file` makes one self-contained index.html (dist-file) to send to people.
export default defineConfig(({ mode }) => ({
  plugins: mode === 'file' ? [react(), viteSingleFile()] : [react()],
  build: { outDir: mode === 'file' ? 'dist-file' : 'dist' },
}))
