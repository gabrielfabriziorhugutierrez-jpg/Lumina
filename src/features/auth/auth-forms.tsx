"use client";
import { useState, useTransition } from "react";
import Link from "next/link";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Button } from "@/components/ui/button";
import { Input, Textarea } from "@/components/ui/input";
import { Field, FormMessage } from "@/components/ui/field";
import type { ActionState } from "@/lib/action-state";
import {
  changePasswordSchema, forgotSchema, loginSchema, profileSchema, registerSchema, resetSchema,
  type ChangePasswordValues, type ForgotValues, type LoginValues, type ProfileValues, type RegisterValues, type ResetValues,
} from "./schemas";
import {
  changePasswordAction, requestPasswordResetAction, signInAction, signUpAction, updatePasswordAction, updateProfileAction,
} from "./actions";

const inv = (e?: unknown) => ({ "aria-invalid": !!e });

export function LoginForm({ next }: { next?: string }) {
  const [state, setState] = useState<ActionState | null>(null);
  const [pending, start] = useTransition();
  const { register, handleSubmit, formState: { errors } } = useForm<LoginValues>({ resolver: zodResolver(loginSchema) });
  return (
    <form className="space-y-4" noValidate onSubmit={handleSubmit((v) => start(async () => setState(await signInAction(v, next))))}>
      <Field id="email" label="Correo" error={errors.email?.message}>
        <Input id="email" type="email" autoComplete="email" {...inv(errors.email)} {...register("email")} />
      </Field>
      <Field id="password" label="Contraseña" error={errors.password?.message}>
        <Input id="password" type="password" autoComplete="current-password" {...inv(errors.password)} {...register("password")} />
      </Field>
      <FormMessage state={state} />
      <Button type="submit" className="w-full" disabled={pending}>{pending ? "Entrando…" : "Iniciar sesión"}</Button>
      <p className="text-center text-sm"><Link href="/forgot-password" className="text-primary hover:underline">¿Olvidaste tu contraseña?</Link></p>
    </form>
  );
}

export function RegisterForm() {
  const [state, setState] = useState<ActionState | null>(null);
  const [pending, start] = useTransition();
  const { register, handleSubmit, formState: { errors } } = useForm<RegisterValues>({ resolver: zodResolver(registerSchema) });
  return (
    <form className="space-y-4" noValidate onSubmit={handleSubmit((v) => start(async () => setState(await signUpAction(v))))}>
      <Field id="email" label="Correo" error={errors.email?.message}>
        <Input id="email" type="email" autoComplete="email" {...inv(errors.email)} {...register("email")} />
      </Field>
      <Field id="username" label="Nombre de usuario" error={errors.username?.message} hint="Letras minúsculas, números y _">
        <Input id="username" autoComplete="username" {...inv(errors.username)} {...register("username")} />
      </Field>
      <Field id="password" label="Contraseña" error={errors.password?.message} hint="Mínimo 8 caracteres, con mayúscula, minúscula y número">
        <Input id="password" type="password" autoComplete="new-password" {...inv(errors.password)} {...register("password")} />
      </Field>
      <Field id="confirm" label="Repite la contraseña" error={errors.confirm?.message}>
        <Input id="confirm" type="password" autoComplete="new-password" {...inv(errors.confirm)} {...register("confirm")} />
      </Field>
      <FormMessage state={state} />
      <Button type="submit" className="w-full" disabled={pending}>{pending ? "Creando cuenta…" : "Crear cuenta"}</Button>
    </form>
  );
}

export function ForgotPasswordForm() {
  const [state, setState] = useState<ActionState | null>(null);
  const [pending, start] = useTransition();
  const { register, handleSubmit, formState: { errors } } = useForm<ForgotValues>({ resolver: zodResolver(forgotSchema) });
  return (
    <form className="space-y-4" noValidate onSubmit={handleSubmit((v) => start(async () => setState(await requestPasswordResetAction(v))))}>
      <Field id="email" label="Correo" error={errors.email?.message}>
        <Input id="email" type="email" autoComplete="email" {...inv(errors.email)} {...register("email")} />
      </Field>
      <FormMessage state={state} />
      <Button type="submit" className="w-full" disabled={pending}>Enviar enlace</Button>
    </form>
  );
}

export function ResetPasswordForm() {
  const [state, setState] = useState<ActionState | null>(null);
  const [pending, start] = useTransition();
  const { register, handleSubmit, formState: { errors } } = useForm<ResetValues>({ resolver: zodResolver(resetSchema) });
  return (
    <form className="space-y-4" noValidate onSubmit={handleSubmit((v) => start(async () => setState(await updatePasswordAction(v))))}>
      <Field id="password" label="Nueva contraseña" error={errors.password?.message}>
        <Input id="password" type="password" autoComplete="new-password" {...inv(errors.password)} {...register("password")} />
      </Field>
      <Field id="confirm" label="Repite la contraseña" error={errors.confirm?.message}>
        <Input id="confirm" type="password" autoComplete="new-password" {...inv(errors.confirm)} {...register("confirm")} />
      </Field>
      <FormMessage state={state} />
      <Button type="submit" className="w-full" disabled={pending}>Guardar contraseña</Button>
    </form>
  );
}

export function ChangePasswordForm() {
  const [state, setState] = useState<ActionState | null>(null);
  const [pending, start] = useTransition();
  const { register, handleSubmit, reset, formState: { errors } } = useForm<ChangePasswordValues>({ resolver: zodResolver(changePasswordSchema) });
  return (
    <form
      className="space-y-4" noValidate
      onSubmit={handleSubmit((v) => start(async () => { const r = await changePasswordAction(v); setState(r); if (r.ok) reset(); }))}
    >
      <Field id="current" label="Contraseña actual" error={errors.current?.message}>
        <Input id="current" type="password" autoComplete="current-password" {...inv(errors.current)} {...register("current")} />
      </Field>
      <Field id="new-password" label="Nueva contraseña" error={errors.password?.message}>
        <Input id="new-password" type="password" autoComplete="new-password" {...inv(errors.password)} {...register("password")} />
      </Field>
      <Field id="confirm-new" label="Repite la nueva contraseña" error={errors.confirm?.message}>
        <Input id="confirm-new" type="password" autoComplete="new-password" {...inv(errors.confirm)} {...register("confirm")} />
      </Field>
      <FormMessage state={state} />
      <Button type="submit" disabled={pending}>Cambiar contraseña</Button>
    </form>
  );
}

export function ProfileForm({ defaults }: { defaults: ProfileValues }) {
  const [state, setState] = useState<ActionState | null>(null);
  const [pending, start] = useTransition();
  const { register, handleSubmit, formState: { errors } } = useForm<ProfileValues>({ resolver: zodResolver(profileSchema), defaultValues: defaults });
  return (
    <form className="space-y-4" noValidate onSubmit={handleSubmit((v) => start(async () => setState(await updateProfileAction(v))))}>
      <Field id="p-username" label="Nombre de usuario" error={errors.username?.message}>
        <Input id="p-username" {...inv(errors.username)} {...register("username")} />
      </Field>
      <Field id="p-display" label="Nombre visible" error={errors.displayName?.message}>
        <Input id="p-display" {...inv(errors.displayName)} {...register("displayName")} />
      </Field>
      <Field id="p-bio" label="Biografía" error={errors.bio?.message}>
        <Textarea id="p-bio" rows={3} {...inv(errors.bio)} {...register("bio")} />
      </Field>
      <FormMessage state={state} />
      <Button type="submit" disabled={pending}>Guardar cambios</Button>
    </form>
  );
}
