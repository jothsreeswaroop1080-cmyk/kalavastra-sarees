import { useState } from 'react';
import { MessageCircle, Mail, Phone, MapPin } from 'lucide-react';
import { api } from '../../services/api.js';
import { useStore } from '../../context/StoreContext.jsx';
import { useToast } from '../../context/ToastContext.jsx';
import { buildWhatsAppLink } from '../../utils/format.js';
import { SeoHead } from '../../components/common/SeoHead.jsx';

export function AboutPage() {
  return (
    <div className="container" style={{ maxWidth: 960, paddingTop: 40, paddingBottom: 72 }}>
      <SeoHead
        title="About KalaVastra — Our Heritage Story"
        description="Learn how KalaVastra partners with traditional Varanasi, Kanchipuram, Bhagalpur, and Chanderi handloom clusters."
        canonicalPath="/about"
      />
      <span className="eyebrow" style={{ color: 'var(--gold-700)', marginBottom: 8 }}>Our Provenance</span>
      <h1 style={{ fontSize: 42, marginBottom: 20 }}>Preserving India’s Living Handloom Craft</h1>

      <img
        src="/images/sarees/banner-handloom-craft.jpg"
        alt="Handloom saree craft showcase"
        style={{ width: '100%', maxHeight: 400, objectFit: 'cover', marginBottom: 28, border: '1px solid var(--border-subtle)' }}
      />

      <div className="surface-card" style={{ padding: 32, lineHeight: 1.85 }}>
        <p style={{ marginTop: 0 }}>
          <strong>KalaVastra</strong> was founded with a singular devotion: to bring authentic, heirloom-grade Indian sarees directly from master weaving families to discerning wardrobes across India—without unnecessary middlemen or compromised yarns.
        </p>
        <p>
          Every drape in our catalogue is individually inspected for weave density, natural mulberry or cotton yarn purity, colourfastness, and selvedge finish. Whether it is a bridal Sindoori Katan Banarasi woven over four weeks on a wooden pit loom, a three-shuttle Korvai Kanjivaram from Tamil Nadu, or a featherlight sage Chanderi cotton-silk saree, each piece carries the quiet signature of human craft.
        </p>
        <h2 style={{ fontSize: 26, margin: '24px 0 12px' }}>Our Quality Charter</h2>
        <ul>
          <li><strong>Direct Loom Partnerships:</strong> Fair artisan compensation across Varanasi, Kanchipuram, Chanderi, and Bhagalpur.</li>
          <li><strong>Curated Approval Workflow:</strong> Every product photograph, measurement, and fabric specification is reviewed and approved by our senior curatorial team before publication.</li>
          <li><strong>Confidence with Cash on Delivery:</strong> High-value handloom sarees deserve trust; we support transparent Cash on Delivery across serviceable Indian PIN codes.</li>
        </ul>
      </div>
    </div>
  );
}

export function ContactPage() {
  const { settings } = useStore();
  const { showToast } = useToast();
  const [form, setForm] = useState({ name: '', email: '', phone: '', subject: '', message: '' });
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const { data } = await api.post('/storefront/contact', form);
      showToast(data.message, 'success');
      setForm({ name: '', email: '', phone: '', subject: '', message: '' });
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="container" style={{ maxWidth: 1020, paddingTop: 40, paddingBottom: 72 }}>
      <SeoHead title="Contact Us" canonicalPath="/contact" />
      <span className="eyebrow" style={{ color: 'var(--gold-700)', marginBottom: 8 }}>Client Concierge</span>
      <h1 style={{ fontSize: 40, marginBottom: 24 }}>Get in Touch With KalaVastra</h1>

      <div className="portal-two-col" style={{ gridTemplateColumns: '1fr 1.35fr', alignItems: 'start' }}>
        <div className="surface-card">
          <h2 style={{ fontSize: 24, marginBottom: 16 }}>Atelier &amp; Support Details</h2>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14, fontSize: 14 }}>
            <div style={{ display: 'flex', gap: 10 }}>
              <MapPin size={18} color="var(--maroon-800)" />
              <span>{settings.storeAddress}</span>
            </div>
            <div style={{ display: 'flex', gap: 10 }}>
              <Phone size={18} color="var(--maroon-800)" />
              <span>{settings.supportPhone} (Mon–Sat, 10:00 AM – 7:00 PM IST)</span>
            </div>
            <div style={{ display: 'flex', gap: 10 }}>
              <Mail size={18} color="var(--maroon-800)" />
              <span>{settings.supportEmail}</span>
            </div>
          </div>

          <div style={{ marginTop: 24, paddingTop: 18, borderTop: '1px solid var(--border-subtle)' }}>
            <p style={{ fontSize: 13, color: 'var(--ink-500)', marginTop: 0 }}>
              Need immediate drape advice, trousseau recommendations, or order assistance?
            </p>
            <a
              href={buildWhatsAppLink(settings.whatsappNumber, `Namaste ${settings.storeName}! I have a question regarding your sarees.`)}
              target="_blank"
              rel="noopener noreferrer"
              className="btn btn-whatsapp btn-sm"
            >
              <MessageCircle size={15} /> Chat on WhatsApp
            </a>
          </div>
        </div>

        <div className="surface-card">
          <h2 style={{ fontSize: 24, marginBottom: 16 }}>Send an Enquiry</h2>
          <form onSubmit={handleSubmit}>
            <div className="form-grid-2">
              <div className="form-group">
                <label className="form-label">Your Name *</label>
                <input required className="form-input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Email Address *</label>
                <input type="email" required className="form-input" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
              </div>
            </div>
            <div className="form-grid-2">
              <div className="form-group">
                <label className="form-label">Phone Number</label>
                <input className="form-input" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Subject *</label>
                <input required className="form-input" placeholder="Trousseau enquiry, order help..." value={form.subject} onChange={(e) => setForm({ ...form, subject: e.target.value })} />
              </div>
            </div>
            <div className="form-group">
              <label className="form-label">Message *</label>
              <textarea required minLength={10} className="form-textarea" value={form.message} onChange={(e) => setForm({ ...form, message: e.target.value })} />
            </div>
            <button type="submit" className="btn btn-primary" disabled={submitting}>
              {submitting ? 'Sending...' : 'Submit Enquiry'}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}

