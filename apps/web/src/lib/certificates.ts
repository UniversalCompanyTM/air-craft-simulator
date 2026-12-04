/**
 * Certificate service — talks to the Air Craft server to mint and download
 * formal PDF certificates, and to verify existing ones.
 */

const SERVER_URL = (import.meta.env.VITE_SERVER_URL as string) ?? 'http://localhost:8787';

export interface DownloadCertificateInput {
  templateId: string;
  recipientName: string;
  recipientUid: string;
  totalHoursSeconds: number;
}

/**
 * Request a formal PDF certificate from the server and trigger a download.
 * Returns the generated certificate id, or null on failure.
 */
export async function downloadCertificate(input: DownloadCertificateInput): Promise<string | null> {
  try {
    const resp = await fetch(`${SERVER_URL}/certificates`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(input),
    });
    if (!resp.ok) {
      console.error('Certificate mint failed', resp.status);
      return null;
    }
    const buffer = await resp.arrayBuffer();
    const blob = new Blob([buffer], { type: 'application/pdf' });
    const certId = resp.headers.get('content-disposition')?.match(/filename="([^"]+)"/)?.[1];

    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = certId ?? 'aircraft-certificate.pdf';
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    return certId ?? 'certificate';
  } catch (err) {
    console.error('Certificate download error', err);
    return null;
  }
}

/**
 * Verify a certificate id (e.g. after scanning a QR code) against the server.
 */
export async function verifyCertificate(id: string): Promise<{ valid: boolean; certificateId: string }> {
  const resp = await fetch(`${SERVER_URL}/verify/${id}`);
  return (await resp.json()) as { valid: boolean; certificateId: string };
}
