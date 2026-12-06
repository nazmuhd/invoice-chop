import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { registerSW } from "virtual:pwa-register";
import App from "./App";
import { StudioProvider } from "./store";
import "./index.css";

registerSW({
  immediate: true,
  onOfflineReady() {
    window.dispatchEvent(new Event("app-offline-ready"));
  },
});

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <StudioProvider>
      <App />
    </StudioProvider>
  </StrictMode>
);
