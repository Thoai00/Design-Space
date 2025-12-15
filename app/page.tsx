// app/page.tsx

"use client";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { useState, useEffect } from "react"; // 1. Import useState and useEffect

// Define the structure for a single particle's calculated style
interface ParticleStyle {
  left: string;
  top: string;
  animationDelay: string;
  animationDuration: string;
}

// Initial state for particles: an empty array. This prevents Math.random() from running on the server.
const INITIAL_PARTICLES: ParticleStyle[] = [];
const PARTICLE_COUNT = 20;

// Function to generate the random styles (client-side only)
const generateParticles = (count: number): ParticleStyle[] => {
  return [...Array(count)].map(() => ({
    left: `${Math.random() * 100}%`,
    top: `${Math.random() * 100}%`,
    animationDelay: `${Math.random() * 5}s`,
    animationDuration: `${3 + Math.random() * 4}s`,
  }));
};

export default function Home() {
  const router = useRouter();
  
  // 2. State to hold particle styles, initialized to an empty array
  const [particleStyles, setParticleStyles] = useState<ParticleStyle[]>(INITIAL_PARTICLES);

  // 3. useEffect to generate and set the random values ONLY on the client mount
  useEffect(() => {
    // This code runs only in the browser after the initial render (hydration)
    setParticleStyles(generateParticles(PARTICLE_COUNT));
  }, []); // Empty dependency array means it runs only once on mount

  const handleLaunchClick = () => {
    // This correctly navigates to the visualizer route
    router.push("/visualizer"); 
  };

  return (
    // Outer container with animated gradient background
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden bg-gray-900 font-sans">
      
      {/* --- Animated Background Layer --- */}
      <div className="absolute inset-0 overflow-hidden">
        {/* Main gradient orbs */}
        <div className="absolute -top-40 -left-40 h-80 w-80 animate-pulse rounded-full bg-gradient-to-r from-pink-600/30 via-purple-600/30 to-blue-600/30 blur-3xl"></div>
        <div className="absolute top-1/2 left-1/2 h-96 w-96 -translate-x-1/2 -translate-y-1/2 animate-pulse rounded-full bg-gradient-to-r from-blue-600/20 via-purple-600/20 to-pink-600/20 blur-3xl animate-delay-1000"></div>
        <div className="absolute -bottom-40 -right-40 h-80 w-80 animate-pulse rounded-full bg-gradient-to-r from-purple-600/30 via-pink-600/30 to-blue-600/30 blur-3xl animate-delay-2000"></div>
        
        {/* Additional animated elements */}
        <div className="absolute top-0 h-full w-full">
          <div className="absolute top-20 right-20 h-64 w-64 animate-ping rounded-full bg-gradient-to-r from-pink-500/10 to-purple-500/10 blur-2xl animate-delay-700"></div>
          <div className="absolute bottom-20 left-20 h-48 w-48 animate-bounce rounded-full bg-gradient-to-r from-blue-500/10 to-cyan-500/10 blur-2xl animate-delay-300"></div>
        </div>
        
        {/* Animated grid overlay */}
        <div className="absolute inset-0 bg-[linear-gradient(to_right,#4f4f4f2e_1px,transparent_1px),linear-gradient(to_bottom,#4f4f4f2e_1px,transparent_1px)] bg-[size:4rem_4rem] [mask-image:radial-gradient(ellipse_80%_50%_at_50%_0%,#000_70%,transparent_110%)]"></div>
        
        {/* FIX: Floating particles - uses client-side state (particleStyles) */}
        <div className="absolute inset-0">
          {/* Loop over the state calculated in useEffect */}
          {particleStyles.map((style, i) => (
            <div
              key={i}
              className="absolute h-[1px] w-[1px] animate-float rounded-full bg-white"
              style={style} // Apply the safe, client-generated style object
            ></div>
          ))}
        </div>
      </div>

      {/* Main content container */}
      <main className="relative z-10 mx-auto flex w-full max-w-5xl flex-col items-center justify-center px-4 py-20 sm:px-8 md:py-32">
        
        {/* Logo/Branding Element */}
        <div className="mb-12 animate-fade-in">
          <Image
            className="invert brightness-200 filter"
            src="/next.svg"
            alt="Thwi Chak's Project Logo"
            width={140}
            height={28}
            priority
          />
        </div>

        {/* Hero Text Content */}
        <div className="flex flex-col items-center gap-6 text-center">
          
          {/* Main Headline */}
          <h1 className="max-w-4xl animate-slide-up text-5xl font-extrabold leading-tight tracking-tighter text-white sm:text-6xl md:text-7xl">
            The Ultimate <span className="bg-gradient-to-r from-pink-500 via-purple-500 to-blue-500 bg-clip-text text-transparent">Color Sandbox</span>.
          </h1>
          
          {/* Subheading */}
          <p className="max-w-2xl animate-slide-up text-xl leading-relaxed text-gray-300 mt-4 animate-delay-150">
            Experiment freely with walls, floors, and furniture—no commitment, just pure design.
          </p>
          
          {/* Single CTA Button Container */}
          <div className="mt-12 animate-slide-up animate-delay-300">
            {/* Primary "Launch" Button with gradient and hover effects */}
            <button
              onClick={handleLaunchClick}
              className="group relative flex h-16 items-center justify-center rounded-2xl bg-gradient-to-r from-pink-600 via-purple-600 to-blue-600 px-10 text-lg font-semibold text-white shadow-2xl transition-all duration-500 hover:scale-105 hover:shadow-3xl hover:shadow-purple-500/30 active:scale-95"
            >
              <span className="relative z-10 flex items-center gap-2">
                Design Your Space
                <svg 
                  className="h-5 w-5 transition-transform duration-300 group-hover:translate-x-1" 
                  fill="none" 
                  viewBox="0 0 24 24" 
                  stroke="currentColor"
                >
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7l5 5m0 0l-5 5m5-5H6" />
                </svg>
              </span>
              <div className="absolute inset-0 rounded-2xl bg-gradient-to-r from-pink-500 via-purple-500 to-blue-500 opacity-0 blur-xl transition-opacity duration-500 group-hover:opacity-50"></div>
            </button>
          </div>
        </div>
      </main>

      
      <footer className="absolute mt-2 bottom-8 w-full animate-fade-in animate-delay-1000 px-4 sm:px-8"> 
        <div className="flex flex-col items-center justify-center">
          <div className="relative group">
            {/* Animated border effect */}
            <div className="absolute -inset-1 rounded-lg bg-gradient-to-r from-pink-600 via-purple-600 to-blue-600 opacity-70 blur-lg transition-all duration-500 group-hover:opacity-100"></div>
            
            {/* Name container */}
            <div className="relative rounded-lg bg-gray-900/80 backdrop-blur-sm px-8 py-4 border border-gray-800">
              <p className="text-sm font-medium text-gray-300">
                Develop by
              </p>
              <div className="mt-1 flex items-center justify-center gap-2">
                <span className="bg-gradient-to-r from-pink-500 via-purple-500 to-blue-500 bg-clip-text text-transparent font-bold text-xl tracking-wide animate-gradient bg-[length:200%_auto] animate-shimmer">
                  Thwi Chak
                </span>
              </div>
              
            </div>
          </div>
        </div>
      </footer>

      {/* Add custom styles for animations */}
      <style jsx>{`
        /* --- Keyframes for all animations --- */
        @keyframes fade-in {
          from { opacity: 0; }
          to { opacity: 1; }
        }
        
        @keyframes slide-up {
          from { 
            opacity: 0;
            transform: translateY(20px);
          }
          to { 
            opacity: 1;
            transform: translateY(0);
          }
        }
        
        @keyframes float {
          0%, 100% { 
            transform: translateY(0) rotate(0deg);
            opacity: 0.3;
          }
          50% { 
            transform: translateY(-20px) rotate(180deg);
            opacity: 0.7;
          }
        }
        
        @keyframes gradient {
          0% { background-position: 0% 50%; }
          50% { background-position: 100% 50%; }
          100% { background-position: 0% 50%; }
        }
        
        @keyframes shimmer {
          0% { background-position: -200% center; }
          100% { background-position: 200% center; }
        }
        
        .animate-fade-in {
          animation: fade-in 1s ease-out forwards;
        }
        
        .animate-slide-up {
          animation: slide-up 0.8s ease-out forwards;
        }
        
        .animate-float {
          animation: float 5s ease-in-out infinite;
        }
        
        .animate-gradient {
          animation: gradient 3s ease infinite;
        }
        
        .animate-shimmer {
          animation: shimmer 2s ease-in-out infinite;
        }
        
        .animate-delay-150 {
          animation-delay: 150ms;
        }
        
        .animate-delay-300 {
          animation-delay: 300ms;
        }
        
        .animate-delay-700 {
          animation-delay: 700ms;
        }
        
        .animate-delay-1000 {
          animation-delay: 1000ms;
        }
        
        .animate-delay-2000 {
          animation-delay: 2000ms;
        }
      `}</style>
    </div>
  );
}