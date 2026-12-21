import tailwind from "@tailwindcss/vite";
export default {
  root: "client",
  plugins: [tailwind()],
  build: { outDir: "../dist", emptyOutDir: true },
};
