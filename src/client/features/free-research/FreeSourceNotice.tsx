import type { ReactNode } from "react";
import { Link } from "@tanstack/react-router";
import { Info } from "lucide-react";
import {
  Alert,
  AlertDescription,
  AlertTitle,
} from "@/client/components/ui/alert";
import { dataforseoHelpLinkOptions } from "@/client/navigation/items";

/** Says where a free page's data comes from, and what only a key adds. */
export function FreeSourceNotice({
  title,
  keyAdds,
  children,
}: {
  title: string;
  /** Finishes "… need an optional DataForSEO key." */
  keyAdds: string;
  children: ReactNode;
}) {
  return (
    <Alert variant="info">
      <Info />
      <AlertTitle>{title}</AlertTitle>
      <AlertDescription>
        <p>
          {children} {keyAdds} need an optional{" "}
          <Link {...dataforseoHelpLinkOptions} className="underline">
            DataForSEO key
          </Link>
          .
        </p>
      </AlertDescription>
    </Alert>
  );
}
