import { useState, type FormEvent } from "react";
import { Button } from "@/client/components/ui/button";
import { Checkbox } from "@/client/components/ui/checkbox";
import { Input } from "@/client/components/ui/input";
import { domainField } from "@/types/schemas/domain";

export const MAX_COMPETITORS = 3;

export type SavedCompetitor = { domain: string; name: string | null };

/** Picks up to three competitors, from the project's saved ones or typed in. */
export function CompetitorPicker({
  projectDomain,
  saved,
  selected,
  onSelectedChange,
}: {
  projectDomain: string | null;
  saved: SavedCompetitor[];
  selected: string[];
  onSelectedChange: (selected: string[]) => void;
}) {
  const [typed, setTyped] = useState<string[]>([]);
  const [draft, setDraft] = useState("");
  const [draftError, setDraftError] = useState<string | null>(null);

  const options = [
    ...saved,
    ...typed
      .filter((domain) => saved.every((item) => item.domain !== domain))
      .map((domain) => ({ domain, name: null })),
  ];
  const atLimit = selected.length >= MAX_COMPETITORS;

  function toggle(domain: string, checked: boolean) {
    onSelectedChange(
      checked
        ? [...selected, domain].slice(0, MAX_COMPETITORS)
        : selected.filter((item) => item !== domain),
    );
  }

  function addTyped(event: FormEvent) {
    event.preventDefault();
    const parsed = domainField.safeParse(draft);
    if (!parsed.success) {
      setDraftError("Enter a valid domain like example.com");
      return;
    }
    if (parsed.data === projectDomain) {
      setDraftError("That's this project's own domain.");
      return;
    }
    setDraftError(null);
    setDraft("");
    setTyped((current) => [...new Set([...current, parsed.data])]);
    if (!selected.includes(parsed.data)) toggle(parsed.data, true);
  }

  return (
    <>
      {options.length > 0 ? (
        <ul className="space-y-2">
          {options.map(({ domain, name }) => {
            const checked = selected.includes(domain);
            return (
              <li key={domain}>
                <label className="flex items-center gap-2">
                  <Checkbox
                    checked={checked}
                    disabled={!checked && atLimit}
                    onCheckedChange={(next) => toggle(domain, next)}
                  />
                  <span>{name ? `${name} (${domain})` : domain}</span>
                </label>
              </li>
            );
          })}
        </ul>
      ) : (
        <p className="text-muted-foreground">
          No saved competitors yet. Type a domain below.
        </p>
      )}
      <form className="flex flex-wrap gap-2" onSubmit={addTyped}>
        <Input
          aria-label="Competitor domain"
          aria-invalid={draftError ? true : undefined}
          placeholder="competitor.com"
          className="max-w-xs"
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
        />
        <Button type="submit" variant="outline" disabled={atLimit}>
          Add domain
        </Button>
      </form>
      {draftError ? (
        <p role="alert" className="text-destructive">
          {draftError}
        </p>
      ) : null}
    </>
  );
}
