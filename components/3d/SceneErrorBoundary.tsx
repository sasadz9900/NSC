"use client";

import React, { Component, type ErrorInfo, type ReactNode } from "react";
import { WebGLFallback } from "./WebGLFallback";

interface Props {
  children: ReactNode;
  fallback?: ReactNode;
}

interface State {
  hasError: boolean;
  error?: Error;
}

/**
 * Error boundary tailored for Three.js Canvas failures, WebGL context loss,
 * or shader compilation crashes.
 */
export class SceneErrorBoundary extends Component<Props, State> {
  public override state: State = {
    hasError: false,
  };

  public static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }

  public override componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error("Three.js Scene Canvas caught an error:", error, errorInfo);
  }

  public override render() {
    if (this.state.hasError) {
      if (this.props.fallback) {
        return this.props.fallback;
      }
      return (
        <WebGLFallback
          message="3D graphics acceleration encountered an issue. Rendering editorial visual fallback."
        />
      );
    }

    return this.props.children;
  }
}

