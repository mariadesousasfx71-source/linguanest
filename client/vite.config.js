import path from "node:path";
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

export default defineConfig({
    plugins: [react(), tailwindcss()],
    resolve: {
        // "@/components/ui/button" means "src/components/ui/button" (shadcn/ui uses this)
        alias: { "@": path.resolve(import.meta.dirname, "./src") },
    },
});
