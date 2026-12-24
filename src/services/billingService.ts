import { Capacitor } from '@capacitor/core';
import { NativePurchases, PURCHASE_TYPE, type Product } from '@capgo/native-purchases';

// Google Play Console Product IDs (must match Play Console exactly!)
export const GEM_PRODUCT_IDS = {
  gems_10: 'gems_10',
  gems_50: 'gems_50',
  gems_100: 'gems_100',
} as const;

export type GemPackId = keyof typeof GEM_PRODUCT_IDS;

export const GEM_PACK_AMOUNTS: Record<GemPackId, number> = {
  gems_10: 10,
  gems_50: 50,
  gems_100: 100,
};

// 1 Subscription Product in Google Play Console ("lucky_vip") with 2 Base Plans ("monthly", "yearly")
export const VIP_SUBSCRIPTION_ID = 'lucky_vip';
export const VIP_BASE_PLANS = {
  monthly: 'monthly',
  yearly: 'yearly',
} as const;

export type VipPlanKey = keyof typeof VIP_BASE_PLANS;

export interface PurchaseResult {
  ok: boolean;
  canceled?: boolean;
  error?: string;
  isDemo?: boolean;
}

class BillingService {
  private inappProducts = new Map<string, Product>();
  private subProducts = new Map<string, Product>();
  private loaded = false;

  isNative(): boolean {
    return Capacitor.isNativePlatform();
  }

  /**
   * Preloads localized Google Play prices & offer tokens for Gems and VIP.
   * Safe to call multiple times; no-op on web.
   */
  async loadProducts(): Promise<void> {
    if (!this.isNative()) return;

    try {
      const { isBillingSupported } = await NativePurchases.isBillingSupported();
      if (!isBillingSupported) return;

      // 1. Load one-time consumable Gem packs
      try {
        const { products } = await NativePurchases.getProducts({
          productIdentifiers: Object.values(GEM_PRODUCT_IDS),
          productType: PURCHASE_TYPE.INAPP,
        });
        for (const p of products || []) {
          if (p.identifier) {
            this.inappProducts.set(p.identifier, p);
          }
        }
      } catch (e) {
        console.warn('[Billing] Failed to load INAPP products:', e);
      }

      // 2. Load VIP subscription plans (monthly & yearly base plans under "lucky_vip")
      try {
        const { products } = await NativePurchases.getProducts({
          productIdentifiers: [VIP_SUBSCRIPTION_ID],
          productType: PURCHASE_TYPE.SUBS,
        });
        for (const p of products || []) {
          // On Android, getProducts() returns one entry per base plan where p.identifier is the base plan id (e.g. "monthly" / "yearly")
          const key = p.identifier || p.planIdentifier || '';
          if (key) {
            this.subProducts.set(key, p);
          }
        }
      } catch (e) {
        console.warn('[Billing] Failed to load SUBS products:', e);
      }

      this.loaded = this.inappProducts.size > 0 || this.subProducts.size > 0;
    } catch (err) {
      console.warn('[Billing] Billing init skipped:', err);
    }
  }

  getGemPrice(packId: GemPackId, fallback: string): string {
    const p = this.inappProducts.get(packId);
    return p?.priceString || fallback;
  }

  getVipPrice(plan: VipPlanKey, fallback: string): string {
    const p = this.subProducts.get(plan);
    return p?.priceString || fallback;
  }

  getVipYearlyMonthlyEquivalent(locale: string, fallback: string): string {
    const p = this.subProducts.get('yearly');
    if (!p || typeof p.price !== 'number' || !p.price || !p.currencyCode) {
      return fallback;
    }
    try {
      return new Intl.NumberFormat(locale, {
        style: 'currency',
        currency: p.currencyCode,
        maximumFractionDigits: 2,
      }).format(p.price / 12);
    } catch {
      return fallback;
    }
  }

