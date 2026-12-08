import React, { Component, type ErrorInfo, type ReactNode } from 'react';
import { getFriendlyFirebaseErrorMessage } from '../lib/firebase';

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class FirebaseErrorBoundary extends Component<
  { children: ReactNode },
  ErrorBoundaryState
> {
  state: ErrorBoundaryState = { hasError: false, message: '' };

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: getFriendlyFirebaseErrorMessage(
        error,
        'Đã xảy ra sự cố kết nối dữ liệu. Vui lòng thử lại.'
      ),
    };
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    console.error('FirebaseErrorBoundary caught:', error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#FAF8F3] dark:bg-[#171614] text-[#2F2D2A] dark:text-[#EFECE6] flex items-center justify-center p-6">
          <div className="w-full max-w-md rounded-2xl bg-white dark:bg-[#201F1C] border border-[#E5DED4] dark:border-[#32302B] p-6 text-center space-y-4 shadow-sm">
            <h1 className="font-serif-display text-2xl font-semibold">Không thể tải trang</h1>
            <p className="text-sm text-[#666666] dark:text-[#A6A095] leading-relaxed">
              {this.state.message}
            </p>
            <button
              type="button"
              onClick={() => this.setState({ hasError: false, message: '' })}
              className="px-5 py-2.5 min-h-[44px] rounded-xl bg-[#5B6E52] hover:bg-[#4B5C43] text-white text-sm font-medium transition-colors"
            >
              Thử lại
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
