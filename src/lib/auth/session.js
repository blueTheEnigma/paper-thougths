import { auth } from '@/auth';

/**
 * Native NextAuth server-side session helper for Server Components & API Routes.
 * Replaces the legacy `@clerk/nextjs/server` shim.
 */
export async function getCurrentUser() {
  try {
    const session = await auth();
    if (!session?.user) return null;

    const fullName = (session.user.name || '').trim();
    const nameParts = fullName ? fullName.split(/\s+/) : [];
    const firstName = nameParts[0] || '';
    const lastName = nameParts.slice(1).join(' ') || '';
    const email = session.user.email || '';

    return {
      id: session.user.id,
      email,
      name: fullName,
      firstName,
      lastName,
      lkid: session.user.lkid || null,
      onboarded: Boolean(session.user.onboarded),
      username: email ? email.split('@')[0] : 'user',
      // Transitional aliases preserved while downstream callers are modularized in Sections 2-6
      primaryEmailAddress: { emailAddress: email },
      emailAddresses: [{ emailAddress: email }],
    };
  } catch (error) {
    if (error?.digest === 'DYNAMIC_SERVER_USAGE') {
      throw error;
    }
    console.error('getCurrentUser error:', error);
    return null;
  }
}

export const currentUser = getCurrentUser;
