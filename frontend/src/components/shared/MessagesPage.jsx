import { useEffect, useState } from 'react';
import { MessageSquare, Reply, Send } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import EmptyState from '../common/EmptyState';

export default function MessagesPage() {
  const { user } = useAuth();
  const [messages, setMessages] = useState([]);
  const [contacts, setContacts] = useState([]);
  const [form, setForm] = useState({ receiverId: '', subjectId: '', threadType: user?.role === 'student' ? 'doubt' : 'direct', subjectLine: '', body: '' });
  const [sending, setSending] = useState(false);

  const load = async () => {
    try {
      const [mRes, cRes] = await Promise.all([api.get('/comm/messages'), api.get('/comm/messages/contacts')]);
      setMessages(mRes.data.messages || []);
      setContacts(cRes.data.contacts || []);
    } catch {
      toast.error('Failed to load messages.');
    }
  };

  useEffect(() => {
    load();
  }, []);

  const handleSend = async (e) => {
    e.preventDefault();
    if (!form.receiverId) return toast.error('Select a recipient.');
    setSending(true);
    try {
      await api.post('/comm/messages', {
        receiverId: Number(form.receiverId),
        subjectId: form.subjectId ? Number(form.subjectId) : null,
        threadType: form.threadType,
        subjectLine: form.subjectLine,
        body: form.body,
      });
      toast.success('Message sent!');
      setForm({ receiverId: '', subjectId: '', threadType: user?.role === 'student' ? 'doubt' : 'direct', subjectLine: '', body: '' });
      load();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to send message.');
    } finally {
      setSending(false);
    }
  };

  const handleReply = (msg) => {
    const replyTarget = msg.sender_id === user?.id ? msg.receiver_id : msg.sender_id;
    setForm({
      receiverId: String(replyTarget),
      subjectId: msg.subject_id ? String(msg.subject_id) : '',
      threadType: msg.thread_type,
      subjectLine: msg.subject_line.startsWith('Re:') ? msg.subject_line : `Re: ${msg.subject_line}`,
      body: '',
    });
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
          {user?.role === 'student' ? 'Messages & Academic Doubts' : 'Student Messages & Doubts'}
        </h1>
        <p className="text-sm text-slate-500 dark:text-slate-400">
          Direct academic communication between students and faculty.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <form onSubmit={handleSend} className="cs-card p-5 space-y-4 h-fit">
          <h3 className="text-base font-bold text-slate-900 dark:text-white">Compose Message</h3>
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">Recipient</label>
            <select
              value={form.receiverId}
              onChange={(e) => {
                const selected = contacts.find((c) => String(c.id) === e.target.value);
                setForm({
                  ...form,
                  receiverId: e.target.value,
                  subjectId: selected?.subject_id ? String(selected.subject_id) : form.subjectId,
                });
              }}
              className="cs-input"
              required
            >
              <option value="">Select recipient...</option>
              {contacts.map((c, i) => (
                <option key={`${c.id}-${c.subject_id || i}`} value={c.id}>
                  {c.full_name} {c.subject_code ? `(${c.subject_code})` : `(${c.role_display})`}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">Message Type</label>
            <select value={form.threadType} onChange={(e) => setForm({ ...form, threadType: e.target.value })} className="cs-input">
              <option value="doubt">Academic Doubt</option>
              <option value="direct">Direct Message</option>
            </select>
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">Subject Line</label>
            <input
              type="text"
              value={form.subjectLine}
              onChange={(e) => setForm({ ...form, subjectLine: e.target.value })}
              placeholder="e.g. Clarification on Module 2 BCNF"
              className="cs-input"
              required
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">Message</label>
            <textarea
              rows={4}
              value={form.body}
              onChange={(e) => setForm({ ...form, body: e.target.value })}
              placeholder="Write your question or update..."
              className="cs-input"
              required
            />
          </div>
          <button type="submit" disabled={sending} className="cs-btn-primary w-full">
            <Send className="h-4 w-4" />
            <span>{sending ? 'Sending...' : 'Send Message'}</span>
          </button>
        </form>

        <div className="space-y-3 lg:col-span-2">
          {messages.length === 0 ? (
            <EmptyState icon={MessageSquare} title="No messages yet" description="Start a conversation or ask an academic doubt using the form." />
          ) : (
            messages.map((m) => {
              const isMine = m.sender_id === user?.id;
              return (
                <div key={m.id} className="cs-card p-4">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${
                          m.thread_type === 'doubt'
                            ? 'bg-purple-100 text-purple-700 dark:bg-purple-950/60 dark:text-purple-300'
                            : 'bg-blue-100 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300'
                        }`}>
                          {m.thread_type}
                        </span>
                        {m.subject_code && (
                          <span className="text-xs font-semibold text-brand-600 dark:text-brand-400">{m.subject_code}</span>
                        )}
                      </div>
                      <h4 className="mt-1 text-sm font-bold text-slate-900 dark:text-white">{m.subject_line}</h4>
                    </div>
                    <button onClick={() => handleReply(m)} className="cs-btn-secondary py-1 px-2.5 text-xs">
                      <Reply className="h-3.5 w-3.5" /> Reply
                    </button>
                  </div>
                  <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">{m.body}</p>
                  <div className="mt-3 flex items-center justify-between text-[11px] text-slate-400">
                    <span>
                      {isMine ? `To: ${m.receiver_name}` : `From: ${m.sender_name}`}
                    </span>
                    <span>{new Date(m.created_at).toLocaleString()}</span>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
