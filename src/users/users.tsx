import {
    BooleanBadgeField,
    Create,
    DataTable,
    Edit,
    EditButton,
    List,
    ReferenceInput,
    SelectField,
    Show,
    ShowButton,
    ShortIdField,
    SimpleForm,
    TextField,
    TextInput,
    AutocompleteInput,
} from "@/components/admin";
import { AccessDeniedCard } from "@/components/security/AccessDeniedCard";
import { validators } from "@/lib/validators";
import { CanAccess, useCurrentRole } from "@/security/access";
import { UserPasswordActions } from "./UserPasswordActions";

const roleChoices = [
    { id: "client", name: "Cliente" },
    { id: "admin", name: "Administrador" },
    { id: "superadmin", name: "Superadministrador" },
];

const getRoleLabel = (role?: { name?: string }) =>
    roleChoices.find(({ id }) => id === role?.name)?.name ?? role?.name ?? "";

export const UserList = () => {
    const { role } = useCurrentRole();

    return (
        <List title="Usuarios">
            <DataTable>
                <DataTable.Col source="id" label="ID">
                    <ShortIdField source="id" />
                </DataTable.Col>
                <DataTable.Col source="name" />
                <DataTable.Col source="lastName" />
                <DataTable.Col source="email" />
                <DataTable.Col source="role">
                    <SelectField source="role" choices={roleChoices} />
                </DataTable.Col>
                <DataTable.Col source="isActive" label="Activo">
                    <BooleanBadgeField source="isActive" trueLabel="Sí" falseLabel="No" />
                </DataTable.Col>
                <DataTable.Col label="Ver">
                    <ShowButton />
                </DataTable.Col>
                {role === "superadmin" ? (
                    <DataTable.Col label="Editar">
                        <EditButton />
                    </DataTable.Col>
                ) : null}
            </DataTable>
        </List>
    );
};

export const UserCreate = () => (
    <CanAccess roles={["superadmin"]} fallback={<AccessDeniedCard title="Crear usuario" />}>
        <Create title="Crear usuario">
            <SimpleForm>
                <TextInput source="name" validate={validators.userName} />
                <TextInput source="lastName" validate={validators.userLastName} />
                <TextInput source="email" type="email" validate={validators.userEmail} />
                <TextInput
                    source="password"
                    type="password"
                    autoComplete="new-password"
                    validate={validators.userPassword}
                    helperText="Opcional. Al crear la cuenta, el usuario recibe un correo con un enlace de 24 horas para establecer su contraseña."
                />
                <TextInput source="phone" validate={validators.userPhone} />
                <ReferenceInput source="roleId" reference="roles" label="Rol">
                    <AutocompleteInput optionText={getRoleLabel} validate={validators.required()} />
                </ReferenceInput>
            </SimpleForm>
        </Create>
    </CanAccess>
);

export const UserEdit = () => {
    return (
        <CanAccess roles={["superadmin"]} fallback={<AccessDeniedCard title="Editar usuario" />}>
            <Edit title="Editar usuario">
                <SimpleForm>
                    <TextInput source="id" disabled />
                    <TextInput source="name" validate={validators.userName} />
                    <TextInput source="lastName" validate={validators.userLastName} />
                    <TextInput source="email" type="email" validate={validators.userEmail} />
                    <TextInput source="phone" validate={validators.userPhone} />
                    <ReferenceInput source="roleId" reference="roles" label="Rol">
                        <AutocompleteInput optionText={getRoleLabel} />
                    </ReferenceInput>
                </SimpleForm>
                <UserPasswordActions />
            </Edit>
        </CanAccess>
    );
};

export const UserShow = () => (
    <Show title="Detalle de usuario">
        <div className="grid gap-4 [overflow-wrap:anywhere] md:grid-cols-2">
            <div className="rounded-lg border p-4">
                <div className="mb-2 text-sm font-medium text-muted-foreground">Identidad</div>
                <div className="flex flex-col gap-3">
                    <div>
                        <div className="text-xs text-muted-foreground">ID</div>
                        <TextField source="id" />
                    </div>
                    <div>
                        <div className="text-xs text-muted-foreground">Nombre</div>
                        <TextField source="name" />
                    </div>
                    <div>
                        <div className="text-xs text-muted-foreground">Apellido</div>
                        <TextField source="lastName" />
                    </div>
                </div>
            </div>
            <div className="rounded-lg border p-4">
                <div className="mb-2 text-sm font-medium text-muted-foreground">Cuenta</div>
                <div className="flex flex-col gap-3">
                    <div>
                        <div className="text-xs text-muted-foreground">Correo</div>
                        <TextField source="email" />
                    </div>
                    <div>
                        <div className="text-xs text-muted-foreground">Rol</div>
                        <SelectField source="role" choices={roleChoices} />
                    </div>
                    <div>
                        <div className="text-xs text-muted-foreground">Estado</div>
                        <BooleanBadgeField source="isActive" trueLabel="Activo" falseLabel="Inactivo" />
                    </div>
                </div>
            </div>
        </div>
        <UserPasswordActions />
    </Show>
);
