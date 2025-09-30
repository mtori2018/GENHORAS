import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import path from "path";
 
 export default defineConfig({
   plugins: [react()],
   resolve: {
     alias: { "@": path.resolve(__dirname, "./src") }
   },
   server: {
     host: 'localhost', // Escucha solo en localhost por defecto
     proxy: {
       '/api': {
         // Usa la variable de entorno para el target del proxy, por defecto localhost:3005
         target: 'http://localhost:3001',
         changeOrigin: true,
         secure: false,
       },
     },
   },
   build: {
     rollupOptions: {
       output: {
         manualChunks: {
           // Vendor chunks para mejor caching
           'vendor-react': ['react', 'react-dom', 'react-router-dom'],
           'vendor-charts': ['recharts'],
           'vendor-icons': ['react-icons'],
           'vendor-utils': ['xlsx'],
 
           // Chunks por funcionalidad
           'dashboard': [
             './src/views/DashboardView.jsx',
             './src/components/dashboard/DashboardComponents.jsx',
             './src/components/dashboard/DashboardFilters.jsx'
           ],
           'puntualidad': [
             './src/features/puntualidad/pages/PuntualidadPage.jsx',
             './src/features/puntualidad/components/DistribucionPie.jsx',
             './src/features/puntualidad/components/HeatmapLlegadas.jsx'
           ],
           'modals': [
             './src/features/puntualidad/modals/BehaviorAnalysisModal.jsx',
             './src/features/puntualidad/modals/LlegadasTardiasModal.jsx',
             './src/features/puntualidad/modals/WorkerHistoryModal.jsx'
           ]
         }
       }
     },
     // Configuración de chunks
     chunkSizeWarningLimit: 1000,
     // Optimización de assets
     assetsInlineLimit: 4096,
     // Minificación
     minify: 'esbuild',
     // Source maps para debugging
     sourcemap: false
   },
   // Optimización de dependencias
   optimizeDeps: {
     include: ['react', 'react-dom', 'react-router-dom', 'recharts'],
     exclude: []
   }
 })
