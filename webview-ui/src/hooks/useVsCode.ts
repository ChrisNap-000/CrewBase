declare function acquireVsCodeApi(): {
  postMessage: (message: any) => void;
  getState: () => any;
  setState: (state: any) => void;
};

let vscodeApi: ReturnType<typeof acquireVsCodeApi> | null = null;

try {
  vscodeApi = acquireVsCodeApi();
} catch {
  // Running outside VS Code (dev mode)
  vscodeApi = null;
}

export function useVsCode() {
  const postMessage = (message: any) => {
    if (vscodeApi) {
      vscodeApi.postMessage(message);
    } else {
      console.log('[DevMode] postMessage:', message);
    }
  };

  return { postMessage, isVsCode: !!vscodeApi };
}

export { vscodeApi };
