"use client";

import { useEffect, useState } from "react";

export interface UseTypewriterOptions {
  speed?: number; // ms per character
  startDelay?: number; // ms before typing starts
  enabled?: boolean; // start trigger
}

export interface UseTypewriterResult {
  displayed: string;
  done: boolean;
  isTyping: boolean;
}

/**
 * Custom hook to animate text typing character-by-character.
 */
export function useTypewriter(
  text: string,
  options: UseTypewriterOptions = {}
): UseTypewriterResult {
  const { speed = 38, startDelay = 600, enabled = true } = options;
  const [displayed, setDisplayed] = useState<string>("");
  const [done, setDone] = useState<boolean>(false);
  const [isTyping, setIsTyping] = useState<boolean>(false);

  useEffect(() => {
    if (!enabled) return;

    let currentIndex = 0;
    let typingInterval: NodeJS.Timeout | null = null;

    const delayTimeout = setTimeout(() => {
      setIsTyping(true);
      typingInterval = setInterval(() => {
        if (currentIndex < text.length) {
          currentIndex++;
          setDisplayed(text.slice(0, currentIndex));
        } else {
          if (typingInterval) clearInterval(typingInterval);
          setIsTyping(false);
          setDone(true);
        }
      }, speed);
    }, startDelay);

    return () => {
      clearTimeout(delayTimeout);
      if (typingInterval) clearInterval(typingInterval);
    };
  }, [text, speed, startDelay, enabled]);

  if (!enabled) {
    return { displayed: "", done: false, isTyping: false };
  }

  return { displayed, done, isTyping };
}
