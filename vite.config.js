import { defineConfig } from 'vite'
export default defineConfig({base:'./',build:{target:'es2022',assetsInlineLimit:1800000,modulePreload:false,
 reportCompressedSize:false,chunkSizeWarningLimit:2200,rollupOptions:{output:{inlineDynamicImports:true}}}})
