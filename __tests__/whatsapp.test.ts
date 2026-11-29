jest.mock('../src/lib/supabase', () => ({ supabase: {} }));
import { firstWhatsApp, whatsappLink } from '../src/lib/chat';

// WhatsApp from a Servly chat (owner 2026-11-28): first message says it comes from Servly.
describe('WhatsApp from a Servly chat', () => {
  it('adds the Antigua code to 7-digit numbers and fills in the message', () => {
    expect(whatsappLink('773-7859', 'Hi there')).toBe('https://wa.me/12687737859?text=Hi%20there');
    expect(whatsappLink('+1 (268) 773-7859', 'a&b')).toBe('https://wa.me/12687737859?text=a%26b');
  });
  it('customer to business', () => {
    expect(firstWhatsApp({ iAmMerchant: false, me: 'Keisha', them: "Yonnie J's", listing: 'Event Photography' }))
      .toBe('Hi, I\'m Keisha, a Servly customer. I\'m messaging about your listing "Event Photography" on Servly.');
  });
  it('business to customer', () => {
    expect(firstWhatsApp({ iAmMerchant: true, me: "Yonnie J's Photo Media Events", them: 'Keisha', listing: 'Event Photography' }))
      .toBe('Hi Keisha, this is Yonnie J\'s Photo Media Events from Servly, about your note on "Event Photography".');
  });
});

import { findPhones, withNumber } from '../src/lib/chat';

describe('phone numbers typed in a chat', () => {
  it('finds local and international numbers', () => {
    expect(findPhones('Call me on 773-1234 please')).toEqual(['773-1234']);
    expect(findPhones('My number: +1 (268) 773-7859')).toEqual(['+1 (268) 773-7859']);
    expect(findPhones('268 464 0000 or 7731234')).toEqual(['268 464 0000', '7731234']);
  });
  it('ignores prices, years, times and dates', () => {
    expect(findPhones('It is EC$500, on 29/11/2026 at 10:30, since 2026')).toEqual([]);
  });
  it('lists the same number once', () => {
    expect(findPhones('773-1234 again 7731234')).toEqual(['773-1234']);
  });
  it('adds the note form number to the message', () => {
    expect(withNumber('Hi', ' 773-1234 ')).toBe('Hi\n\nMy number: 773-1234');
    expect(withNumber('Hi', '')).toBe('Hi');
  });
});
