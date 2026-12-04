import { CERTIFICATE_TEMPLATES } from '@aircraft/shared';
import { useAuthStore } from '../store/auth.store';
import { downloadCertificate } from '../lib/certificates';
import { useState } from 'react';

/** The Academy — aviation knowledge, skills, and formal certificate tracking. */
export function Academy() {
  const profile = useAuthStore((s) => s.profile);
  const [busy, setBusy] = useState<string | null>(null);

  const onDownload = async (templateId: string) => {
    if (!profile) return;
    setBusy(templateId);
    await downloadCertificate({
      templateId,
      recipientName: profile.displayName,
      recipientUid: profile.uid,
      totalHoursSeconds: profile.totalFlightHours,
    });
    setBusy(null);
  };

  return (
    <section className="academy">
      <div className="academy-hero">
        <h1>Air Craft Flight Academy</h1>
        <p>
          Learn the science of flight — from radio telephony and aerodynamics to
          emergency recovery — and earn formal, downloadable certificates that
          prove you know it.
        </p>
      </div>

      <div className="certificate-grid">
        {CERTIFICATE_TEMPLATES.map((cert) => {
          const unlocked = profile?.unlockedCertificates.includes(cert.id) ?? false;
          return (
            <article key={cert.id} className={`certificate-card ${unlocked ? 'unlocked' : ''}`}>
              <div className="certificate-seal" aria-hidden>
                {cert.level === 'basic' ? '★' : cert.level === 'intermediate' ? '★★' : '★★★'}
              </div>
              <h2>{cert.title}</h2>
              <p className="cert-subtitle">{cert.subtitle}</p>
              <p className="cert-desc">{cert.description}</p>
              <h3>Skills</h3>
              <ul className="skill-list">
                {cert.skillChecklist.map((s) => (
                  <li key={s}>{s}</li>
                ))}
              </ul>
              <div className="cert-status">
                {unlocked ? (
                  <span className="badge earned">Earned ✓</span>
                ) : (
                  <span className="badge pending">In progress</span>
                )}
              </div>
              {unlocked && (
                <button className="fly-btn" onClick={() => onDownload(cert.id)} disabled={busy === cert.id}>
                  {busy === cert.id ? 'Generating…' : 'Download PDF'}
                </button>
              )}
            </article>
          );
        })}
      </div>
    </section>
  );
}
