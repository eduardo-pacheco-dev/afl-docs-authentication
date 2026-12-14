import { useCallback, useEffect, useState } from 'react';
import {
  Button,
  DataTable,
  InlineNotification,
  Loading,
  Modal,
  PasswordInput,
  Select,
  SelectItem,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableHeader,
  TableRow,
  TableToolbar,
  TableToolbarSearch,
  Tag,
  TextInput,
} from '@carbon/react';
import { Add, Edit, TrashCan } from '@carbon/icons-react';
import { useAuth } from '../auth/AuthProvider';
import { AppHeader } from '../components/AppHeader';
import { FormError } from '../components/FormAlert';
import { errorMessage } from '../lib/errors';
import { formatDateTime, splitFullName } from '../lib/format';
import type { AuthUser, UpdateManagedUserInput } from '../lib/types';
import {
  validateEmail,
  validateName,
  validatePassword,
} from '../lib/validation';

type Role = 'admin' | 'member';
type Status = 'active' | 'disabled';

interface Notice {
  kind: 'success' | 'error';
  title: string;
  message: string;
}

const headers = [
  { key: 'name', header: 'Nome' },
  { key: 'email', header: 'E-mail' },
  { key: 'role', header: 'Papel' },
  { key: 'status', header: 'Status' },
  { key: 'lastLogin', header: 'Último acesso' },
  { key: 'actions', header: '' },
];

