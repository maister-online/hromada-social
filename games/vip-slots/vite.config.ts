import {defineConfig} from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import fs from 'node:fs';import path from 'node:path';import {fileURLToPath} from 'node:url';
const projectRoot=path.dirname(fileURLToPath(import.meta.url));
const outputDir=path.resolve(projectRoot,'../../public/games/vip-slots');
export default defineConfig({root:projectRoot,base:'/hromada-social/games/vip-slots/',plugins:[react(),tailwindcss(),{name:'copy-slot-assets',apply:'build',closeBundle(){const src=path.resolve(projectRoot,'src/assets');const dest=path.resolve(outputDir,'src/assets');if(fs.existsSync(src))fs.cpSync(src,dest,{recursive:true,force:true});}}],resolve:{alias:{'@':projectRoot}},build:{outDir:outputDir,emptyOutDir:true}});
