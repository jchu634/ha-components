# HA Components for coding agents

Use this guide to add Home Assistant controls to a React dashboard.
The shadcn CLI copies source into the app.
Preserve local changes when updating existing components.

## Register HA Components

Work in the app directory that contains `components.json`.
Use the project's package manager throughout.
The examples use pnpm.
If shadcn is missing, initialise it with `pnpm dlx shadcn@latest init` first.

Merge the following entry into `components.json`.
Keep the existing registries, aliases and style.
Leave both placeholders literal so shadcn selects the matching files for Base UI, Radix, UI SDK or React Aria.

```json
{
    "registries": {
        "@ha-components": "https://hacomponents.keshuac.com/r/{style}/{name}.json"
    }
}
```

## Install the requested controls

Choose the registry items that match the requested controls. This example installs a light control.

```sh
pnpm dlx shadcn@latest add @ha-components/light
```

Each item pulls in `@ha-components/auth` and `@ha-components/type-generator`.
Install those separately only if building custom controls without a listed component.
Review overwrite prompts carefully, especially for shared shadcn primitives and previously generated entity types.

## Connect to Home Assistant

Set the variables for the app's framework in its local environment.
Use the Home Assistant base URL reachable from the browser, including any port or reverse proxy path.
The OAuth client ID is the dashboard origin, including its actual port.

| Next.js                    | Vite / TanStack Start | Example value               |
| -------------------------- | --------------------- | --------------------------- |
| `NEXT_PUBLIC_HA_URL`       | `VITE_HA_URL`         | `https://ha.example.com`    |
| `NEXT_PUBLIC_HA_CLIENT_ID` | `VITE_HA_CLIENT_ID`   | `http://localhost:3000`     |
| `NEXT_PUBLIC_GO2RTC_URL`   | `VITE_GO2RTC_URL`     | `https://video.example.com` |

For HTTPS dashboards, use `https://` or `wss://`. Existing hostname and port settings still work. Set the optional go2rtc URL only when the camera server uses a different address.

Restart the dev server after changing these values.
Use OAuth for browser sign-in. Keep access tokens out of client-visible variables, source control, logs and chat.

## Generate entity types

Check where the CLI placed `scripts/generate_entities.ts`. Run it from the app root with the same Home Assistant URL settings and a private `AUTH_TOKEN` available to the process. The script loads `.env` by default. If the app uses `.env.local`, supply those values to the process explicitly.

```sh
pnpm exec tsx scripts/generate_entities.ts
```

Use `src/scripts/generate_entities.ts` if installed under `src`. The generator replaces `@/types/entity-types.ts` with the instance's entity IDs. Reuse existing generated types if current. If credentials are unavailable, report the pending generation step instead of guessing IDs or weakening `EntityId`.

## Render and verify

Mount `HomeAssistantProvider` once around the dashboard, for example in a Next.js layout, around the Vite app, or around a TanStack route outlet. It handles OAuth and shares the WebSocket connection. Reuse an existing provider when present.

```tsx
import { Light } from "@/components/ha-ui/light";
import { HomeAssistantProvider } from "@/providers/HomeAssistantProvider";

export function Dashboard() {
    return (
        <HomeAssistantProvider>
            <Light entity="light.kitchen" />
        </HomeAssistantProvider>
    );
}
```

Replace `light.kitchen` with a real generated ID and match the installed import paths. Run the app's type check and build. Verify that sign-in returns to the dashboard and the control receives the current state. Use mocks for actions that would operate real devices unless the user has authorised a live test.

See the [installation guide](https://hacomponents.keshuac.com/docs/installation/installation), [registry setup](https://hacomponents.keshuac.com/docs/installation/registry) and [showcase](https://hacomponents.keshuac.com/docs/showcase).
