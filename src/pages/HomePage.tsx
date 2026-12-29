import React, { useEffect } from "react";
import { Helmet } from "react-helmet";
import { useLocation } from "react-router-dom";
import Hero from "@/components/Hero";
import Projects from "@/components/Projects";
import Experience from "@/components/Experience";
import Skills from "@/components/Skills";

const HomePage: React.FC = () => {
  const location = useLocation();

  useEffect(() => {
    // Handle hash navigation when component mounts or location changes
    if (location.hash) {
      // Small delay to ensure the page is fully rendered and animations are complete
      const timeoutId = setTimeout(() => {
        const element = document.querySelector(location.hash);
        if (element) {
          element.scrollIntoView({ behavior: "smooth" });
        }
      }, 200);

      return () => clearTimeout(timeoutId);
    }
  }, [location.hash]);

  return (
    <>
      <Helmet>
        <title>Mohanraj Parthasarathy - Lead Engineer</title>
        <meta
          name="description"
          content="Mohanraj Parthasarathy is a Lead Engineer in Chennai who builds Java, Spring Boot and React systems for manufacturing."
        />
        <meta
          name="keywords"
          content="lead engineer, Java, Spring Boot, React, manufacturing software, Chennai, portfolio"
        />
        <meta name="author" content="Mohanraj Parthasarathy" />
        <meta
          property="og:title"
          content="Mohanraj Parthasarathy - Lead Engineer"
        />
        <meta
          property="og:description"
          content="Java, Spring Boot and React systems for manufacturing"
        />
        <meta property="og:type" content="website" />
      </Helmet>

      <main>
        <Hero />
        <Projects />
        <Experience />
        <Skills />
      </main>
    </>
  );
};

export default HomePage;
