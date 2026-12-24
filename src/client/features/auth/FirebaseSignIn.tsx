import { GoogleSignInButton } from "./GoogleSignInButton";
import { useFirebaseAuth } from "./useFirebaseAuth";

/** "Continue with Google" on a self-hosted installation, with its error. */
export function FirebaseSignIn({ redirectTo }: { redirectTo: string }) {
  const { isStarting, error, start } = useFirebaseAuth(redirectTo);
  return (
    <>
      <GoogleSignInButton
        isBusy={isStarting}
        onClick={() => {
          void start();
        }}
      />
      {error ? (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      ) : null}
    </>
  );
}
