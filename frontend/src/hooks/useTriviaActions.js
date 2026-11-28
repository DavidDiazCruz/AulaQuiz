import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { sessionApi, triviaApi } from '../api/services';
import { errorMessage } from '../api/client';
import { useToast } from '../context/ToastContext';

/** Acciones comunes sobre una trivia (publicar, archivar, eliminar, lanzar partida). */
export function useTriviaActions(onChange) {
  const toast = useToast();
  const navigate = useNavigate();
  const [busy, setBusy] = useState(false);

  const run = async (fn, success) => {
    setBusy(true);
    try {
      const result = await fn();
      if (success) toast.success(success);
      onChange?.(result);
      return result;
    } catch (err) {
      toast.error(errorMessage(err));
      return null;
    } finally {
      setBusy(false);
    }
  };

  return {
    busy,
    publish: (id) => run(() => triviaApi.publish(id), 'Trivia publicada. Ya está disponible para tus estudiantes.'),
    toDraft: (id) => run(() => triviaApi.toDraft(id), 'La trivia volvió a borrador.'),
    archive: (id) => run(() => triviaApi.archive(id), 'Trivia archivada. Sus resultados se conservan.'),
    remove: (id) => run(() => triviaApi.remove(id).then(() => ({ deleted: id })), 'Trivia eliminada.'),
    launch: async (id) => {
      const state = await run(() => sessionApi.create(id));
      if (state) navigate(`/docente/partida/${state.sessionId}`);
    },
  };
}
