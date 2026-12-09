# UI primitives (`src/components/ui`)

Import from the barrel: `import { Button, Badge, Card } from './ui';`
All components forward `className` (merged last) and standard HTML props.

## Usage
```tsx
<Button variant="primary" size="sm" icon={<Sparkles className="w-4 h-4" aria-hidden="true" />} loading={busy}>Generer</Button>
<IconButton aria-label="Slett bilde" icon={<Trash2 className="w-4 h-4" />} pressed={active} />
<Badge variant="warning">Eksempel</Badge>   {/* neutral | mono | success | warning | info | price */}
<Card><CardHeader><CardTitle>Innstillinger</CardTitle></CardHeader>...</Card>
<Slider label="Lysstyrke" value={v} onValueChange={setV} min={-100} max={100} formatValue={(n) => `${n} %`} />
<Field label="Navn" hint="Vises i galleriet" error={err}><TextInput value={n} onChange={...} /></Field>
<EmptyState icon={<ImageIcon className="w-6 h-6" />} title="Ingen bilder ennå" description="..." action={<Button>Lag bilde</Button>} />
<SkeletonCard />   {/* also <Skeleton className="h-4 w-24" />, <SkeletonImage /> */}
<Chip pressed={selected} onClick={toggle}>Portrett</Chip>
<Dialog open={open} onClose={() => setOpen(false)} title="Bekreft" footer={<Button onClick={ok}>OK</Button>}>...</Dialog>
<Sheet open={open} onClose={close} title="Flere sider">...</Sheet>
<SkipLink />   {/* first in app root; <main id="main-content" tabIndex={-1}> */}
```

## Text size and contrast rules
- Informational text is at least 11px (`text-[11px]`); never smaller. Prefer `text-xs` (12px) and up.
- Body/secondary text on dark surfaces: `text-zinc-400` or lighter. Do NOT use `text-zinc-500` or darker for information.
- Interactive targets are at least 44px on coarse pointers (the primitives do this via `[@media(pointer:coarse)]`).
- Convey state with more than colour (icon/text/aria-pressed). Decorative icons get `aria-hidden="true"`.

WCAG contrast ratios (AA needs 4.5:1 for normal text):

| Text colour | on #07080C | on #0E111A | on #141824 |
|---|---|---|---|
| zinc-200 | 15.78 | 14.86 | 13.96 |
| zinc-300 | 13.54 | 12.76 | 11.98 |
| zinc-400 | 7.81 | 7.36 | 6.91 |
| zinc-500 | 4.14 FAIL | 3.90 FAIL | 3.66 FAIL |
| zinc-600 | 2.59 FAIL | 2.44 FAIL | 2.29 FAIL |
