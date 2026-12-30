import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation } from '@tanstack/react-query';
import { useForm, type DefaultValues, type FieldValues, type Path } from 'react-hook-form';
import type { z } from 'zod';

import { ApiError } from '../api/api-error.ts';

interface ApiFormOptions<Values extends FieldValues, Result> {
  /** The messages of its rules are error codes: see useErrorText. */
  schema: z.ZodType<Values, Values>;
  defaultValues: DefaultValues<Values>;
  send: (values: Values) => Promise<Result>;
  onSuccess: (values: Values, result: Result) => void;
  /** For a form that stays on the page but must not keep what was typed, such as a password. */
  clearOnSuccess?: boolean;
  /** Codes that concern one field, shown under it instead of over the form. */
  fieldOfCode?: Record<string, Path<Values>>;
}

/** A form that sends its values to the API and shows the API's field errors under the fields. */
export function useApiForm<Values extends FieldValues, Result>({
  schema,
  defaultValues,
  send,
  onSuccess,
  clearOnSuccess = false,
  fieldOfCode = {},
}: ApiFormOptions<Values, Result>) {
  const form = useForm<Values>({ resolver: zodResolver(schema), defaultValues });

  const fieldErrorsOf = (error: Error) => {
    if (!(error instanceof ApiError)) return [];
    const field = fieldOfCode[error.code];
    if (field) return [{ field, code: error.code }];
    const known = Object.keys(form.getValues());
    return error.details.flatMap(({ field: name, code }) =>
      known.includes(name) ? [{ field: name as Path<Values>, code }] : [],
    );
  };

  const mutation = useMutation({
    mutationFn: send,
    onSuccess: (result, values) => {
      if (clearOnSuccess) form.reset();
      onSuccess(values, result);
    },
    onError: (error) => {
      fieldErrorsOf(error).forEach(({ field, code }, index) => {
        form.setError(field, { type: 'server', message: code }, { shouldFocus: index === 0 });
      });
    },
  });

  const submit = form.handleSubmit((values) => {
    if (!mutation.isPending) mutation.mutate(values);
  });

  return {
    form,
    onSubmit: (event: React.FormEvent) => void submit(event),
    isPending: mutation.isPending,
    /** The error that belongs to no field. */
    formError: mutation.error && fieldErrorsOf(mutation.error).length === 0 ? mutation.error : null,
  };
}
