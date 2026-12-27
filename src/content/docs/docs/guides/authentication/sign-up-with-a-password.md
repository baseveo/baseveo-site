---
title: "Sign up with a password"
editUrl: "https://github.com/Baseveo/baseveo-site/edit/main/src/docs/guides/authentication/README.md"
prev: false
next: false
tableOfContents: false
---

```ts title="src/password.ts"
import { baseveo } from './baseveo';

/** Creates the account. Tells whether the person is signed in or must first open an email. */
export async function signUp(email: string, password: string): Promise<'signed in' | 'check your email'> {
  const { data, error } = await baseveo.auth.signUp({ email, password });
  if (error) throw error;
  return data ? 'signed in' : 'check your email';
}

export async function signIn(email: string, password: string) {
  const { error } = await baseveo.auth.signInWithPassword({ email, password });
  if (error) throw error;
}

export async function signOut() {
  const { error } = await baseveo.auth.signOut();
  if (error) throw error;
}
```

A server that sends emails asks new users to confirm their address. `signUp` then opens no session, and answers the same when the address already has an account, so that nobody learns who has one. **Write nothing for the user before the session exists**: the table `todos` refuses a row from someone who is not signed in.

```ts title="src/first-todo.ts"
import { baseveo } from './baseveo';
import { todosRow } from './database';
import { signUp } from './password';

export async function signUpAndAddTodo(email: string, password: string, title: string) {
  if ((await signUp(email, password)) === 'check your email') return null; // later, once signed in
  const { data, error } = await baseveo.from('todos', todosRow).insert({ title }).select().single();
  if (error) throw error;
  return data;
}
```

`error.code` says what went wrong, such as `weak_password` or `invalid_grant`: see the [errors of the service](/docs/reference/auth/errors/).
