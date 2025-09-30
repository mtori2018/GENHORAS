import { useRef, useEffect, useCallback } from 'react';

const useWebWorker = (workerPath) => {
  const workerRef = useRef(null);
  const callbacksRef = useRef({});
  const nextMessageId = useRef(0);

  useEffect(() => {
    workerRef.current = new Worker(workerPath, { type: 'module' });

    workerRef.current.onmessage = (event) => {
      const { id, result, error } = event.data;
      if (callbacksRef.current[id]) {
        if (error) {
          callbacksRef.current[id].reject(new Error(error));
        } else {
          callbacksRef.current[id].resolve(result);
        }
        delete callbacksRef.current[id];
      }
    };

    workerRef.current.onerror = (error) => {
      console.error("Web Worker error:", error);
      // Rechazar todas las promesas pendientes en caso de error global del worker
      Object.values(callbacksRef.current).forEach(cb => cb.reject(new Error("Web Worker encountered an error.")));
      callbacksRef.current = {};
    };

    return () => {
      if (workerRef.current) {
        workerRef.current.terminate();
        workerRef.current = null;
      }
    };
  }, [workerPath]);

  const executeTask = useCallback((taskName, payload) => {
    return new Promise((resolve, reject) => {
      if (!workerRef.current) {
        return reject(new Error("Web Worker no está inicializado."));
      }

      const id = nextMessageId.current++;
      callbacksRef.current[id] = { resolve, reject };

      workerRef.current.postMessage({ id, taskName, payload });
    });
  }, []);

  return { executeTask };
};

export default useWebWorker;