export function UsersPage() {
  const {
    user,
    listUsers,
    createManagedUser,
    updateManagedUser,
    deleteManagedUser,
  } = useAuth();

  const [users, setUsers] = useState<AuthUser[]>([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [notice, setNotice] = useState<Notice | null>(null);

  const [createOpen, setCreateOpen] = useState(false);
  const [createFirst, setCreateFirst] = useState('');
  const [createLast, setCreateLast] = useState('');
  const [createEmail, setCreateEmail] = useState('');
  const [createPassword, setCreatePassword] = useState('');
  const [createRole, setCreateRole] = useState<Role>('member');
  const [createError, setCreateError] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);

  const [editing, setEditing] = useState<AuthUser | null>(null);
  const [editFirst, setEditFirst] = useState('');
  const [editLast, setEditLast] = useState('');
  const [editEmail, setEditEmail] = useState('');
  const [editRole, setEditRole] = useState<Role>('member');
  const [editStatus, setEditStatus] = useState<Status>('active');
  const [editError, setEditError] = useState<string | null>(null);
  const [savingEdit, setSavingEdit] = useState(false);

  const [deletingUser, setDeletingUser] = useState<AuthUser | null>(null);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);

  const loadUsers = useCallback(async () => {
    setLoading(true);
    try {
      const list = await listUsers();
      setUsers(list);
      setLoadError(null);
    } catch (error) {
      setLoadError(errorMessage(error));
    } finally {
      setLoading(false);
    }
  }, [listUsers]);

  useEffect(() => {
    void loadUsers();
  }, [loadUsers]);

  const filteredUsers = users.filter((candidate) => {
    const query = search.trim().toLowerCase();
    if (!query) return true;
    return `${candidate.name} ${candidate.email}`.toLowerCase().includes(query);
  });

  const rows = filteredUsers.map((candidate) => ({
    id: candidate.id,
    name: candidate.name,
    email: candidate.email,
    role: (
      <Tag type={candidate.role === 'admin' ? 'purple' : 'gray'}>
        {candidate.role === 'admin' ? 'Administrador' : 'Membro'}
      </Tag>
    ),
    status: (
      <Tag type={candidate.status === 'active' ? 'green' : 'red'}>
        {candidate.status === 'active' ? 'Ativo' : 'Desativado'}
      </Tag>
    ),
    lastLogin: formatDateTime(candidate.lastLoginAt),
    actions: (
      <div className="users-actions">
        <Button
          kind="ghost"
          size="sm"
          hasIconOnly
          renderIcon={Edit}
          iconDescription={`Editar ${candidate.name}`}
          onClick={() => openEdit(candidate)}
        />
        {candidate.id !== user?.id ? (
          <Button
            kind="ghost"
            size="sm"
            hasIconOnly
            renderIcon={TrashCan}
            iconDescription={`Excluir ${candidate.name}`}
            onClick={() => openDelete(candidate)}
          />
        ) : null}
      </div>
    ),
  }));

  function openCreate() {
    setCreateFirst('');
    setCreateLast('');
    setCreateEmail('');
    setCreatePassword('');
    setCreateRole('member');
    setCreateError(null);
    setCreateOpen(true);
  }

  function closeCreate() {
    if (!creating) setCreateOpen(false);
  }

  function openEdit(candidate: AuthUser) {
    const parts = splitFullName(candidate.name);
    setEditing(candidate);
    setEditFirst(parts.firstName);
    setEditLast(parts.lastName);
    setEditEmail(candidate.email);
    setEditRole(candidate.role === 'admin' ? 'admin' : 'member');
    setEditStatus(candidate.status === 'disabled' ? 'disabled' : 'active');
    setEditError(null);
  }

  function closeEdit() {
    if (!savingEdit) setEditing(null);
  }

  function openDelete(candidate: AuthUser) {
    setDeletingUser(candidate);
    setDeleteError(null);
  }

  function closeDelete() {
    if (!deleting) setDeletingUser(null);
  }

  async function handleCreate() {
    if (creating) return;
    setCreateError(null);

    const first = createFirst.trim();
    const last = createLast.trim();
    if (!first) {
      setCreateError('Informe o nome.');
      return;
    }
    if (!last) {
      setCreateError('Informe o sobrenome.');
      return;
    }

    const name = `${first} ${last}`.replace(/\s+/g, ' ');
    const nameIssue = validateName(name);
    if (nameIssue) {
      setCreateError(nameIssue);
      return;
    }
    const emailIssue = validateEmail(createEmail);
    if (emailIssue) {
      setCreateError(emailIssue);
      return;
    }
    const passwordIssue = validatePassword(createPassword);
    if (passwordIssue) {
      setCreateError(passwordIssue);
      return;
    }

    setCreating(true);
    try {
      await createManagedUser({
        name,
        email: createEmail,
        password: createPassword,
        role: createRole,
      });
      setCreateOpen(false);
      setNotice({
        kind: 'success',
        title: 'Usuário criado',
        message: `${name} agora pode acessar o sistema.`,
      });
      await loadUsers();
    } catch (error) {
      setCreateError(errorMessage(error));
    } finally {
      setCreating(false);
    }
  }

  async function handleUpdate() {
    if (!editing || savingEdit) return;
    setEditError(null);

    const first = editFirst.trim();
    const last = editLast.trim();
    if (!first || !last) {
      setEditError('Informe nome e sobrenome.');
      return;
    }

    const name = `${first} ${last}`.replace(/\s+/g, ' ');
    const nameIssue = validateName(name);
    if (nameIssue) {
      setEditError(nameIssue);
      return;
    }
    const emailIssue = validateEmail(editEmail);
    if (emailIssue) {
      setEditError(emailIssue);
      return;
    }

    const input: UpdateManagedUserInput = {
      name,
      email: editEmail,
      role: editRole,
      status: editStatus,
    };

    setSavingEdit(true);
    try {
      await updateManagedUser(editing.id, input);
      setEditing(null);
      setNotice({
        kind: 'success',
        title: 'Usuário atualizado',
        message: 'Os dados do usuário foram salvos.',
      });
      await loadUsers();
    } catch (error) {
      setEditError(errorMessage(error));
    } finally {
      setSavingEdit(false);
    }
  }

  async function handleDelete() {
    if (!deletingUser || deleting) return;
    setDeleteError(null);
    setDeleting(true);
    try {
      await deleteManagedUser(deletingUser.id);
      const removedName = deletingUser.name;
      setDeletingUser(null);
      setNotice({
        kind: 'success',
        title: 'Usuário excluído',
        message: `${removedName} foi removido do sistema.`,
      });
      await loadUsers();
    } catch (error) {
      setDeleteError(errorMessage(error));
    } finally {
      setDeleting(false);
    }
  }

  const editingSelf = editing?.id === user?.id;

  return (
    <div className="users-shell">
      <AppHeader />

      <main className="users-main">
        <div className="users-header">
          <div>
            <p className="auth-eyebrow">
              <span className="auth-eyebrow__mark" aria-hidden="true" />
              Administração
            </p>
            <h1 className="users-title">Usuários</h1>
            <p className="users-lede">
              Gerencie quem pode acessar a AFL Engenharia, os papéis de acesso e
              o status das contas.
            </p>
          </div>
          <Button
            kind="primary"
            size="lg"
            renderIcon={Add}
            onClick={openCreate}
            className="users-create-button"
          >
            Novo usuário
          </Button>
        </div>

        {notice ? (
          <InlineNotification
            className="users-notice"
            kind={notice.kind}
            lowContrast
            title={notice.title}
            subtitle={notice.message}
            onCloseButtonClick={() => setNotice(null)}
          />
        ) : null}

        {loadError ? (
          <InlineNotification
            className="users-notice"
            kind="error"
            lowContrast
            title="Não foi possível carregar os usuários"
            subtitle={loadError}
            onCloseButtonClick={() => setLoadError(null)}
          />
        ) : null}

        {loading ? (
          <div className="users-loading">
            <Loading
              small
              description="Carregando usuários"
              withOverlay={false}
            />
          </div>
        ) : (
          <DataTable
            rows={rows}
            headers={headers}
            render={({
              rows: tableRows,
              headers: tableHeaders,
              getTableProps,
              getHeaderProps,
              getRowProps,
              getToolbarProps,
            }) => (
              <TableContainer
                className="users-table"
                title="Contas cadastradas"
                description={`${users.length} usuário(s) no sistema`}
              >
                <TableToolbar {...getToolbarProps()}>
                  <TableToolbarSearch
                    value={search}
                    onChange={(_event, value) => setSearch(value ?? '')}
                    placeholder="Buscar por nome ou e-mail"
                    labelText="Buscar usuários"
                    defaultExpanded
                  />
                </TableToolbar>
                <Table {...getTableProps()} size="lg">
                  <TableHead>
                    <TableRow>
                      {tableHeaders.map((header) => (
                        <TableHeader
                          {...getHeaderProps({ header })}
                          key={header.key}
                        >
                          {header.header}
                        </TableHeader>
                      ))}
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {tableRows.map((row) => (
                      <TableRow {...getRowProps({ row })} key={row.id}>
                        {row.cells.map((cell) => (
                          <TableCell key={cell.id}>{cell.value}</TableCell>
                        ))}
                      </TableRow>
                    ))}
                    {tableRows.length === 0 ? (
                      <TableRow>
                        <TableCell
                          colSpan={tableHeaders.length}
                          className="users-empty-cell"
                        >
                          Nenhum usuário encontrado.
                        </TableCell>
                      </TableRow>
                    ) : null}
                  </TableBody>
                </Table>
              </TableContainer>
            )}
          />
        )}
      </main>

      <Modal
        open={createOpen}
        modalHeading="Novo usuário"
        modalLabel="Administração"
        primaryButtonText={creating ? 'Criando…' : 'Criar usuário'}
        secondaryButtonText="Cancelar"
        primaryButtonDisabled={creating}
        onRequestClose={closeCreate}
        onRequestSubmit={handleCreate}
        selectorPrimaryFocus="#user-create-first"
        preventCloseOnClickOutside
        size="sm"
      >
        <FormError message={createError} />
        <Stack gap={5}>
          <TextInput
            id="user-create-first"
            labelText="Nome"
            size="lg"
            value={createFirst}
            onChange={(event) => setCreateFirst(event.target.value)}
          />
          <TextInput
            id="user-create-last"
            labelText="Sobrenome"
            size="lg"
            value={createLast}
            onChange={(event) => setCreateLast(event.target.value)}
          />
          <TextInput
            id="user-create-email"
            type="email"
            labelText="E-mail"
            size="lg"
            spellCheck={false}
            value={createEmail}
            onChange={(event) => setCreateEmail(event.target.value)}
          />
          <PasswordInput
            id="user-create-password"
            labelText="Senha inicial"
            size="lg"
            autoComplete="new-password"
            helperText="Mínimo de 8 caracteres, com letras e números."
            value={createPassword}
            onChange={(event) => setCreatePassword(event.target.value)}
            hidePasswordLabel="Ocultar senha"
            showPasswordLabel="Mostrar senha"
          />
          <Select
            id="user-create-role"
            labelText="Papel"
            size="lg"
            value={createRole}
            onChange={(event) =>
              setCreateRole(event.target.value as Role)
            }
          >
            <SelectItem value="member" text="Membro" />
            <SelectItem value="admin" text="Administrador" />
          </Select>
        </Stack>
      </Modal>

      <Modal
        open={Boolean(editing)}
        modalHeading="Editar usuário"
        modalLabel={editing?.email ?? 'Usuário'}
        primaryButtonText={savingEdit ? 'Salvando…' : 'Salvar alterações'}
        secondaryButtonText="Cancelar"
        primaryButtonDisabled={savingEdit}
        onRequestClose={closeEdit}
        onRequestSubmit={handleUpdate}
        selectorPrimaryFocus="#user-edit-first"
        preventCloseOnClickOutside
        size="sm"
      >
        <FormError message={editError} />
        {editingSelf ? (
          <p className="users-modal-hint">
            Você não pode alterar seu próprio papel ou status por aqui.
          </p>
        ) : null}
        <Stack gap={5}>
          <TextInput
            id="user-edit-first"
            labelText="Nome"
            size="lg"
            value={editFirst}
            onChange={(event) => setEditFirst(event.target.value)}
          />
          <TextInput
            id="user-edit-last"
            labelText="Sobrenome"
            size="lg"
            value={editLast}
            onChange={(event) => setEditLast(event.target.value)}
          />
          <TextInput
            id="user-edit-email"
            type="email"
            labelText="E-mail"
            size="lg"
            spellCheck={false}
            value={editEmail}
            disabled={editing?.provider === 'google'}
            helperText={
              editing?.provider === 'google'
                ? 'O e-mail de contas Google não pode ser alterado aqui.'
                : undefined
            }
            onChange={(event) => setEditEmail(event.target.value)}
          />
          <Select
            id="user-edit-role"
            labelText="Papel"
            size="lg"
            value={editRole}
            disabled={editingSelf}
            onChange={(event) => setEditRole(event.target.value as Role)}
          >
            <SelectItem value="member" text="Membro" />
            <SelectItem value="admin" text="Administrador" />
          </Select>
          <Select
            id="user-edit-status"
            labelText="Status"
            size="lg"
            value={editStatus}
            disabled={editingSelf}
            onChange={(event) => setEditStatus(event.target.value as Status)}
          >
            <SelectItem value="active" text="Ativo" />
            <SelectItem value="disabled" text="Desativado" />
          </Select>
        </Stack>
      </Modal>

      <Modal
        open={Boolean(deletingUser)}
        danger
        modalHeading="Excluir usuário"
        modalLabel="Ação permanente"
        primaryButtonText={deleting ? 'Excluindo…' : 'Excluir'}
        secondaryButtonText="Cancelar"
        primaryButtonDisabled={deleting}
        onRequestClose={closeDelete}
        onRequestSubmit={handleDelete}
        preventCloseOnClickOutside
        size="sm"
      >
        <FormError message={deleteError} />
        <p className="users-delete-text">
          Tem certeza de que deseja excluir{' '}
          <strong>{deletingUser?.name}</strong> ({deletingUser?.email})? Esta
          ação não pode ser desfeita e encerra todas as sessões da conta.
        </p>
      </Modal>
    </div>
  );
}
