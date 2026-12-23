import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "./styles/tokens.css";
import "./styles/ui.css";
import "./styles/arcane-card.css";
import "./styles/lobby.css";
import "./styles/home-asterian.css";
import "./styles/missions.css";
import "./styles/battle.css";
import "./styles/imperial-units.css";
import "./styles/imperial-hand.css";
import "./styles/imperial-hud.css";
import "./styles/imperial-arena.css";
import { App } from "./App";

const splash = document.getElementById("eclipse");
if (splash) {
  splash.querySelector("progress")!.value = 2;
  splash.querySelector("span")!.textContent = "Preparando cenário…";
}

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <App />
  </StrictMode>
);
