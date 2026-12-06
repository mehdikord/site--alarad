import 'server-only';
import type { Prisma } from '@prisma/client';
import { db } from '@/lib/db';
import { validateReceiver } from '@/lib/services/checkout';
import { normalizePhone, toLatinDigits } from '@/lib/format';

export const addressInclude = { province: true, city: true } satisfies Prisma.AddressInclude;

export const toAddressDTO = (a: Prisma.AddressGetPayload<{ include: typeof addressInclude }>) => ({
  id: Number(a.id),
  title: a.title ?? '',
  receiverName: a.receiverName,
  receiverPhone: a.receiverPhone,
  provinceId: Number(a.provinceId),
  provinceName: a.province.name,
  cityId: Number(a.cityId),
  cityName: a.city.name,
  postalCode: a.postalCode,
  address: a.address,
  unit: a.unit ?? '',
  isDefault: a.isDefault,
});

export type AddressDTO = ReturnType<typeof toAddressDTO>;

export const MAX_ADDRESSES = 20;

export async function addressesOf(userId: bigint) {
  const rows = await db.address.findMany({ where: { userId }, include: addressInclude, orderBy: [{ isDefault: 'desc' }, { updatedAt: 'desc' }] });
  return rows.map(toAddressDTO);
}

export interface AddressInput {
  title?: string;
  fullName?: string;
  phone?: string;
  provinceId?: number | string | null;
  cityId?: number | string | null;
  postalCode?: string;
  line1?: string;
  line2?: string;
  isDefault?: boolean;
}

/** validate the body of an address create/update request → column values or field errors */
export async function parseAddressInput(b: AddressInput) {
  const receiver = {
    fullName: String(b.fullName ?? ''),
    phone: String(b.phone ?? ''),
    provinceId: b.provinceId ?? null,
    cityId: b.cityId ?? null,
    postalCode: String(b.postalCode ?? ''),
    line1: String(b.line1 ?? ''),
    line2: String(b.line2 ?? ''),
  };
  const { errors, provinceId, cityId } = await validateReceiver(receiver as Parameters<typeof validateReceiver>[0]);
  if (Object.keys(errors).length) return { errors } as const;
  return {
    data: {
      title: String(b.title ?? '').trim().slice(0, 100) || null,
      receiverName: receiver.fullName.trim().slice(0, 255),
      receiverPhone: normalizePhone(receiver.phone),
      provinceId: provinceId!,
      cityId: cityId!,
      postalCode: toLatinDigits(receiver.postalCode).replace(/\D/g, ''),
      address: receiver.line1.trim().slice(0, 500),
      unit: receiver.line2.trim().slice(0, 255) || null,
    },
  } as const;
}
