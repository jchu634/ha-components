import { Button as BaseButton } from "@base-ui/react/button";
import { Switch as BaseSwitch } from "@base-ui/react/switch";
import { Button as SDKButton } from "@ui-sdk/react/button";
import { Switch as SDKSwitch, SwitchThumb } from "@ui-sdk/react/switch";
import { ExternalLink } from "lucide-react";
import Link from "next/link";
import { Switch as RadixSwitch } from "radix-ui";
import { createContext, type ReactNode, useContext, useState } from "react";
import { Button as AriaButton, Switch as AriaSwitch } from "react-aria-components";
import CameraPreview from "@/components/docs/camera-preview";
import { useMockLight } from "@/components/docs/light-preview";
import WeatherPreview from "@/components/docs/weather-preview";
import { LightControls, type LightVariants } from "@/components/ha-ui/light-controls";
import { getSwitchStyle, switchClassName } from "@/components/ha-ui/ui/switch-style";
import { Button, ButtonProvider } from "@/components/ui/button";
import { ChoiceSelect } from "@/components/ui/choice-select";
import { cn } from "@/lib/utils";
import { previewControls, previewStyle, type Settings } from "./presets";
import css from "./preview.module.css";

const buttons = { base: BaseButton, radix: "button", aria: AriaButton, "ui-sdk": SDKButton } as const;

// Portalled menus need the same scoped palette as their triggers.
const MenuContext = createContext<{ "data-preview-theme"?: "light" | "dark"; style?: React.CSSProperties }>({});

function DeviceSwitch({ settings, name, initial }: { settings: Settings; name: string; initial: boolean }) {
    const [checked, setChecked] = useState(initial);
    const { base } = settings;
    const { track, thumb: thumbClass } = previewControls(settings).switch;
    const props = {
        "data-size": "default",
        "aria-label": name,
        "data-slot": "switch",
        style: getSwitchStyle({ "--switch-width": "6rem", "--switch-height": "2rem" }),
        className: cn(track, switchClassName),
    };
    const thumb = {
        "data-slot": "switch-thumb",
        className: thumbClass,
    };
    if (base === "aria") {
        return (
            <AriaSwitch {...props} isSelected={checked} onChange={setChecked}>
                <span {...thumb} data-selected={checked || undefined} />
            </AriaSwitch>
        );
    }
    if (base === "ui-sdk") {
        return (
            <SDKSwitch {...props} checked={checked} onCheckedChange={setChecked}>
                <SwitchThumb {...thumb} />
            </SDKSwitch>
        );
    }
    const Switch = base === "base" ? BaseSwitch : RadixSwitch;
    return (
        <Switch.Root {...props} checked={checked} onCheckedChange={setChecked}>
            <Switch.Thumb {...thumb} />
        </Switch.Root>
    );
}

function Panel({
    title,
    slug,
    action,
    children,
    className,
}: {
    title: string;
    slug: string;
    action?: ReactNode;
    children: ReactNode;
    className?: string;
}) {
    return (
        <section
            className={cn(
                "min-w-0 max-w-full space-y-4 rounded-[min(calc(var(--radius)*1.6),1.75rem)] border bg-card p-2.5 text-sm shadow-xs @sm:p-4",
                className,
            )}
        >
            <header className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                    <h2 className="text-base font-semibold tracking-tight">{title}</h2>
                    <Link
                        href={`/docs/components/${slug}`}
                        aria-label={`View ${title} documentation`}
                        title={`View ${title} documentation`}
                        className="relative rounded-xs text-muted-foreground transition-colors after:absolute after:-inset-2 hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                    >
                        <ExternalLink className="size-3.5" />
                    </Link>
                </div>
                {action}
            </header>
            {children}
        </section>
    );
}

const lightVariants = { Default: "Default", Accordion: "Accordion", Popup: "Popup", SeperatePopups: "Separate popups" };

function Lighting() {
    const light = useMockLight();
    const contentProps = useContext(MenuContext);
    const { variants } = useContext(ButtonProvider);
    const [variant, setVariant] = useState<LightVariants>("Default");
    return (
        <Panel
            title="Light"
            slug="light"
            action={
                <ChoiceSelect
                    contentProps={contentProps}
                    label="Light controls variant"
                    value={variant}
                    values={Object.keys(lightVariants) as LightVariants[]}
                    names={lightVariants}
                    onChange={setVariant}
                />
            }
        >
            <div className="flex items-center justify-between gap-2">
                <span>Living room lamp</span>
                <output className="text-muted-foreground tabular-nums">
                    {light.on ? `${Math.round((light.brightness / 255) * 100)}%` : "Off"}
                </output>
            </div>
            <div
                data-layout={variant}
                className={cn(
                    css.light,
                    "flex justify-center-safe overflow-x-auto",
                    variant === "Accordion" ? "px-2 py-4" : "py-3",
                )}
            >
                <LightControls {...light} variant={variant} popoverButtonVariants={variants} />
            </div>
        </Panel>
    );
}

function Camera() {
    const [connected, setConnected] = useState(true);
    return (
        <Panel
            title="Camera"
            slug="camera"
            action={
                <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="bg-card"
                    onClick={() => setConnected(!connected)}
                >
                    {connected ? "Disconnect" : "Reconnect"}
                </Button>
            }
        >
            <div className="overflow-hidden rounded-lg bg-black">
                <CameraPreview status={connected ? "connected" : "disconnected"} onRetry={() => setConnected(true)} />
            </div>
        </Panel>
    );
}

function Forecast() {
    const contentProps = useContext(MenuContext);
    const [period, setPeriod] = useState<"daily" | "hourly">("daily");
    return (
        <Panel
            title="Weather"
            slug="weather"
            className="w-fit"
            action={
                <ChoiceSelect
                    contentProps={contentProps}
                    label="Forecast period"
                    values={["daily", "hourly"] as const}
                    value={period}
                    onChange={setPeriod}
                />
            }
        >
            <div className="[&>div]:p-0">
                <WeatherPreview
                    forecastType={period}
                    maximumForecastShown={period === "hourly" ? 4 : 7}
                    OptionalFeatures={period === "hourly" ? ["rain_chance", "temperature"] : ["humidity", "wind_speed"]}
                />
            </div>
        </Panel>
    );
}

export function Gallery({ settings, mode }: { settings: Settings; mode?: "light" | "dark" }) {
    const style = previewStyle(settings, mode);
    return (
        <ButtonProvider value={{ component: buttons[settings.base], variants: previewControls(settings).button }}>
            <MenuContext value={{ "data-preview-theme": mode, style }}>
                <section
                    aria-label="Component preview"
                    data-preview-theme={mode}
                    data-style={settings.style}
                    data-base={settings.base}
                    style={style}
                    className={cn(
                        css.preview,
                        "flex min-w-0 flex-1 flex-wrap content-center items-start justify-center gap-4 p-2 text-foreground @sm:p-5",
                    )}
                >
                    <div className="grid min-w-0 max-w-lg flex-[1_1_21rem] gap-4">
                        <Lighting />
                        <Panel title="Toggles" slug="toggle">
                            {["Kitchen lights", "Hallway fan"].map((name, index) => (
                                <div className="flex items-center justify-between gap-2" key={name}>
                                    {name}
                                    <DeviceSwitch name={name} settings={settings} initial={index === 0} />
                                </div>
                            ))}
                        </Panel>
                    </div>
                    <div className="grid min-w-0 max-w-lg flex-[1_1_21rem] gap-4">
                        <Camera />
                        <Forecast />
                    </div>
                </section>
            </MenuContext>
        </ButtonProvider>
    );
}
