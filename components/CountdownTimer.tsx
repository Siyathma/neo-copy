"use client";
import { useState, useEffect, useRef } from "react";
import Image from "next/image";

// Helper function to get countdown image source
const getCountdownImageSrc = (count: number): string => {
  switch (count) {
    case 3:
      return "/count-03.png";
    case 2:
      return "/count-02.png";
    case 1:
      return "/count-01.png";
    default:
      return "/count-01.png";
  }
};

interface CountdownTimerProps {
  onComplete?: () => void;
  onGo?: () => void;
}

export default function CountdownTimer({
  onComplete,
  onGo,
}: CountdownTimerProps) {
  const [count, setCount] = useState(3);
  const [showGo, setShowGo] = useState(false);
  const [isActive, setIsActive] = useState(true);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  // Initialize audio on mount and play continuously during countdown
  useEffect(() => {
    audioRef.current = new Audio("/countdown.mp3");
    audioRef.current.volume = 0.7; // Set volume to 70%
    audioRef.current.loop = true; // Loop the audio continuously

    // Start playing the audio immediately when countdown begins
    const playAudio = async () => {
      try {
        await audioRef.current?.play();
      } catch (error) {
        console.log("Audio playback failed:", error);
      }
    };

    playAudio();

    return () => {
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current = null;
      }
    };
  }, []);

  // Stop audio when countdown completes
  useEffect(() => {
    if (!isActive && audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
    }
  }, [isActive]);

  useEffect(() => {
    if (!isActive) return;

    const timer = setInterval(() => {
      setCount((prevCount) => {
        if (prevCount > 1) {
          return prevCount - 1;
        } else if (prevCount === 1) {
          // Show "GO!" for 1 second
          setShowGo(true);
          setTimeout(() => {
            setIsActive(false);
            onGo?.();
          }, 2000);
          return 0;
        }
        return 0;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [isActive, onGo]);

  if (showGo) {
    return (
      <div
        className="fixed bottom-0 left-1/2 transform -translate-x-1/2 z-[100] overflow-hidden"
        style={{
          border: "none",
          outline: "none",
          boxShadow: "none",
          filter: "none",
          width: "100vw",
          height: "100vh",
          pointerEvents: "none",
        }}
      >
        <div
          className="flex items-end justify-center"
          style={{
            width: "100%",
            height: "100%",
          }}
        >
          <Image
            src="/count-go.png"
            alt="GO!"
            width={550}
            height={550}
            className="object-contain"
            unoptimized
            style={
              {
                border: "none !important",
                outline: "none !important",
                boxShadow: "none !important",
                filter: "none !important",
                display: "block",
                width: "36vw",
                height: "36vw",
                minWidth: "280px",
                minHeight: "280px",
                maxWidth: "500px",
                maxHeight: "500px",
                marginBottom: "0vh",
              } as React.CSSProperties
            }
          />
        </div>
      </div>
    );
  }

  return (
    <div
      className="fixed bottom-0 left-1/2 transform -translate-x-1/2 z-[100] overflow-hidden"
      style={{
        border: "none",
        outline: "none",
        boxShadow: "none",
        filter: "none",
        width: "100vw",
        height: "100vh",
        pointerEvents: "none",
      }}
    >
      <div
        className="flex items-end justify-center"
        style={{
          width: "100%",
          height: "100%",
        }}
      >
        <Image
          src={getCountdownImageSrc(count)}
          alt={`${count}`}
          width={550}
          height={550}
          className="object-contain"
          unoptimized
          style={
            {
              border: "none !important",
              outline: "none !important",
              boxShadow: "none !important",
              filter: "none !important",
              display: "block",
              width: "36vw",
              height: "36vw",
              minWidth: "280px",
              minHeight: "280px",
              maxWidth: "500px",
              maxHeight: "500px",
              marginBottom: "0vh",
            } as React.CSSProperties
          }
        />
      </div>
    </div>
  );
}
