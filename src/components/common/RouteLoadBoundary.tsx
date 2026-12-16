import { Component, type ReactNode } from 'react';

import { useLocation } from 'react-router-dom';

export function RouteLoadBoundary({ children }: { children: ReactNode }) {
  const { pathname } = useLocation();
  return <RouteErrorBoundary pathname={pathname}>{children}</RouteErrorBoundary>;
}

class RouteErrorBoundary extends Component<{ children: ReactNode; pathname: string }, { unavailable: boolean }> {
  state = { unavailable: false };

  componentDidUpdate(previous: Readonly<{ pathname: string }>) {
    if (this.state.unavailable && previous.pathname !== this.props.pathname) this.setState({ unavailable: false });
  }

  static getDerivedStateFromError(error: Error) {
    if (!/dynamically imported module|module script|loading chunk|preload css|importing a module/i.test(error.message)) throw error;
    return { unavailable: true };
  }

  render() {
    if (!this.state.unavailable) return this.props.children;
    return <main className="mx-auto max-w-md space-y-4 p-6">
      <h1 className="text-xl font-semibold">This section couldn’t load</h1>
      <p>Connect to the internet to open this section for the first time.</p>
      <button onClick={() => window.location.reload()}>Try again</button>
    </main>;
  }
}