  /**
   * Purchases a consumable Gem pack via Google Play Billing.
   * On web preview, resolves immediately in demo mode.
   */
  async purchaseGemPack(packId: GemPackId): Promise<PurchaseResult> {
    if (!this.isNative()) {
      return { ok: true, isDemo: true };
    }

    try {
      const { isBillingSupported } = await NativePurchases.isBillingSupported();
      if (!isBillingSupported) {
        return { ok: false, error: 'Google Play Billing is not available on this device.' };
      }

      if (!this.loaded) {
        await this.loadProducts();
      }

      const cached = this.inappProducts.get(packId);

      await NativePurchases.purchaseProduct({
        productIdentifier: packId,
        productType: PURCHASE_TYPE.INAPP,
        isConsumable: true,
        autoAcknowledgePurchases: true,
        ...(cached?.offerToken ? { offerToken: cached.offerToken } : {}),
      });

      return { ok: true };
    } catch (err: any) {
      const code = String(err?.code || '');
      const msg = String(err?.message || 'Purchase failed');
      if (code === 'USER_CANCELED' || msg.toLowerCase().includes('cancel')) {
        return { ok: false, canceled: true };
      }
      console.error('[Billing] Gem purchase error:', err);
      return { ok: false, error: msg };
    }
  }

  /**
   * Purchases the Monthly or Yearly VIP subscription via Google Play Billing.
   * On web preview, resolves immediately in demo mode.
   */
  async purchaseVip(plan: VipPlanKey): Promise<PurchaseResult> {
    if (!this.isNative()) {
      return { ok: true, isDemo: true };
    }

    try {
      const { isBillingSupported } = await NativePurchases.isBillingSupported();
      if (!isBillingSupported) {
        return { ok: false, error: 'Google Play Billing is not available on this device.' };
      }

      if (!this.loaded) {
        await this.loadProducts();
      }

      const cached = this.subProducts.get(plan);

      await NativePurchases.purchaseProduct({
        productIdentifier: VIP_SUBSCRIPTION_ID,
        planIdentifier: VIP_BASE_PLANS[plan],
        productType: PURCHASE_TYPE.SUBS,
        autoAcknowledgePurchases: true,
        ...(cached?.offerToken ? { offerToken: cached.offerToken } : {}),
      });

      return { ok: true };
    } catch (err: any) {
      const code = String(err?.code || '');
      const msg = String(err?.message || 'Subscription failed');
      if (code === 'USER_CANCELED' || msg.toLowerCase().includes('cancel')) {
        return { ok: false, canceled: true };
      }
      console.error('[Billing] VIP purchase error:', err);
      return { ok: false, error: msg };
    }
  }

  /**
   * Checks Google Play for an active VIP subscription (used on startup & Restore button).
   */
  async checkActiveVip(): Promise<{ active: boolean; plan?: VipPlanKey }> {
    if (!this.isNative()) {
      return { active: false };
    }

    try {
      const { isBillingSupported } = await NativePurchases.isBillingSupported();
      if (!isBillingSupported) return { active: false };

      const { purchases } = await NativePurchases.getPurchases({
        productType: PURCHASE_TYPE.SUBS,
      });

      const vipPurchase = (purchases || []).find(
        (p) =>
          p.productIdentifier === VIP_SUBSCRIPTION_ID ||
          p.productIdentifier?.includes('vip')
      );

      if (!vipPurchase) {
        return { active: false };
      }

      const planId = String((vipPurchase as any).planIdentifier || '');
      const plan: VipPlanKey =
        planId === 'yearly' ||
        vipPurchase.productIdentifier?.includes('yearly')
          ? 'yearly'
          : 'monthly';

      return { active: true, plan };
    } catch (err) {
      console.warn('[Billing] checkActiveVip failed:', err);
      return { active: false };
    }
  }

  async restorePurchases(): Promise<{ active: boolean; plan?: VipPlanKey }> {
    if (!this.isNative()) {
      return { active: false };
    }
    try {
      await NativePurchases.restorePurchases();
    } catch (err) {
      console.warn('[Billing] restorePurchases warning:', err);
    }
    return this.checkActiveVip();
  }
}

export const billingService = new BillingService();
