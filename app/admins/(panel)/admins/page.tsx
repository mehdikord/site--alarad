import type { Metadata } from 'next';
import { Trash2 } from 'lucide-react';
import { db } from '@/lib/db';
import { requireAdmin } from '@/lib/auth/admin';
import { AdminPageHeader } from '@/components/admin/ui';
import { ConfirmAction } from '@/components/admin/form';
import { Badge, Table, Td, Th, THead, Tr } from '@/components/admin/table';
import { AdminModalButton, MyPasswordButton } from '@/components/admin/system/admin-forms';
import { fDate, fDateTime } from '@/lib/admin/sales/shared';
import { changeMyPasswordAction, deleteAdminAction, saveAdminAction, signOutOthersAction } from './actions';

export const metadata: Metadata = { title: 'مدیران سیستم' };

export default async function AdminsPage() {
  const me = await requireAdmin();
  const admins = await db.admin.findMany({
    orderBy: { id: 'asc' },
    select: { id: true, name: true, phone: true, isActive: true, lastLoginAt: true, lastLoginIp: true, createdAt: true },
  });
  return (
    <>
      <AdminPageHeader
        title="مدیران سیستم"
        description="ورود به پنل با شمارهٔ موبایل و رمز عبور انجام می‌شود"
        action={
          <div className="flex flex-wrap items-center gap-2">
            <MyPasswordButton action={changeMyPasswordAction} signOutOthers={signOutOthersAction} />
            <AdminModalButton save={saveAdminAction} />
          </div>
        }
      />
      <Table>
        <THead>
          <Th>نام</Th>
          <Th>موبایل</Th>
          <Th>وضعیت</Th>
          <Th>آخرین ورود</Th>
          <Th>ایجاد</Th>
          <Th className="text-end">عملیات</Th>
        </THead>
        <tbody>
          {admins.map((a) => {
            const isMe = a.id === me.id;
            return (
              <Tr key={String(a.id)}>
                <Td>
                  <div className="flex items-center gap-2.5">
                    <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-ink-900 text-[0.75rem] font-medium text-cream-50">{a.name.trim().charAt(0)}</span>
                    <span className="font-medium text-ink-900">{a.name}</span>
                    {isMe && <Badge tone="bg-cream-200 text-ink-600">شما</Badge>}
                  </div>
                </Td>
                <Td>
                  <span dir="ltr" className="tabular-nums">
                    {a.phone}
                  </span>
                </Td>
                <Td>
                  {a.isActive ? (
                    <Badge dot tone="bg-sage-100 text-sage-700">
                      فعال
                    </Badge>
                  ) : (
                    <Badge dot>غیرفعال</Badge>
                  )}
                </Td>
                <Td className="text-[0.75rem] text-ink-500">
                  {fDateTime(a.lastLoginAt)}
                  {a.lastLoginIp && (
                    <p className="font-mono text-[0.625rem] text-ink-300" dir="ltr">
                      {a.lastLoginIp}
                    </p>
                  )}
                </Td>
                <Td className="text-[0.75rem] text-ink-500">{fDate(a.createdAt)}</Td>
                <Td className="text-end">
                  <div className="flex justify-end gap-1">
                    <AdminModalButton save={saveAdminAction} value={{ id: Number(a.id), name: a.name, phone: a.phone, isActive: a.isActive, isMe }} />
                    {!isMe && (
                      <ConfirmAction
                        action={deleteAdminAction}
                        fields={{ id: String(a.id) }}
                        size="icon-sm"
                        title="حذف"
                        confirm={{ title: `«${a.name}» حذف شود؟`, message: 'دسترسی این مدیر فوراً قطع می‌شود؛ سوابق او (تغییر وضعیت سفارش‌ها و…) باقی می‌مانند.' }}
                      >
                        <Trash2 className="size-3.5" />
                      </ConfirmAction>
                    )}
                  </div>
                </Td>
              </Tr>
            );
          })}
        </tbody>
      </Table>
    </>
  );
}
