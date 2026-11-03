'use client';
import type { User } from '@services/api/user/userTypes';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter
} from '@shared/components/ui/Dialog';
import { Avatar, AvatarImage, AvatarFallback } from '@shared/components/ui/Avatar';
import { Button } from '@shared/components/ui/Button';
import { Card, CardContent } from '@shared/components/ui/Card';
import { ScrollArea } from '@shared/components/ui/ScrollArea';
export function UserDetailDialog({ user, onClose }: { user: User; onClose: () => void }) {
  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <DialogContent className='grid max-h-[calc(100dvh-2rem)] grid-rows-[auto_minmax(0,1fr)_auto] gap-0 overflow-hidden p-0 sm:max-w-4xl'>
        <DialogHeader className='border-b px-6 py-5 pr-12'>
          <DialogTitle>
            {user.first_name} {user.last_name}
          </DialogTitle>
          <DialogDescription>İstifadəçi məlumatları</DialogDescription>
        </DialogHeader>
        <ScrollArea className='min-h-0'>
          <div className='grid gap-6 p-6 md:grid-cols-[220px_1fr]'>
            <Card>
              <CardContent className='flex flex-col items-center gap-4 p-6'>
                <Avatar className='size-24'>
                  <AvatarImage src={user.avatarUrl} alt={user.first_name} />
                  <AvatarFallback>{user.first_name.slice(0, 2).toUpperCase()}</AvatarFallback>
                </Avatar>
                <p className='text-lg font-semibold'>
                  {user.first_name} {user.last_name}
                </p>
              </CardContent>
            </Card>
            <dl className='divide-y'>
              {Object.entries({
                Email: user.email,
                Telefon: user.phone || '—',
                Rol: user.role,
                Status: user.status === 'Active' ? 'Aktiv' : 'Passiv',
                Mağaza: user.store || '—',
                'Bonus metodu': user.bonusMethod === 'tiered' ? 'Mərhələli' : 'Sabit',
                'Bonus %':
                  user.bonusMethod === 'tiered'
                    ? user.bonusTiers?.map((t) => `${t.from} ₼: ${t.percent}%`).join(', ')
                    : `${user.bonusPercent ?? 0}%`
              }).map(([label, value]) => (
                <div
                  key={label}
                  className='grid grid-cols-[120px_minmax(0,1fr)] gap-3 py-3 text-sm'
                >
                  <dt className='text-muted-foreground'>{label}</dt>
                  <dd className='break-words font-medium'>{value || '—'}</dd>
                </div>
              ))}
            </dl>
          </div>
        </ScrollArea>
        <DialogFooter className='m-0 border-t px-6 py-4'>
          <Button variant='outline' onClick={onClose}>
            Bağla
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
