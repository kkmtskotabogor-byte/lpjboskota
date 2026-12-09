import React from 'react';
import { AlertTriangle, RefreshCw } from 'lucide-react';

interface FirebaseErrorBoundaryState {
  hasError: boolean;
  message: string;
  isQuotaError: boolean;
}

export class FirebaseErrorBoundary extends React.Component<
  { children: React.ReactNode },
  FirebaseErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = {
      hasError: false,
      message: '',
      isQuotaError: false,
    };
  }

  static getDerivedStateFromError(error: Error): FirebaseErrorBoundaryState {
    const rawMsg = error?.message || 'Terjadi kendala sinkronisasi Firebase.';
    const isQuota =
      rawMsg.toLowerCase().includes('quota exceeded') ||
      rawMsg.toLowerCase().includes('resource-exhausted');

    let friendly = rawMsg;
    try {
      const parsed = JSON.parse(rawMsg) as { error?: string; operationType?: string; path?: string };
      if (parsed?.error) {
        friendly = `Operasi Firestore (${parsed.operationType || 'unknown'} pada ${
          parsed.path || '-'
        }) gagal: ${parsed.error}`;
      }
    } catch {
      // Keep raw message if not JSON
    }

    return {
      hasError: true,
      message: friendly,
      isQuotaError: isQuota,
    };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6">
          <div className="bg-white border border-slate-200 rounded-xl max-w-lg w-full p-6 space-y-4 shadow-sm">
            <div className="flex items-start gap-3">
              <AlertTriangle className="w-6 h-6 text-amber-600 shrink-0 mt-0.5" />
              <div className="space-y-1.5">
                <h1 className="text-base font-semibold text-slate-900">
                  {this.state.isQuotaError
                    ? 'Kuota Harian Firestore Tercapai'
                    : 'Sinkronisasi Cloud Terhenti Sementara'}
                </h1>
                <p className="text-xs text-slate-600 leading-relaxed">
                  {this.state.isQuotaError
                    ? 'Batas pembacaan/penulisan harian gratis Firestore telah tercapai. Kuota akan direset otomatis keesokan hari (tengah malam waktu Pasifik), atau Anda dapat memuat ulang halaman.'
                    : this.state.message}
                </p>
              </div>
            </div>
            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => window.location.reload()}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-blue-900 rounded-lg hover:bg-blue-800 transition-colors"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                Muat Ulang Aplikasi
              </button>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