const POLICY_DOCS = {
  faq: {
    title: 'Frequently Asked Questions & Saree Care',
    eyebrow: 'Help Centre',
    sections: [
      ['What payment methods are accepted?', 'KalaVastra currently operates with Cash on Delivery (COD) across India so you can pay comfortably at your doorstep upon delivery.'],
      ['Are blouse pieces included with every saree?', 'Yes. Unless explicitly noted otherwise in the specification table, every saree measures 5.5 meters and includes a 0.8–0.85 meter matching or contrast unstitched blouse piece.'],
      ['How should I care for pure Banarasi and Kanjivaram silk?', 'Always dry clean pure silk and zari weaves. Store them folded inside breathable unbleached cotton muslin cloth away from direct sunlight and mothballs, refolding along alternate creases every 3–4 months.'],
      ['How can I track my Cash on Delivery order?', 'Visit the Track Order page and enter your order number (e.g., KV-261214-E5F6) together with your email or the last four digits of your phone number.'],
    ],
  },
  shipping: {
    title: 'Shipping & Delivery Policy',
    eyebrow: 'Store Policy',
    sections: [
      ['Dispatch Timeline', 'All in-stock sarees undergo final weave inspection and muslin packaging within 1–2 business days of Cash on Delivery order confirmation.'],
      ['Delivery Charges & Free Shipping', 'Orders above ₹4,999 enjoy complimentary insured pan-India delivery. Orders below ₹4,999 carry a standard flat shipping fee of ₹199.'],
      ['Estimated Transit Time', 'Metro cities typically receive deliveries within 4–5 business days; other serviceable Indian PIN codes within 5–7 business days.'],
    ],
  },
  returns: {
    title: 'Return & Refund Policy',
    eyebrow: 'Store Policy',
    sections: [
      ['Eligibility Window', 'Unworn, unwashed sarees with original tags, intact fall/edging, and original keepsake packaging are eligible for return or exchange requests within 7 days of delivery.'],
      ['How to Submit a Request', 'Open My Account → My Orders, select your delivered order, and click Request Return/Exchange with your reason.'],
      ['COD Refund Processing', 'For Cash on Delivery orders where payment was collected, approved refunds are processed via bank transfer/UPI after quality inspection and tracked under Refund Status in your order page.'],
    ],
  },
  cancellation: {
    title: 'Cancellation Policy',
    eyebrow: 'Store Policy',
    sections: [
      ['Pre-Dispatch Cancellation', 'Orders in Placed, Confirmed, or Processing status may request cancellation directly from your My Orders page before courier handover.'],
      ['After Dispatch', 'Once an order has been shipped, cancellations cannot be processed directly; please contact our concierge via WhatsApp or submit a return request after delivery.'],
    ],
  },
  privacy: {
    title: 'Privacy Policy',
    eyebrow: 'Legal',
    sections: [
      ['Information We Collect', 'We collect only the contact details, shipping addresses, and order records required to fulfil your saree orders and provide customer support.'],
      ['Data Security', 'Passwords are stored using strong salted bcrypt hashing and never in plain text. Access to customer orders and store administration is protected by server-side role-based authorization.'],
    ],
  },
  terms: {
    title: 'Terms & Conditions',
    eyebrow: 'Legal',
    sections: [
      ['Handloom Authenticity Variations', 'Genuine handwoven sarees may exhibit subtle irregularities in yarn slub or zari tension. These natural characteristics distinguish authentic loom craftsmanship from power-loom imitations.'],
      ['Order Confirmation & Stock', 'All product prices, coupon discounts, and inventory quantities are verified on the server at checkout. KalaVastra reserves the right to cancel unverified COD orders after contacting the recipient.'],
    ],
  },
};

export function PolicyPage({ docKey }) {
  const doc = POLICY_DOCS[docKey] || POLICY_DOCS.faq;

  return (
    <div className="container" style={{ maxWidth: 860, paddingTop: 40, paddingBottom: 72 }}>
      <SeoHead title={doc.title} />
      <span className="eyebrow" style={{ color: 'var(--gold-700)', marginBottom: 8 }}>{doc.eyebrow}</span>
      <h1 style={{ fontSize: 38, marginBottom: 24 }}>{doc.title}</h1>
      <div className="surface-card" style={{ padding: 32, display: 'flex', flexDirection: 'column', gap: 22 }}>
        {doc.sections.map(([heading, body]) => (
          <div key={heading}>
            <h2 style={{ fontSize: 23, marginBottom: 8 }}>{heading}</h2>
            <p style={{ margin: 0, color: 'var(--ink-700)', lineHeight: 1.75 }}>{body}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
