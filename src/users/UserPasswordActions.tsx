import { useState, type FormEvent } from "react";
import { Copy, Eye, EyeOff, KeyRound, Mail, RefreshCw } from "lucide-react";
import { useGetIdentity, useNotify, useRecordContext } from "ra-core";
import { Button } from "@/components/ui/button";
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { apiRequest, HttpError } from "@/lib/http-client";
import { CanAccess } from "@/security/access";
import { generatePassword, PASSWORD_MAX_LENGTH, PASSWORD_MIN_LENGTH } from "./password";

// Los correos largos deben partirse para que el diálogo quepa en móvil.
const DIALOG_CLASS = "[overflow-wrap:anywhere]";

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

interface PasswordFormProps {
    user: UserRecord;
    saving: boolean;
    setSaving: (saving: boolean) => void;
    onClose: () => void;
}

const PasswordForm = ({ user, saving, setSaving, onClose }: PasswordFormProps) => {
    const notify = useNotify();
    const [password, setPassword] = useState("");
    const [visible, setVisible] = useState(false);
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
        if (password.length < PASSWORD_MIN_LENGTH || password.length > PASSWORD_MAX_LENGTH) {
            setError(
                `La contraseña debe tener entre ${PASSWORD_MIN_LENGTH} y ${PASSWORD_MAX_LENGTH} caracteres.`,
            );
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
        } finally {
            setSaving(false);
        }
    };

    return (
        <form onSubmit={(event) => void submit(event)} noValidate className="grid gap-4">
            <DialogHeader>
                <DialogTitle>Cambiar contraseña</DialogTitle>
                <DialogDescription>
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
                        onChange={(event) => {
                            setPassword(event.target.value);
                            setError("");
                        }}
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

const PasswordDialog = ({ user }: { user: UserRecord }) => {
    const [open, setOpen] = useState(false);
    const [saving, setSaving] = useState(false);

    return (
        // No se cierra mientras guarda: si falla, el error debe verse.
        <Dialog open={open} onOpenChange={(next) => !saving && setOpen(next)}>
            <DialogTrigger asChild>
                <Button type="button" variant="outline">
                    <KeyRound />
                    Cambiar contraseña
                </Button>
            </DialogTrigger>
            <DialogContent className={DIALOG_CLASS}>
                <PasswordForm
                    user={user}
                    saving={saving}
                    setSaving={setSaving}
                    onClose={() => setOpen(false)}
                />
            </DialogContent>
        </Dialog>
    );
};

const EmailDialog = ({ user }: { user: UserRecord }) => {
    const notify = useNotify();
    const [open, setOpen] = useState(false);
    const [sending, setSending] = useState(false);

    const send = async () => {
        setSending(true);
        try {
            await apiRequest(`/users/${user.id}/password-reset-email`, { method: "POST" });
            notify("El correo se enviará en unos momentos", { type: "success" });
        } catch (cause) {
            const isInactive = cause instanceof HttpError && cause.status === 400;
            notify(
                isInactive
                    ? "La cuenta está inactiva. Recarga la página para ver su estado."
                    : getErrorText(cause, "No se pudo enviar el correo. Inténtalo de nuevo."),
                { type: "error" },
            );
        } finally {
            setSending(false);
            setOpen(false);
        }
    };

    return (
        <Dialog open={open} onOpenChange={(next) => !sending && setOpen(next)}>
            <DialogTrigger asChild>
                <Button type="button" variant="outline" disabled={user.isActive === false}>
                    <Mail />
                    Enviar correo
                </Button>
            </DialogTrigger>
            <DialogContent className={DIALOG_CLASS}>
                <DialogHeader>
                    <DialogTitle>Enviar correo para establecer la contraseña</DialogTitle>
                    <DialogDescription>
                        Se enviará a {user.email} un enlace válido por 24 horas, que reemplaza a los
                        anteriores. Su contraseña actual seguirá funcionando hasta que establezca otra.
                    </DialogDescription>
                </DialogHeader>
                <DialogFooter>
                    <Button
                        type="button"
                        variant="ghost"
                        onClick={() => setOpen(false)}
                        disabled={sending}
                    >
                        Cancelar
                    </Button>
                    <Button type="button" onClick={() => void send()} disabled={sending}>
                        <Mail />
                        {sending ? "Enviando..." : "Enviar correo"}
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
};

const PasswordSection = () => {
    const user = useRecordContext<UserRecord>();
    const { identity } = useGetIdentity();

    if (!user || !identity) return null;

    const isOwnAccount = identity.id === user.id;

    return (
        <section aria-labelledby="user-password-title" className="mt-4 rounded-lg border p-4">
            <h3 id="user-password-title" className="text-sm font-medium text-muted-foreground">
                Contraseña
            </h3>
            <p className="mt-2 text-sm">
                {isOwnAccount
                    ? "Para cambiar tu propia contraseña, envíate el correo con el enlace."
                    : "Define una contraseña nueva o envía un correo para que el usuario establezca la suya."}
                {user.isActive === false
                    ? " La cuenta está inactiva, así que no se le puede enviar el correo."
                    : ""}
            </p>
            <div className="mt-3 flex flex-wrap gap-2">
                {isOwnAccount ? null : <PasswordDialog user={user} />}
                <EmailDialog user={user} />
            </div>
        </section>
    );
};

/** Solo para superadministradores; el backend aplica la misma regla. */
export const UserPasswordActions = () => (
    <CanAccess roles={["superadmin"]}>
        <PasswordSection />
    </CanAccess>
);
