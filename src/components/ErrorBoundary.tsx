import React from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  State
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): State {
    return {
      hasError: true,
      message: error?.message || 'حدث خطأ غير متوقع في النظام.',
    };
  }

  render() {
    if (this.state.hasError) {
      let friendlyMessage = 'حدث خطأ تقني غير متوقع. يرجى تحديث الصفحة والمحاولة مرة أخرى.';
      try {
        const parsed = JSON.parse(this.state.message);
        if (parsed?.error) {
          friendlyMessage = `تعذر تنفيذ العملية في قاعدة البيانات: ${parsed.error}`;
        }
      } catch {
        if (this.state.message) {
          friendlyMessage = this.state.message;
        }
      }

      return (
        <div
          dir="rtl"
          className="min-h-screen bg-[#F4F7FA] flex items-center justify-center p-6"
        >
          <div className="max-w-lg w-full bg-white border border-slate-200 rounded-xl p-8 text-center">
            <div className="w-12 h-12 rounded-lg bg-[#14243A]/5 text-[#14243A] flex items-center justify-center mx-auto mb-5">
              <AlertTriangle className="w-6 h-6" />
            </div>
            <h1 className="text-xl font-bold text-[#14243A] mb-3">
              تعذر تحميل الصفحة
            </h1>
            <p className="text-sm text-slate-600 leading-relaxed mb-6">
              {friendlyMessage}
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#14243A] text-white text-sm font-medium hover:bg-[#1d3352] transition-colors cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              <span>إعادة تحميل البوابة</span>
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
