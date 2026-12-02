import { Component, type ReactNode } from "react";

// Stands in for the error boundary Next puts around a page. An uncaught
// rejection inside startTransition reaches the nearest boundary, which in
// production is the "This page couldn't load" screen. Rendering through this
// lets a component test see that happen as text instead of as a thrown error.
export class CrashCatcher extends Component<{ children: ReactNode }, { crashed: boolean }> {
  state = { crashed: false };

  static getDerivedStateFromError() {
    return { crashed: true };
  }

  render() {
    return this.state.crashed ? <p>The page crashed</p> : this.props.children;
  }
}
