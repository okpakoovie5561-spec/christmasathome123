import { Component, type ErrorInfo, type ReactNode } from 'react';
import { APP_TITLE } from '../types/family';
import { StorybookButton } from './StorybookButton';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends Component<Props, State> {
  state: State = {
    hasError: false,
    message: '',
  };

  static getDerivedStateFromError(error: Error): State {
    return {
      hasError: true,
      message: error.message,
    };
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    console.error('Application error:', error, info);
  }

  private handleReload = () => {
    window.location.reload();
  };

  render() {
    if (this.state.hasError) {
      let detail = this.state.message;
      try {
        const parsed = JSON.parse(this.state.message) as { error?: string; path?: string };
        if (parsed.error) {
          detail = parsed.path ? `${parsed.error} (${parsed.path})` : parsed.error;
        }
      } catch {
        // plain string message
      }

      return (
        <div className="min-h-screen flex items-center justify-center px-6 py-12 bg-[#050203] text-white">
          <div className="surface-storybook w-full max-w-md rounded-[2rem] p-8 text-center">
            <h1 className="font-heading text-3xl text-white mb-4">{APP_TITLE}</h1>
            <p className="font-body text-sm text-[#efe7e7] break-words mb-6">{detail}</p>
            <StorybookButton
              type="button"
              variant="primary"
              onClick={this.handleReload}
              className="min-h-[48px] px-7"
            >
              Reload
            </StorybookButton>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
