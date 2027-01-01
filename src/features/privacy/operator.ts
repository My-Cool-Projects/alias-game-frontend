/**
 * Who answers for the players' data. The operator of each site sets it when the app is built (see
 * .env.example): it is not a part of the code, which anyone may run a site of their own from.
 */
export const operator = {
  name: import.meta.env['VITE_OPERATOR_NAME'] as string | undefined,
  email: import.meta.env['VITE_OPERATOR_EMAIL'] as string | undefined,
};
