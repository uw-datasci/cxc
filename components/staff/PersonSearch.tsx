import { MagnifyingGlassIcon } from "@phosphor-icons/react/dist/ssr";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

type PersonSearchProps = {
  action: string;
  query: string;
  label?: string;
  placeholder?: string;
  params?: Record<string, string>;
};

/** GET search form: submits `?q=` (plus `params`) back to the page, so results are server-rendered. */
export function PersonSearch({
  action,
  query,
  label = "Search people",
  placeholder = "Name or email",
  params = {},
}: PersonSearchProps) {
  return (
    <form action={action} role="search" className="flex max-w-xl gap-2">
      {Object.entries(params).map(([name, value]) => (
        <input key={name} type="hidden" name={name} value={value} />
      ))}
      <Input
        type="search"
        name="q"
        defaultValue={query}
        placeholder={placeholder}
        aria-label={label}
        className="bg-card"
      />
      <Button type="submit" variant="outline">
        <MagnifyingGlassIcon aria-hidden />
        Search
      </Button>
    </form>
  );
}
