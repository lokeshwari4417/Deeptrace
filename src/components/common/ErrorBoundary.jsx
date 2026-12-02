import { Component } from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';

export default class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  handleReset = () => {
    this.setState({ hasError: false, error: null });
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="rounded-[24px] border border-[#DC5262]/30 bg-white p-10 text-center shadow-[0_8px_28px_-8px_rgba(41,36,45,0.08)]">
          <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-[#DC5262]/10 text-[#DC5262]">
            <AlertTriangle className="h-7 w-7" />
          </div>
          <h2 className="text-xl font-bold text-[#29242D]">Module Encountered an Unexpected Error</h2>
          <p className="mx-auto mt-2 max-w-md text-[15px] text-[#77717D]">
            {this.state.error?.message || 'An unexpected rendering or processing error occurred.'}
          </p>
          <button
            type="button"
            onClick={this.handleReset}
            className="mt-6 inline-flex items-center gap-2 rounded-xl bg-[#E76F51] px-5 py-2.5 text-[15px] font-semibold text-white hover:bg-[#D55E41] transition-colors cursor-pointer"
          >
            <RotateCcw className="h-4 w-4" />
            Reset Module View
          </button>
        </div>
      );
    }

    return this.props.children;
  }
}
