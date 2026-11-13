export interface ScrollTriggerConfig {
  trigger?: string | HTMLElement | null;
  start?: string | number;
  end?: string | number;
  scrub?: boolean | number;
  pin?: boolean | string | HTMLElement;
  markers?: boolean;
  onUpdate?: (self: gsap.plugins.ScrollTriggerInstance) => void;
  onEnter?: () => void;
  onLeave?: () => void;
  onEnterBack?: () => void;
  onLeaveBack?: () => void;
}

export interface TransitionState {
  isReducedMotion: boolean;
  isAnimating: boolean;
  currentSection: string;
}

