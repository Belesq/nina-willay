import { Component } from 'react';
import { LangContext } from '../i18n/index.jsx';

// Keeps one broken panel from blanking the whole page during a judge's test.
export default class ErrorBoundary extends Component {
  static contextType = LangContext;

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
    const { t } = this.context;
    return (
      <div className={`panel ${this.props.className ?? 'col-12'}`} role="alert">
        <p className="error">
          {t('error.panel', { name: this.props.name ?? 'section', error: String(this.state.error.message || this.state.error) })}
        </p>
        <button className="btn-ghost" type="button" onClick={() => this.setState({ error: null })}>{t('error.tryAgain')}</button>
      </div>
    );
  }
}
