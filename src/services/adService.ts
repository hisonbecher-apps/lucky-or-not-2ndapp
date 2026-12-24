import { AdMob, AdmobConsentStatus, RewardAdOptions, AdMobRewardItem } from '@capacitor-community/admob';
import { Capacitor } from '@capacitor/core';

// Production unit IDs (found in your AdMob dashboard)
const PROD_REWARDED_ID = 'ca-app-pub-7554968857567124/4079131486';
const PROD_INTERSTITIAL_ID = 'ca-app-pub-7554968857567124/3390737906';

// Official Google AdMob Test IDs
const TEST_REWARDED_ID = 'ca-app-pub-3940256099942544/5224354917';
const TEST_INTERSTITIAL_ID = 'ca-app-pub-3940256099942544/1033173712';

// Check if we are in development mode
const isDev = import.meta.env.DEV;

class AdService {
  private isInitialized = false;
  private consentChecked = false;

  async initialize() {
    if (!Capacitor.isNativePlatform() || this.isInitialized) return;

    try {
      await AdMob.initialize({});
      this.isInitialized = true;
    } catch (error) {
      console.error('AdMob initialization failed', error);
    }
  }

  private async ensureConsent() {
    if (!Capacitor.isNativePlatform() || this.consentChecked) return;
    this.consentChecked = true;
    try {
      const consentInfo = await AdMob.requestConsentInfo();
      if (
        consentInfo.isConsentFormAvailable &&
        consentInfo.status === AdmobConsentStatus.REQUIRED
      ) {
        await AdMob.showConsentForm();
      }
    } catch (consentErr) {
      console.warn('AdMob consent check skipped/failed:', consentErr);
    }
  }

  async showInterstitial() {
    if (!Capacitor.isNativePlatform()) {
      return;
    }

    await this.initialize();
    await this.ensureConsent();

    const options = {
      adId: isDev ? TEST_INTERSTITIAL_ID : PROD_INTERSTITIAL_ID,
      isTesting: isDev,
    };

    try {
      await AdMob.prepareInterstitial(options);
      await AdMob.showInterstitial();
    } catch (error) {
      console.error('Failed to show interstitial ad', error);
    }
  }

  async showRewardedAd(): Promise<AdMobRewardItem | null> {
    if (!Capacitor.isNativePlatform()) {
      // Return a fake reward for web development
      return { type: 'credits', amount: 3 };
    }

    await this.initialize();
    await this.ensureConsent();

    const options: RewardAdOptions = {
      adId: isDev ? TEST_REWARDED_ID : PROD_REWARDED_ID,
      isTesting: isDev,
    };

    try {
      await AdMob.prepareRewardVideoAd(options);
      const reward = await AdMob.showRewardVideoAd();
      return reward;
    } catch (error) {
      console.error('Failed to show rewarded ad', error);
      return null;
    }
  }
}

export const adService = new AdService();
