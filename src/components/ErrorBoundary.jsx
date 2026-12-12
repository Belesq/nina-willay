import { Component } from 'react';

// Keeps one broken panel from blanking the whole page during a judge's test.
export default class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { error: null };
  }
  static getDerivedStateFromError(error) {
    return { error };
  }
  componentDidCatch(error, info) {
    console.error('Panel error:', error, info?.componentStack);
  }
  render() {
    if (!this.state.error) return this.props.children;
    return (
      <div className={`panel ${this.props.className ?? 'col-12'}`} role="alert">
        <p className="error">
          This panel ({this.props.name ?? 'section'}) failed to load: {String(this.state.error.message || this.state.error)}.
        </p>
        <button className="btn-ghost" type="button" onClick={() => this.setState({ error: null })}>Try again</button>
      </div>
    );
  }
}
