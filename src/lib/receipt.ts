import { Platform } from 'react-native';
import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import { colors, flag } from './theme';

// Your business details, printed at the top of every receipt. Fill in what you'd like merchants to see.
export const SELLER = { name: 'Servly AG', address: 'Old Road Village, St. Mary\'s Parish, Antigua and Barbuda', phone: '+1 (268) 773-7859', email: 'support@servlyag.com', website: '' };

export type Payment = {
  id: string; tier_id: string; amount: number; currency: string; booking_addon: boolean;
  provider: string; provider_ref: string | null; paid_at: string; tiers: { name: string } | null;
  discount?: number; promo_code?: string | null; // v23: a promo code's discount on the plan price
  abst?: number; abst_rate?: number | null; abst_number?: string | null; // v37: ABST inside the amount (0 = none)
};

export const receiptNumber = (p: Payment) => `SRV-${new Date(p.paid_at).getFullYear()}-${p.id.slice(0, 8).toUpperCase()}`;
export const money = (p: Payment) => `${p.currency} ${Number(p.amount).toFixed(2)}`;

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);

function receiptHtml(p: Payment, business: string, email: string) {
  const ribbon = flag.map((s) => `<div style="flex:${s.flex};background:${s.color}"></div>`).join('');
  const method = p.provider === 'manual' ? 'Manual payment' : esc(p.provider);
  const date = new Date(p.paid_at).toLocaleDateString(undefined, { year: 'numeric', month: 'long', day: 'numeric' });
  const row = (a: string, b: string) => `<tr><td>${a}</td><td style="text-align:right">${b}</td></tr>`;
  return `<!doctype html><html><head><meta charset="utf-8"><title>Receipt ${receiptNumber(p)}</title>
<style>
  body{font-family:-apple-system,Segoe UI,Roboto,Arial,sans-serif;color:${colors.ink};margin:0;padding:32px;background:#fff}
  .ribbon{display:flex;height:6px;border-radius:3px;overflow:hidden;margin-bottom:24px}
  h1{margin:0;font-size:28px} .muted{color:${colors.muted};font-size:14px;line-height:1.5}
  table{width:100%;border-collapse:collapse;margin-top:24px;font-size:15px}
  td{padding:10px 0;border-bottom:1px solid ${colors.border}} .total td{font-weight:800;font-size:18px;border-bottom:none}
  .head{display:flex;justify-content:space-between;gap:24px;align-items:flex-start}
  .tag{color:${colors.blue};font-weight:800;letter-spacing:2px;font-size:12px}
</style></head><body>
  <div class="ribbon">${ribbon}</div>
  <div class="head">
    <div><div class="tag">RECEIPT</div><h1>${esc(SELLER.name)}</h1>
      <div class="muted">${[SELLER.address, SELLER.phone, SELLER.email, SELLER.website].filter(Boolean).map(esc).join('<br>')}</div></div>
    <div class="muted" style="text-align:right">${Number(p.abst ?? 0) > 0 ? 'Tax receipt' : 'Receipt'} no. <b>${receiptNumber(p)}</b><br>Date: ${date}<br>Status: <b>Paid</b>${p.abst_number ? `<br>ABST Reg. no. ${esc(p.abst_number)}` : ''}</div>
  </div>
  <div class="muted" style="margin-top:24px">Billed to<br><b style="color:${colors.ink}">${esc(business || 'Servly merchant')}</b>${email ? `<br>${esc(email)}` : ''}</div>
  <table>
    ${row(`${esc(p.tiers?.name ?? p.tier_id)} plan, 1 month`, '')}
    ${p.booking_addon ? row('Bookings upgrade, 1 month', '') : ''}
    ${Number(p.discount ?? 0) > 0 ? row(`Promo code ${esc(p.promo_code ?? '')}`, `&minus;${p.currency} ${Number(p.discount).toFixed(2)}`) : ''}
    ${Number(p.abst ?? 0) > 0 ? row('Subtotal', `${p.currency} ${(Number(p.amount) - Number(p.abst)).toFixed(2)}`) : ''}
    ${Number(p.abst ?? 0) > 0 ? row(`ABST ${Number(Number(p.abst_rate ?? 17).toFixed(2))}%${p.abst_number ? ` (Reg. no. ${esc(p.abst_number)})` : ''}`, `${p.currency} ${Number(p.abst).toFixed(2)}`) : ''}
    ${row('Payment method', method + (p.provider_ref ? ` (${esc(p.provider_ref)})` : ''))}
    <tr class="total"><td>Total paid</td><td style="text-align:right">${money(p)}</td></tr>
  </table>
  <p class="muted" style="margin-top:32px">Thank you for growing your business with Servly AG. Whatever you need, someone's ready.</p>
</body></html>`;
}

// Web: print the receipt from an invisible frame on the same page (no pop-up for the browser to block);
// the print window lets people choose "Save as PDF". If printing isn't possible, download it as a file.
function printOnWeb(html: string, fileName: string) {
  const frame = document.createElement('iframe');
  frame.setAttribute('aria-hidden', 'true');
  Object.assign(frame.style, { position: 'fixed', right: '0', bottom: '0', width: '0', height: '0', border: '0' });
  document.body.appendChild(frame);
  const cleanUp = () => setTimeout(() => frame.remove(), 1000);
  try {
    const doc = frame.contentWindow!.document;
    doc.open(); doc.write(html); doc.close();
    setTimeout(() => {
      try { frame.contentWindow!.focus(); frame.contentWindow!.print(); } catch { downloadFile(html, fileName); }
      cleanUp();
    }, 300);
  } catch {
    frame.remove();
    downloadFile(html, fileName);
  }
}

// Save the receipt as a file the person can open and print later.
function downloadFile(html: string, fileName: string) {
  const url = URL.createObjectURL(new Blob([html], { type: 'text/html' }));
  const a = document.createElement('a');
  a.href = url; a.download = fileName;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

// Phones: make a PDF and open the share sheet (save to Files, WhatsApp, email). Web: Print / Save as PDF.
export async function downloadReceipt(p: Payment, business: string, email: string) {
  const html = receiptHtml(p, business, email);
  if (Platform.OS === 'web') return printOnWeb(html, `Servly-receipt-${receiptNumber(p)}.html`);
  const { uri } = await Print.printToFileAsync({ html });
  if (await Sharing.isAvailableAsync()) {
    await Sharing.shareAsync(uri, { mimeType: 'application/pdf', UTI: 'com.adobe.pdf', dialogTitle: `Receipt ${receiptNumber(p)}` });
  } else {
    await Print.printAsync({ uri });
  }
}
