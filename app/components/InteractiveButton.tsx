"use client"; // ESSENTIAL: This is the client boundary

import React from 'react';
import { useRouter } from 'next/navigation'; // Import the client-side router

interface InteractiveButtonProps {
  children: React.ReactNode;
  className: string;
  // Change onClick to an 'actionType' or 'href' that the button internally handles
  action: 'room' | 'other' | string; // Use 'action' to determine the button's behavior
}

export function InteractiveButton({ children, className, action }: InteractiveButtonProps) {
  const router = useRouter();
  
  const handleClick = () => {
    if (action === 'room') {
      alert("Launching the 3D Room Designer! (Simulating navigation)");
      // Example of actual navigation: router.push('/design/room');
    } else if (action === 'other') {
      alert("Exploring All Other Design Options! (Simulating navigation)");
      // Example of actual navigation: router.push('/design/other');
    } else {
      // If a generic link/path is passed
      router.push(action); 
    }
  };

  return (
    <button
      onClick={handleClick} // The function is defined here, within the Client Component
      className={className}
    >
      {children}
    </button>
  );
}