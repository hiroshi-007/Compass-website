import React, { useEffect } from 'react';
import { initSmoothScroll } from './utils/smoothScroll.js';
import Navigation from './components/Navigation.jsx';
import Hero from './components/scenes/Hero.jsx';
import WhyCompass from './components/sections/WhyCompass.jsx';
import PackageUniverse from './components/sections/PackageUniverse.jsx';
import SearchExperience from './components/sections/SearchExperience.jsx';
import InstallationExperience from './components/sections/InstallationExperience.jsx';
import ScreenshotShowcase from './components/sections/ScreenshotShowcase.jsx';
import PracticalInfo from './components/sections/PracticalInfo.jsx';
import FAQ from './components/sections/FAQ.jsx';
import DownloadSection from './components/sections/DownloadSection.jsx';
import Ending from './components/sections/Ending.jsx';
import Footer from './components/Footer.jsx';

export default function App() {
  useEffect(() => initSmoothScroll(), []);

  return (
    <>
      <a href="#main" className="skip-link">Skip to content</a>
      <Navigation />
      <Hero />
      <main id="main">
        <WhyCompass />
        <PackageUniverse />
        <SearchExperience />
        <InstallationExperience />
        <ScreenshotShowcase />
        <PracticalInfo />
        <FAQ />
        <DownloadSection />
        <Ending />
      </main>
      <Footer />
    </>
  );
}
