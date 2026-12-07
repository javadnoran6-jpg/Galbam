import React from 'react';

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<{ children: React.ReactNode }, State> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, message: error.message || 'خطای غیرمنتظره رخ داد' };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-[#0d051a] p-6 text-white" dir="rtl">
          <div className="city-glass max-w-md w-full rounded-3xl p-6 text-center space-y-4">
            <h2 className="text-xl font-bold text-pink-300">خطا در بارگذاری بخش بازی</h2>
            <p className="text-sm text-purple-100/80 break-words">
              {this.state.message.startsWith('{')
                ? 'دسترسی یا همگام‌سازی پایگاه داده با خطا مواجه شد. لطفاً دوباره تلاش کنید.'
                : this.state.message}
            </p>
            <button
              onClick={() => window.location.reload()}
              className="neon-cta-pink w-full py-3 rounded-2xl font-bold text-sm"
            >
              بارگذاری مجدد بازی
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
