// Lightweight cross-platform haptic feedback service (Android WebView + Web Vibration API)
class HapticsService {
  private enabled = true;

  setEnabled(enabled: boolean) {
    this.enabled = enabled;
  }

  private vibrate(pattern: number | number[]) {
    if (!this.enabled || typeof navigator === 'undefined' || typeof navigator.vibrate !== 'function') {
      return;
    }
    try {
      navigator.vibrate(pattern);
    } catch {
      // Ignore platforms that block vibration without prior gesture
    }
  }

  light() {
    this.vibrate(12);
  }

  medium() {
    this.vibrate(25);
  }

  success() {
    this.vibrate([18, 45, 32]);
  }

  error() {
    this.vibrate([45, 35, 45]);
  }
}

export const hapticsService = new HapticsService();
