import React from "react";
import { createRoot } from "react-dom/client";
import "./app/styles/styles.css";
import "./app/styles/dashboard.css";
import "./app/styles/screens.css";
import App from "./app/App.jsx";

createRoot(document.getElementById("root")).render(<App />);
