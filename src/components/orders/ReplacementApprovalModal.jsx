'use client';

import React, { useState } from 'react';

export default function ReplacementApprovalModal({
  replacement,
  apiBaseUrl = '/_s',
  token,
  onResolved,
  onClose,
}) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  if (!replacement) return null;

  const diff = Number(replacement.price_difference || 0);

  const handleResolve = async (method, extraConfirmed = false) => {
    setLoading(true);
    setError('');
    try {
      const res = await fetch(`${apiBaseUrl}/orders/resolve_replacement`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({
          replacement_id: replacement.id,
          resolution_method: method,
          extra_payment_confirmed: extraConfirmed,
        }),
      });
      const json = await res.json();
      if (json?.data?.requires_extra_payment) {
        const ok = window.confirm(
          `This replacement costs +$${Number(json.data.extra_amount).toFixed(2)} more. Confirm extra charge?`
        );
        if (ok) {
          return handleResolve('replacement', true);
        }
        return;
      }
      if (onResolved) onResolved(json);
    } catch {
      setError('Could not process your choice. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div className="bg-white rounded-2xl max-w-md w-full p-5 shadow-xl">
        <div className="flex justify-between items-start mb-3">
          <h3 className="text-lg font-bold text-gray-900">Item Out of Stock</h3>
          {onClose && (
            <button onClick={onClose} className="text-gray-400 hover:text-gray-600 text-sm">
              Close
            </button>
          )}
        </div>

        <p className="text-sm text-gray-600 mb-4">
          <span className="font-medium text-gray-900">{replacement.original_product_name || 'Original item'}</span>{' '}
          is unavailable. The store suggests:
        </p>

        <div className="border rounded-xl p-3 bg-gray-50 mb-4">
          <div className="font-semibold text-gray-900">
            {replacement.suggested_product_name || 'Suggested Replacement'}
          </div>
          <div className="text-sm mt-1">
            {diff > 0 && <span className="text-amber-700 font-medium">+${diff.toFixed(2)} to pay</span>}
            {diff < 0 && <span className="text-emerald-700 font-medium">-${Math.abs(diff).toFixed(2)} credit</span>}
            {diff === 0 && <span className="text-gray-600">Same price ($0.00 difference)</span>}
          </div>
        </div>

        {error && <p className="text-sm text-red-600 mb-3">{error}</p>}

        <div className="space-y-2">
          <button
            disabled={loading}
            onClick={() => handleResolve('replacement')}
            className="w-full py-2.5 px-4 rounded-xl bg-emerald-600 text-white font-medium text-sm disabled:opacity-50"
          >
            Approve Replacement
          </button>
          <button
            disabled={loading}
            onClick={() => handleResolve('wallet_credit')}
            className="w-full py-2.5 px-4 rounded-xl bg-emerald-50 text-emerald-800 font-medium text-sm disabled:opacity-50"
          >
            Add Credit to My Soukday Profile
          </button>
          <button
            disabled={loading}
            onClick={() => handleResolve('stripe_refund')}
            className="w-full py-2.5 px-4 rounded-xl border border-gray-300 text-gray-700 font-medium text-sm disabled:opacity-50"
          >
            Refund to My Card (Stripe)
          </button>
        </div>
      </div>
    </div>
  );
}
