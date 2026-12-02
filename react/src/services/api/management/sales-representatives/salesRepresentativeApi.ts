import type { ManagementRecord } from '../managementTypes';
import { createUser, deleteUser, getUsers, updateUser } from '@services/api/user/userApi';
import type { User, UserMutationPayload } from '@services/api/user/userTypes';

const sellerRole = 'Satıcı';

function salesRepresentative(user: User): ManagementRecord {
  const tiers = user.bonusTiers ?? [];
  return {
    id: String(user.id),
    name: `${user.first_name} ${user.last_name}`.trim(),
    email: user.email,
    phone: user.phone,
    status: user.status,
    bonusMethod: user.bonusMethod === 'tiered' ? 'staged' : 'flat',
    bonusPercent: `${user.bonusPercent ?? 0}%`,
    bonusStages:
      tiers.length > 0 ? tiers.map((tier) => `${tier.from}:${tier.percent}`).join(', ') : '—'
  };
}

export async function getManagementSalesRepresentatives(): Promise<ManagementRecord[]> {
  const response = await getUsers({ limit: 10_000, roles: sellerRole });
  if (!response.success) throw new Error(response.message);
  return response.users.map(salesRepresentative);
}

function splitName(name: string): [string, string] {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  return [parts.shift() ?? '', parts.join(' ')];
}

function parseBonusStages(value: string): { from: number; percent: number }[] {
  if (!value.trim() || value.trim() === '—') return [];
  return value.split(',').map((stage) => {
    const [fromValue, percentValue] = stage.split(':').map((part) => part.trim());
    return { from: Number(fromValue), percent: Number(percentValue) };
  });
}

function salesRepresentativePayload(
  representative: Omit<ManagementRecord, 'id'>
): UserMutationPayload {
  const [firstName, lastName] = splitName(representative.name);
  const bonusMethod = representative.bonusMethod === 'staged' ? 'tiered' : 'fixed';
  return {
    first_name: firstName,
    last_name: lastName,
    email: representative.email.trim(),
    phone: representative.phone?.trim() ?? '',
    role: sellerRole,
    status: representative.status === 'inactive' ? 'inactive' : 'active',
    bonusMethod,
    bonusPercent: Number.parseFloat(representative.bonusPercent) || 0,
    bonusTiers: bonusMethod === 'tiered' ? parseBonusStages(representative.bonusStages ?? '') : [],
    ...(representative.password ? { password: representative.password } : {})
  };
}

export async function saveManagementSalesRepresentative(
  representative: Omit<ManagementRecord, 'id'>,
  representativeId?: string
): Promise<void> {
  const response = representativeId
    ? await updateUser({
        id: Number(representativeId),
        values: salesRepresentativePayload(representative)
      })
    : await createUser(salesRepresentativePayload(representative));
  if (!response.success) throw new Error(response.message);
}

export async function deleteManagementSalesRepresentative(representativeId: string): Promise<void> {
  const response = await deleteUser(Number(representativeId));
  if (!response.success) throw new Error(response.message);
}
