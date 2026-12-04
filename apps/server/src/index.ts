import express from 'express';
import http from 'node:http';
import cors from 'cors';
import { Server } from 'socket.io';
import { generateCertificate } from './certificate';
import { registerAirspaceNio } from './airspace';
import { CERTIFICATE_TEMPLATES } from '@aircraft/shared';
import { getAdmin, isAdminConfigured } from './firebase-admin';

const PORT = Number(process.env.PORT ?? 8787);
const VERIFY_BASE = process.env.VERIFY_BASE ?? `http://localhost:${PORT}/verify`;

const app = express();
app.use(cors());
app.use(express.json({ limit: '1mb' }));

// ---- Certificate endpoints ----

// Download a formal PDF certificate. When Firebase Admin is configured, the
// minted cert is also recorded to Firestore so the QR link verifies.
app.post('/certificates', async (req, res) => {
  const { templateId, recipientName, recipientUid, totalHoursSeconds } = req.body ?? {};
  const template = CERTIFICATE_TEMPLATES.find((c) => c.id === templateId);
  if (!template) {
    res.status(400).json({ error: `Unknown certificate template: ${templateId}` });
    return;
  }
  const result = await generateCertificate({
    template,
    recipientName: String(recipientName ?? 'Pilot'),
    recipientUid: String(recipientUid ?? 'anon'),
    totalHoursSeconds: Number(totalHoursSeconds ?? 0),
    verificationBase: VERIFY_BASE,
  });

  // Persist to Firestore when admin is available (best-effort).
  if (isAdminConfigured()) {
    try {
      const admin = getAdmin()!;
      await admin.db
        .collection('certificates')
        .doc(result.certificateId)
        .set({
          certificateId: result.certificateId,
          templateId,
          recipientUid: String(recipientUid ?? 'anon'),
          recipientName: String(recipientName ?? 'Pilot'),
          totalHoursAtIssue: Number(totalHoursSeconds ?? 0),
          verificationUrl: result.verificationUrl,
          issuedAt: Date.now(),
        });
    } catch (err) {
      console.error('[certificates] Firestore persist failed', err);
    }
  }

  res
    .header('Content-Type', 'application/pdf')
    .header('Content-Disposition', `attachment; filename="${result.certificateId}.pdf"`)
    .send(result.pdfBuffer);
});

// Verify a certificate by its ID (public, used by the QR code link).
app.get('/verify/:id', async (req, res) => {
  const id = req.params.id;
  const formatValid = /^AC-[0-9A-Z]{8}$/.test(id);
  // If admin is configured, confirm the cert was actually issued in Firestore.
  if (isAdminConfigured()) {
    try {
      const admin = getAdmin()!;
      const snap = await admin.db.collection('certificates').doc(id).get();
      res.json({
        valid: formatValid && snap.exists,
        certificateId: id,
        issuedAt: snap.data()?.issuedAt ?? null,
        note: 'Verified against Firestore issued-certificates index.',
      });
      return;
    } catch (err) {
      console.error('[verify] Firestore lookup failed', err);
    }
  }
  res.json({
    valid: formatValid,
    certificateId: id,
    note: 'Deterministic format check. Set FIREBASE_SERVICE_ACCOUNT_* for authoritative Firestore verification.',
  });
});

// ---- Health / templates ----
app.get('/health', (_req, res) => res.json({ ok: true, service: 'aircraft-server' }));
app.get('/certificates/templates', (_req, res) => res.json(CERTIFICATE_TEMPLATES));

// ---- Multiplayer airspace ----
const server = http.createServer(app);
const io = new Server(server, { cors: { origin: '*' } });
const { getRoomOccupancy, getMembers } = registerAirspaceNio(io);
app.get('/airspace/rooms', (req, res) => {
  const roomId = String(req.query.room ?? '');
  res.json({ roomId, occupants: getRoomOccupancy(roomId), members: getMembers(roomId) });
});

server.listen(PORT, () => {
  console.log(`[aircraft] server + airspace listening on :${PORT}`);
});

export { app, server, io };
