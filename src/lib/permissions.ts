// src/lib/permissions.ts

import { Role } from '@prisma/client';
import { requireAuth } from './auth-helpers';
import { Session } from 'next-auth';

export const ROLE_PERMISSIONS: Record<Role, {
  canSell: boolean;
  canBuy: boolean;
  canBuyFromFabrica: boolean;
  canBuyFromMayorista: boolean;
  canBuyFromMinorista: boolean;
  canAccessAdmin: boolean;
  canCreateFactoryProducts: boolean;
  canManageInventory: boolean;
  canCreateFlashDeals: boolean;
  canViewAllOrders: boolean;
}> = {
  MINORISTA: {
    canSell: false,
    canBuy: true,
    canBuyFromFabrica: true,
    canBuyFromMayorista: true,
    canBuyFromMinorista: false,
    canAccessAdmin: false,
    canCreateFactoryProducts: false,
    canManageInventory: false,
    canCreateFlashDeals: false,
    canViewAllOrders: false,
  },
  MAYORISTA: {
    canSell: true,
    canBuy: true,
    canBuyFromFabrica: true,
    canBuyFromMayorista: true,
    canBuyFromMinorista: false,
    canAccessAdmin: false,
    canCreateFactoryProducts: false,
    canManageInventory: true,
    canCreateFlashDeals: true,
    canViewAllOrders: false,
  },
  FABRICA: {
    canSell: true,
    canBuy: false,
    canBuyFromFabrica: false,
    canBuyFromMayorista: false,
    canBuyFromMinorista: false,
    canAccessAdmin: false,
    canCreateFactoryProducts: true,
    canManageInventory: true,
    canCreateFlashDeals: true,
    canViewAllOrders: false,
  },
  ADMIN: {
    canSell: false,
    canBuy: false,
    canBuyFromFabrica: false,
    canBuyFromMayorista: false,
    canBuyFromMinorista: false,
    canAccessAdmin: true,
    canCreateFactoryProducts: false,
    canManageInventory: false,
    canCreateFlashDeals: false,
    canViewAllOrders: true,
  },
};

export type PermissionKey = keyof typeof ROLE_PERMISSIONS[Role];

export function hasPermission(role: Role, permission: PermissionKey): boolean {
  return ROLE_PERMISSIONS[role]?.[permission] ?? false;
}

export function getPermissions(role: Role) {
  return ROLE_PERMISSIONS[role];
}

// Verifica si un rol puede comprar de otro rol
export function canBuyFrom(buyerRole: Role, sellerRole: Role): boolean {
  if (buyerRole === 'ADMIN' || buyerRole === 'FABRICA') return false;
  if (sellerRole === 'MINORISTA') return false;
  if (buyerRole === 'MINORISTA') {
    return sellerRole === 'MAYORISTA' || sellerRole === 'FABRICA';
  }
  if (buyerRole === 'MAYORISTA') {
    return sellerRole === 'MAYORISTA' || sellerRole === 'FABRICA';
  }
  return false;
}

// Verifica si un rol puede vender a otro rol
export function canSellTo(sellerRole: Role, buyerRole: Role): boolean {
  return canBuyFrom(buyerRole, sellerRole);
}

export function requirePermission(permission: PermissionKey) {
  return async function <T>(
    fn: (session: Session) => Promise<T>
  ): Promise<T> {
    const session = await requireAuth();
    if (!hasPermission(session.user.role as Role, permission)) {
      throw new Error(`Sin permisos: ${permission} requerido para rol ${session.user.role}`);
    }
    return fn(session);
  };
}

