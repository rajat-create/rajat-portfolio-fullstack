import { useState } from 'react';
import { publicApi } from '../api/client';

export default function ContactForm() {
  const [form, setForm] = useState({
    name: '',
    email: '',
    subject: '',
    message: '',
    website_url: '', // Honeypot field
  });
  const [status, setStatus] = useState({ type: 'idle', text: '' });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setStatus({ type: 'loading', text: 'Transmitting message...' });

    try {
      await publicApi.sendContact(form);
      setStatus({
        type: 'success',
        text: 'Message received! Check your inbox for a confirmation receipt.',
      });
      setForm({
        name: '',
        email: '',
        subject: '',
        message: '',
        website_url: '',
      });
    } catch (err) {
      setStatus({ type: 'error', text: err.message });
    }
  };

  return (
    <form className="card contact-form" onSubmit={handleSubmit}>
      {/* Hidden Honeypot Trap */}
      <div className="honeypot-field" aria-hidden="true">
        <label htmlFor="website_url">Website</label>
        <input
          id="website_url"
          type="text"
          name="website_url"
          tabIndex={-1}
          autoComplete="off"
          value={form.website_url}
          onChange={(e) => setForm({ ...form, website_url: e.target.value })}
        />
      </div>

      <div className="form-row">
        <div className="form-group">
          <label htmlFor="contact-name">Your Name *</label>
          <input
            id="contact-name"
            type="text"
            placeholder="Your Name"
            required
            minLength={2}
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
          />
        </div>
        <div className="form-group">
          <label htmlFor="contact-email">Your Email *</label>
          <input
            id="contact-email"
            type="email"
            placeholder="you@example.com"
            required
            value={form.email}
            onChange={(e) => setForm({ ...form, email: e.target.value })}
          />
        </div>
      </div>

      <div className="form-group">
        <label htmlFor="contact-subject">Subject</label>
        <input
          id="contact-subject"
          type="text"
          placeholder="Subject (e.g., Full-Stack Opportunity)"
          value={form.subject}
          onChange={(e) => setForm({ ...form, subject: e.target.value })}
        />
      </div>

      <div className="form-group">
        <label htmlFor="contact-message">Message *</label>
        <textarea
          id="contact-message"
          rows={5}
          placeholder="Your Message (min 10 characters)..."
          required
          minLength={10}
          value={form.message}
          onChange={(e) => setForm({ ...form, message: e.target.value })}
        />
      </div>

      <div className="form-footer">
        <button
          type="submit"
          className="btn btn-primary"
          disabled={status.type === 'loading'}
        >
          {status.type === 'loading' ? 'Sending...' : 'Send Message'}
        </button>

        {status.text && (
          <p className={`form-feedback ${status.type}`} role="status" aria-live="polite">
            {status.text}
          </p>
        )}
      </div>
    </form>
  );
}
