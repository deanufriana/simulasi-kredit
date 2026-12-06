import "./global.css";

import React, { Suspense, lazy, useEffect } from "react";
import { HashRouter as Router, Route, Routes, useLocation } from "react-router-dom";
import ReactDOM from "react-dom/client";

import { Layout } from "./components/Layout";
import { Loader } from "./components/Loader";
import { initGA, trackPageView } from "./lib/analytics";
import { ThemeProvider } from "./lib/theme";

const IndexPage = lazy(() => import("./pages/index"));
const JangkauanPage = lazy(() => import("./pages/jangkauan"));
const PanduanPage = lazy(() => import("./pages/panduan"));
const TentangPage = lazy(() => import("./pages/tentang"));

const App = () => {
  const location = useLocation();

  useEffect(() => {
    initGA();
  }, []);

  useEffect(() => {
    trackPageView(location.pathname + location.search);
  }, [location]);

  return (
    <Layout>
      <Suspense fallback={<Loader />}>
        <Routes>
          <Route path="/" element={<IndexPage />} />
          <Route path="/jangkauan" element={<JangkauanPage />} />
          <Route path="/panduan" element={<PanduanPage />} />
          <Route path="/tentang" element={<TentangPage />} />
          <Route path="*" element={<IndexPage />} />
        </Routes>
      </Suspense>
    </Layout>
  );
};

ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <ThemeProvider>
      <Router>
        <App />
      </Router>
    </ThemeProvider>
  </React.StrictMode>,
);
