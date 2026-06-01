import NextAuth, { DefaultSession } from "next-auth";

declare module "next-auth" {
  interface Session {
    user: {
      id: string;
      role: string;
      city: string;
      cityId?: string;
      provinceId?: string;
      isWaitlisted: boolean;
      latitude?: number;
      longitude?: number;
      mpSubscriptionId?: string;
      subscriptionActive?: boolean;
      storeName?: string;
      mfaEnabled?: boolean;
      mfaVerified?: boolean;
    } & DefaultSession["user"];
  }

  interface User {
    id: string;
    role: string;
    city: string;
    cityId?: string;
    provinceId?: string;
    isWaitlisted: boolean;
    latitude?: number;
    longitude?: number;
    mpSubscriptionId?: string;
    subscriptionActive?: boolean;
    storeName?: string;
    mfaEnabled?: boolean;
    mfaVerified?: boolean;
  }
}

declare module "next-auth/jwt" {
  interface JWT {
    id: string;
    role: string;
    city: string;
    cityId?: string;
    provinceId?: string;
    isWaitlisted?: boolean;
    latitude?: number;
    longitude?: number;
    mpSubscriptionId?: string;
    subscriptionActive?: boolean;
    storeName?: string;
    mfaEnabled?: boolean;
    mfaVerified?: boolean;
  }
}

