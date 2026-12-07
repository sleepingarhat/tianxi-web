import { jobMembership } from './job-membership.server';
import { removeProMember } from './telegram-pro.server';

/** Re-evaluate all entitlement sources, not just the pass/subscription that changed. */
export async function reconcileProChannelAccess(userId:string) {
  if((await jobMembership(userId)).hasPro)return false;
  await removeProMember(userId);
  return true;
}