import { SignInButton, UserProfile, useUser } from '@clerk/react';

export default function Profile() {
  const clerkEnabled = Boolean(import.meta.env.VITE_CLERK_PUBLISHABLE_KEY);

  if (!clerkEnabled) {
    return (
      <section className="profile-page">
        <h1>Profile</h1>
        <p>Registration and profile management are not configured yet.</p>
        <p>Add <code>VITE_CLERK_PUBLISHABLE_KEY</code> to <code>.env.local</code>.</p>
      </section>
    );
  }

  return (
    <section className="profile-page">
      <ClerkProfile />
    </section>
  );
}

function ClerkProfile() {
  const { isSignedIn } = useUser();

  return (
    <>
      {!isSignedIn ? (
        <>
          <h1>Sign in to your profile</h1>
          <SignInButton mode="modal">
            <button className="cta">Sign in or register</button>
          </SignInButton>
        </>
      ) : (
        <>
          <h1>My profile</h1>
          <UserProfile routing="path" path="/profile" />
        </>
      )}
    </>
  );
}
