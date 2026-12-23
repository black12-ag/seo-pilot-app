/** The menu's way into the app: "Open app" with a session, else "Sign in". */
export function AccountLink({
  signedIn,
  className,
}: {
  signedIn: boolean;
  className?: string;
}) {
  return (
    <a className={className} href={signedIn ? "/" : "/sign-in"}>
      {signedIn ? "Open app" : "Sign in"}
    </a>
  );
}
