import { useState, type FormEvent } from "react";
import { Copy, Eye, EyeOff, KeyRound, Mail, RefreshCw } from "lucide-react";
import { useGetIdentity, useNotify, useRecordContext } from "ra-core";
import { Confirm } from "@/components/admin/confirm";
import { Button } from "@/components/ui/button";
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { apiRequest, HttpError } from "@/lib/http-client";
import { CanAccess } from "@/security/access";
import { generatePassword, PASSWORD_MAX_LENGTH, PASSWORD_MIN_LENGTH } from "./password";

interface UserRecord {
    id: string;
    name: string;
    email: string;
    isActive?: boolean;
}

const getErrorText = (error: unknown, fallback: string) => {
    const status = error instanceof HttpError ? error.status : undefined;
    if (status === 401) return "Tu sesión venció. Vuelve a iniciar sesión.";
    if (status === 403) return "No tienes permiso para hacer este cambio.";
    if (status === 404) return "Este usuario ya no existe.";
    return fallback;
};

const PasswordForm = ({ user, onClose }: { user: UserRecord; onClose: () => void }) => {
    const notify = useNotify();
    const [password, setPassword] = useState("");
    const [visible, setVisible] = useState(false);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState("");

    const generate = () => {
        setPassword(generatePassword());
        setVisible(true);
        setError("");
    };

    const copy = async () => {
        try {
            await navigator.clipboard.writeText(password);
            notify("Contraseña copiada", { type: "success" });
        } catch {
            setVisible(true);
            setError("No se pudo copiar. Selecciona la contraseña y cópiala manualmente.");
        }
    };

    const submit = async (event: FormEvent) => {
        event.preventDefault();
        if (password.length < PASSWORD_MIN_LENGTH) {
            setError(`La contraseña debe tener al menos ${PASSWORD_MIN_LENGTH} caracteres.`);
            return;
        }
        setSaving(true);
        setError("");
        try {
            await apiRequest(`/users/${user.id}/password`, {
                method: "PATCH",
                body: JSON.stringify({ newPassword: password }),
            });
            notify("Contraseña actualizada", { type: "success" });
            onClose();
        } catch (cause) {
            setError(getErrorText(cause, "No se pudo cambiar la contraseña. Inténtalo de nuevo."));
            setSaving(false);
        }
    };

    return (
        <form onSubmit={(event) => void submit(event)} noValidate className="grid gap-4">
            <DialogHeader>
                <DialogTitle>Cambiar contraseña</DialogTitle>
                <DialogDescription className="break-words">
                    Nueva contraseña para {user.email}. Se cerrarán sus sesiones abiertas.
                </DialogDescription>
            </DialogHeader>
            <div className="grid gap-2">
                <Label htmlFor="new-user-password">Nueva contraseña</Label>
                <div className="flex gap-2">
                    <Input
                        id="new-user-password"
                        type={visible ? "text" : "password"}
                        value={password}
                        onChange={(event) => setPassword(event.target.value)}
                        maxLength={PASSWORD_MAX_LENGTH}
                        autoComplete="new-password"
                        spellCheck={false}
                        disabled={saving}
                        aria-invalid={Boolean(error)}
                        aria-describedby="new-user-password-help"
                    />
                    <Button
                        type="button"
                        variant="outline"
                        size="icon"
                        onClick={() => setVisible(!visible)}
                        aria-label={visible ? "Ocultar contraseña" : "Mostrar contraseña"}
                    >
                        {visible ? <EyeOff /> : <Eye />}
                    </Button>
                    <Button
                        type="button"
                        variant="outline"
                        size="icon"
                        onClick={() => void copy()}
                        disabled={!password}
                        aria-label="Copiar contraseña"
                    >
                        <Copy />
                    </Button>
                </div>
                <p id="new-user-password-help" className="text-sm text-muted-foreground">
                    Entre {PASSWORD_MIN_LENGTH} y {PASSWORD_MAX_LENGTH} caracteres. Cópiala antes de
                    guardar: no volverá a mostrarse.
                </p>
                {error ? (
                    <p role="alert" className="text-sm text-destructive">
                        {error}
                    </p>
                ) : null}
                <Button
                    type="button"
                    variant="secondary"
                    onClick={generate}
                    disabled={saving}
                    className="justify-self-start"
                >
                    <RefreshCw />
                    Generar contraseña
                </Button>
            </div>
            <DialogFooter>
                <Button type="button" variant="ghost" onClick={onClose} disabled={saving}>
                    Cancelar
                </Button>
                <Button type="submit" disabled={saving || !password}>
                    {saving ? "Guardando..." : "Guardar contraseña"}
                </Button>
            </DialogFooter>
        </form>
    );
};

const PasswordSection = () => {
    const user = useRecordContext<UserRecord>();
    const { identity } = useGetIdentity();
    const notify = useNotify();
    const [dialog, setDialog] = useState<"password" | "email" | null>(null);
    const [sending, setSending] = useState(false);

    if (!user || !identity) return null;

    const isOwnAccount = identity.id === user.id;
    const isInactive = user.isActive === false;
    const close = () => setDialog(null);

    const sendEmail = async () => {
        setSending(true);
        try {
            await apiRequest(`/users/${user.id}/password-reset-email`, { method: "POST" });
            notify("El correo se enviará en unos momentos", { type: "success" });
        } catch (cause) {
            notify(getErrorText(cause, "No se pudo enviar el correo. Inténtalo de nuevo."), {
                type: "error",
            });
        } finally {
            setSending(false);
            close();
        }
    };

    return (
        <section aria-labelledby="user-password-title" className="mt-4 rounded-lg border p-4">
            <h3 id="user-password-title" className="text-sm font-medium text-muted-foreground">
                Contraseña
            </h3>
            <p className="mt-2 text-sm">
                {isOwnAccount
                    ? "Para cambiar tu propia contraseña, envíate el correo con el enlace."
                    : "Define una contraseña nueva o envía un correo para que el usuario establezca la suya."}
                {isInactive ? " La cuenta está inactiva, así que no se le puede enviar el correo." : ""}
            </p>
            <div className="mt-3 flex flex-wrap gap-2">
                {isOwnAccount ? null : (
                    <Button type="button" variant="outline" onClick={() => setDialog("password")}>
                        <KeyRound />
                        Cambiar contraseña
                    </Button>
                )}
                <Button
                    type="button"
                    variant="outline"
                    onClick={() => setDialog("email")}
                    disabled={isInactive}
                >
                    <Mail />
                    Enviar correo
                </Button>
            </div>

            <Dialog open={dialog === "password"} onOpenChange={(open) => !open && close()}>
                <DialogContent>
                    <PasswordForm user={user} onClose={close} />
                </DialogContent>
            </Dialog>
            <Confirm
                isOpen={dialog === "email"}
                title="Enviar correo para establecer la contraseña"
                content={`Se enviará a ${user.email} un enlace válido por 24 horas. Su contraseña actual seguirá funcionando hasta que establezca otra.`}
                confirm="Enviar correo"
                ConfirmIcon={Mail}
                loading={sending}
                onConfirm={() => void sendEmail()}
                onClose={close}
            />
        </section>
    );
};

/** Solo para superadministradores; el backend aplica la misma regla. */
export const UserPasswordActions = () => (
    <CanAccess roles={["superadmin"]}>
        <PasswordSection />
    </CanAccess>
);
