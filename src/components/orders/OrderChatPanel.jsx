'use client';

import React, { useEffect, useState } from 'react';

export default function OrderChatPanel({ orderId, apiBaseUrl = '/_s', token }) {
  const [messages, setMessages] = useState([]);
  const [text, setText] = useState('');
  const [sending, setSending] = useState(false);

  const fetchMessages = async () => {
    if (!orderId) return;
    try {
      const res = await fetch(`${apiBaseUrl}/orders/messages?order_id=${orderId}`, {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });
      const json = await res.json();
      if (json?.data?.messages) {
        setMessages(json.data.messages);
      }
    } catch {
      // Ignore transient polling errors
    }
  };

  useEffect(() => {
    fetchMessages();
    const timer = setInterval(fetchMessages, 10000);
    return () => clearInterval(timer);
  }, [orderId]);

  const handleSend = async (e) => {
    e.preventDefault();
    if (!text.trim() || sending) return;
    setSending(true);
    try {
      const res = await fetch(`${apiBaseUrl}/orders/messages`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({
          order_id: orderId,
          message: text.trim(),
          sender_type: 'customer',
        }),
      });
      const json = await res.json();
      if (json?.data) {
        setMessages((prev) => [...prev, json.data]);
        setText('');
      }
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="border rounded-xl p-4 bg-white shadow-sm">
      <h3 className="font-semibold text-gray-900 mb-3">Chat with Store</h3>
      <div className="space-y-2 max-h-64 overflow-y-auto mb-3 pr-1">
        {messages.length === 0 ? (
          <p className="text-sm text-gray-500">No messages yet. Ask the store about your order here.</p>
        ) : (
          messages.map((m) => (
            <div
              key={m.id}
              className={`p-2.5 rounded-lg text-sm max-w-[85%] ${
                m.sender_type === 'customer'
                  ? 'ml-auto bg-emerald-600 text-white'
                  : 'mr-auto bg-gray-100 text-gray-900'
              }`}
            >
              <div className="text-[11px] opacity-75 mb-0.5 capitalize">{m.sender_type}</div>
              <div>{m.message}</div>
            </div>
          ))
        )}
      </div>
      <form onSubmit={handleSend} className="flex gap-2">
        <input
          type="text"
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Message the store..."
          className="flex-1 border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
        />
        <button
          type="submit"
          disabled={sending || !text.trim()}
          className="px-4 py-2 rounded-lg bg-emerald-600 text-white text-sm font-medium disabled:opacity-50"
        >
          Send
        </button>
      </form>
    </div>
  );
}
