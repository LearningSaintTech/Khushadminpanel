import { Component } from "react";
import { useLocation } from "react-router-dom";
import logger from "../lib/logger.js";
import { ErrorState } from "../ui/ui";

const pageLog = logger.child("page");

class Catcher extends Component {
  state = { broken: false };

  static getDerivedStateFromError() {
    return { broken: true };
  }

  componentDidUpdate(prev) {
    // Another page was opened, so try again.
    if (this.state.broken && prev.path !== this.props.path) this.setState({ broken: false });
  }

  componentDidCatch(error) {
    pageLog.error("page crashed", { message: error?.message || String(error) });
  }

  render() {
    if (!this.state.broken) return this.props.children;
    return (
      <div className="p-4">
        <ErrorState
          title="This page could not be shown"
          message="Something went wrong on this page. Load it again, or open another page from the menu."
          onRetry={() => window.location.reload()}
        />
      </div>
    );
  }
}

/** Keeps a broken page from blanking the whole app. Opening another page clears it. */
export default function PageError({ children }) {
  const { pathname } = useLocation();
  return <Catcher path={pathname}>{children}</Catcher>;
}
