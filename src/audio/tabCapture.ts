export interface CaptureSession {
  stream: MediaStream;
  stop: () => void;
  onEnded: (callback: () => void) => void;
}

export async function captureActiveTab(): Promise<CaptureSession> {
  if (!chrome?.tabCapture?.capture) {
    throw new Error("Chrome tab capture is unavailable.");
  }

  const stream = await new Promise<MediaStream>((resolve, reject) => {
    chrome.tabCapture.capture(
      {
        audio: true,
        video: false,
      },
      (capturedStream) => {
        if (chrome.runtime.lastError) {
          reject(new Error(chrome.runtime.lastError.message));
          return;
        }

        if (!capturedStream) {
          reject(new Error("No audio stream was captured."));
          return;
        }

        resolve(capturedStream);
      },
    );
  });

  const endedCallbacks = new Set<() => void>();
  let stopped = false;

  stream.getTracks().forEach((track) => {
    track.addEventListener("ended", () => {
      stopped = true;
      endedCallbacks.forEach((callback) => callback());
    });
  });

  return {
    stream,
    stop: () => {
      if (stopped) {
        return;
      }

      stopped = true;
      stream.getTracks().forEach((track) => track.stop());
    },
    onEnded: (callback) => {
      endedCallbacks.add(callback);
    },
  };
}
