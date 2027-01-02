
import React from "react";
import { useNavigate } from "react-router-dom";

import Hero from "../components/Hero";
import About from "../components/About";
import Services from "../components/Services";
import Industries from "../components/Industries";
import Technologies from "../components/Technologies";
import Projects from "../components/Projects";
import Benefits from "../components/Benefits";
import Brands from "../components/Brands";
import Blog from "../components/Blog";
import HowItWorks from "../components/HowItWorks";

const Home = () => {
  const navigate = useNavigate();

  return (
    <>
      <main className="overflow-x-hidden">
        <Hero />

        {/* Start Freelancing Feature */}
        <section className="flex justify-center py-8">
          <button
            onClick={() => navigate("/start-freelancing")}
            className="rounded-lg bg-black px-6 py-3 font-semibold text-white transition hover:bg-gray-800"
          >
            Start Freelancing
          </button>
        </section>

        <About />
        <HowItWorks />
        <Services />
        <Industries />
        <Technologies />
        <Projects />
        <Benefits />
        <Brands />
        <Blog />
      </main>
    </>
  );
};

export default Home;