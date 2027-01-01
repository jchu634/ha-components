"use client";

import {
    MediaControlBar,
    MediaController,
    MediaFullscreenButton,
    MediaMuteButton,
    MediaPlayButton,
    MediaVolumeRange,
} from "media-chrome/react";
import { RetryButton } from "@/components/ha-ui/ui/retry-button";
import { type ConnectionStatus, StatusIndicator } from "@/components/ha-ui/ui/status-indicator";

const demoClip = "https://cdn.jsdelivr.net/npm/big-buck-bunny-1080p@0.0.6/video.mp4";

export interface CameraPreviewProps {
    /**
     * Fixed or public video source URL (default demo clip)
     */
    src?: string;

    /**
     * Enable autoplay (default: false)
     */
    autoPlay?: boolean;
    status?: ConnectionStatus;
    onRetry?: () => void;
}

export default function CameraPreview({
    autoPlay = false,
    src = autoPlay ? demoClip : `${demoClip}#t=12`,
    status = "connected",
    onRetry,
}: CameraPreviewProps) {
    return (
        <MediaController className="group aspect-video w-full">
            {status === "connected" && (
                <video
                    slot="media"
                    tabIndex={-1} // This is added for hydration as this is automatically injected
                    className="aspect-video object-cover"
                    autoPlay={autoPlay}
                    muted
                    playsInline
                    src={src}
                    controls={false}
                />
            )}
            <StatusIndicator status={status} />
            {onRetry && <RetryButton status={status} onRetry={onRetry} />}

            {status === "connected" && (
                <MediaControlBar className="relative flex w-full justify-between bg-black px-4 transition-opacity duration-200 md:absolute md:right-0 md:bottom-0 md:left-0 md:z-10 md:opacity-0 md:group-hover:opacity-100 md:focus-within:opacity-100">
                    <MediaPlayButton className="bg-black px-2 hover:bg-slate-800" />

                    <div className="text-white">
                        <MediaMuteButton className="bg-black p-2 hover:bg-slate-800"></MediaMuteButton>
                        <MediaVolumeRange className="bg-black px-2 hover:bg-slate-800"></MediaVolumeRange>
                        <MediaFullscreenButton className="h-full bg-black px-2 hover:bg-slate-800"></MediaFullscreenButton>
                    </div>
                </MediaControlBar>
            )}
        </MediaController>
    );
}
