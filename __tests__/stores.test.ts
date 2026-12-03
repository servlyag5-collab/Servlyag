import { deviceOf } from '../src/lib/stores';

describe('deviceOf (which store the /get page offers)', () => {
  it('iPhone and iPad go to the App Store', () => {
    expect(deviceOf('Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15')).toBe('iphone');
    expect(deviceOf('Mozilla/5.0 (iPad; CPU OS 17_0 like Mac OS X)')).toBe('iphone');
    // iPads that say they are a Mac, but have a touch screen
    expect(deviceOf('Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15', 5)).toBe('iphone');
  });
  it('Android phones go to Google Play', () => {
    expect(deviceOf('Mozilla/5.0 (Linux; Android 14; SM-A156U) AppleWebKit/537.36 Chrome/131 Mobile Safari/537.36')).toBe('android');
  });
  it('computers get both stores', () => {
    expect(deviceOf('Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15', 0)).toBe('computer');
    expect(deviceOf('Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/131')).toBe('computer');
  });
});
