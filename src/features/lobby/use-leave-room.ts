import { useMutation } from '@tanstack/react-query';
import { useNavigate } from 'react-router';

import { PATHS } from '../../app/paths.ts';
import { queryClient } from '../../shared/query-client.ts';
import { rememberLeft, roomQuery } from './room-queries.ts';
import { leaveRoom } from './rooms-api.ts';

/** Leaves the room and goes to the start page. */
export function useLeaveRoom(code: string) {
  const navigate = useNavigate();
  const { mutate, isPending, error } = useMutation({
    mutationFn: () => leaveRoom(code),
    onSuccess: async () => {
      rememberLeft();
      await navigate(PATHS.home);
      // Not before the page of the room is gone: it would ask for the room again.
      queryClient.removeQueries({ queryKey: roomQuery(code).queryKey });
    },
  });
  return {
    isPending,
    error,
    leave: () => {
      if (!isPending) mutate();
    },
  };
}
