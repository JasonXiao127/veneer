import React from "react";
import ReactDOM from "react-dom/client";
import { Theme } from "@astryxdesign/core/theme";
import "@astryxdesign/core/reset.css";
import "@astryxdesign/core/astryx.css";
import "./themes/veneer/veneer.css";
import "./index.css";
import App from "./App";
import { veneerTheme } from "./themes/veneer/veneer";

const root = document.getElementById("root")!;
ReactDOM.createRoot(root).render(
  <React.StrictMode>
    <Theme theme={veneerTheme} mode="dark">
      <App />
    </Theme>
  </React.StrictMode>
);
