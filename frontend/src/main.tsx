import "@fontsource/be-vietnam-pro/400.css";
import "@fontsource/be-vietnam-pro/500.css";
import "@fontsource/be-vietnam-pro/600.css";
import "@fontsource/be-vietnam-pro/700.css";
import "@mantine/core/styles.css";
import "leaflet/dist/leaflet.css";
import "./styles.css";
import { createTheme, MantineProvider } from "@mantine/core";
import { createRoot } from "react-dom/client";
import { App } from "./App";

const theme = createTheme({
  fontFamily: '"Be Vietnam Pro", system-ui, sans-serif',
  headings: { fontFamily: '"Be Vietnam Pro", system-ui, sans-serif', fontWeight: "700" },
  colors: { leaf: ["#eefaf3", "#dff3e8", "#bde6cf", "#95d8b3", "#6cc897", "#43b27b", "#23935f", "#1c7a50", "#17633f", "#0f4a2f"] },
  primaryColor: "leaf",
  primaryShade: 7,
  defaultRadius: "md",
});

createRoot(document.getElementById("root")!).render(
  <MantineProvider theme={theme} forceColorScheme="light"><App /></MantineProvider>,
);
