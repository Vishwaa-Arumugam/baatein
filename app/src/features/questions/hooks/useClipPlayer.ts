import { useAudioPlayer, useAudioPlayerStatus } from "expo-audio";
import { useState } from "react";

/**
 * One audio player shared by every Listen button on a card,
 * so starting one clip stops the other.
 */
export function useClipPlayer() {
  const player = useAudioPlayer();
  const status = useAudioPlayerStatus(player);
  const [loadedUrl, setLoadedUrl] = useState<string | null>(null);

  function play(url: string) {
    if (url === loadedUrl) {
      // Same clip again: rewind instead of downloading it twice.
      void player.seekTo(0);
    } else {
      player.replace({ uri: url });
      setLoadedUrl(url);
    }
    player.play();
  }

  function pause() {
    player.pause();
  }

  function isPlaying(url: string | null): boolean {
    if (url === null) return false;
    return status.playing && url === loadedUrl;
  }

  return { play, pause, isPlaying };
}

export type ClipPlayer = ReturnType<typeof useClipPlayer>;
