import ReactGA from "react-ga4";

export const GA_MEASUREMENT_ID = import.meta.env.VITE_GA_MEASUREMENT_ID ?? "G-25CEMG7DB1";

let isInitialized = false;

export const initGA = () => {
  if (!import.meta.env.PROD || isInitialized || !GA_MEASUREMENT_ID) return;
  ReactGA.initialize(GA_MEASUREMENT_ID);
  isInitialized = true;
};

export const trackPageView = (path: string) => {
  if (!import.meta.env.PROD || !isInitialized) return;
  ReactGA.send({ hitType: "pageview", page: path });
};

export const trackEvent = (category: string, action: string, label?: string) => {
  if (!import.meta.env.PROD || !isInitialized) return;
  ReactGA.event({
    category,
    action,
    label,
  });
};
