import { useEffect, useId, useState } from "react";
import { Box, Button, FormControl, FormLabel, Input, Text } from "@chakra-ui/react";

type Result = { label: string; latitude: number; longitude: number };
type Place = [label: string, latitude: number, longitude: number, alias: string];
let places: Promise<Place[]> | undefined;

const normalize = (value: string) => value.toLocaleLowerCase().trim();

function loadPlaces() {
  if (!places) places = fetch(`${import.meta.env.BASE_URL}places-lk.json`).then(response => {
    if (!response.ok) throw new Error("Could not load place index");
    return response.json() as Promise<Place[]>;
  }).catch(error => {
    places = undefined;
    throw error;
  });
  return places;
}

export default function PlaceSearch({ label, value, selected, manual, onChange, onSelect }: {
  label: string; value: string; selected: boolean; manual: boolean;
  onChange: (value: string) => void; onSelect: (result: Result) => void;
}) {
  const id = useId();
  const [focused, setFocused] = useState(false);
  const [results, setResults] = useState<Result[]>([]);
  const [active, setActive] = useState(-1);
  const [message, setMessage] = useState("");
  useEffect(() => {
    setResults([]); setActive(-1); setMessage("");
    if (manual || selected || !focused || value.trim().length < 3) return;
    let active = true;
    const timer = window.setTimeout(async () => {
      setMessage("Searching…");
      try {
        const query = normalize(value);
        const data = await loadPlaces();
        const matches = data.filter(([name, , , alias]) =>
          normalize(name).includes(query) || normalize(alias).includes(query));
        const startsWith = ([name, , , alias]: Place) =>
          normalize(name).startsWith(query) || normalize(alias).startsWith(query);
        const seen = new Set<string>();
        const suggestions = [...matches.filter(startsWith), ...matches.filter(place => !startsWith(place))]
          .filter(([label]) => {
            const key = normalize(label);
            if (seen.has(key)) return false;
            seen.add(key);
            return true;
          }).slice(0, 6).map(([label, latitude, longitude]) => ({ label, latitude, longitude }));
        if (!active) return;
        setResults(suggestions);
        setMessage(suggestions.length ? "" : "No matches. Try another name or set a pin on the map.");
      } catch {
        if (active) setMessage("Place search is unavailable. Set a pin on the map.");
      }
    }, 200);
    return () => { active = false; clearTimeout(timer); };
  }, [value, manual, selected, focused]);

  const choose = (result: Result) => {
    setFocused(false);
    onSelect(result);
  };
  const expanded = focused && results.length > 0;
  return <FormControl position="relative">
    <FormLabel htmlFor={id} fontSize="sm" color="teal.800">{label}</FormLabel>
    <Input id={id} bg="white" maxLength={255} value={value} autoComplete="off"
      role={manual ? undefined : "combobox"} aria-autocomplete={manual ? undefined : "list"}
      aria-expanded={manual ? undefined : expanded} aria-controls={expanded ? `${id}-places` : undefined}
      aria-activedescendant={expanded && active >= 0 ? `${id}-place-${active}` : undefined}
      placeholder={manual ? label : "Search a place in Sri Lanka"}
      onFocus={() => setFocused(true)} onBlur={() => setFocused(false)}
      onChange={event => { setFocused(true); onChange(event.target.value); }}
      onKeyDown={event => {
        if (event.key === "Escape") { setFocused(false); return; }
        if (!expanded) return;
        if (event.key === "ArrowDown" || event.key === "ArrowUp") {
          event.preventDefault();
          setActive(index => event.key === "ArrowDown" ? Math.min(index + 1, results.length - 1) : Math.max(index - 1, 0));
        } else if (event.key === "Enter") {
          event.preventDefault();
          choose(results[Math.max(active, 0)]);
        }
      }} />
    {expanded && <Box id={`${id}-places`} role="listbox" position="absolute" zIndex={2} w="full"
      mt={1} bg="white" boxShadow="lg" borderWidth="1px" borderRadius="md" overflow="hidden">
      {results.map((result, index) => <Button id={`${id}-place-${index}`} role="option" aria-selected={active === index}
        key={`${result.latitude},${result.longitude},${index}`} tabIndex={-1} w="full"
        justifyContent="start" variant="ghost" size="sm" whiteSpace="normal" h="auto" py={2}
        bg={active === index ? "teal.50" : undefined} onMouseDown={event => event.preventDefault()}
        onClick={() => choose(result)}>{result.label}</Button>)}
    </Box>}
    {focused && message && <Text role="status" fontSize="sm" color="gray.700" mt={1}>{message}</Text>}
  </FormControl>;
}
