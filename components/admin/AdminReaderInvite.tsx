'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { User } from '../../types/library';
import {
  fetchRegisteredUsersAction,
  approveReaderAction,
  deleteReaderAction,
} from '../../app/actions/auth-actions';
import { useLibrary } from '../../context/LibraryContext';
import {
  UserCheck,
  Clock,
  Search,
  RefreshCw,
  AlertCircle,
  CheckCircle2,
  ShieldCheck,
  XCircle,
  Trash2,
} from 'lucide-react';

function formatDateBr(dateStr?: string) {
  if (!dateStr) return '—';
  const parts = dateStr.slice(0, 10).split('-');
  if (parts.length === 3) {
    return `${parts[2]}/${parts[1]}/${parts[0]}`;
  }
  return dateStr;
}

export function AdminReaderInvite() {
  const { refreshData, addToast } = useLibrary();
  const [users, setUsers] = useState<User[]>([]);
  const [fetching, setFetching] = useState(true);
  const [actionLoadingId, setActionLoadingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [filterStatus, setFilterStatus] = useState<'all' | 'pending' | 'approved'>('all');

  const loadUsers = useCallback(async () => {
    setFetching(true);
    setError(null);
    const result = await fetchRegisteredUsersAction();
    if (result.error) {
      setError(result.error);
    } else {
      setUsers(result.data);
    }
    setFetching(false);
  }, []);

  useEffect(() => {
    let active = true;
    fetchRegisteredUsersAction().then((result) => {
      if (!active) return;
      if (result.error) {
        setError(result.error);
      } else {
        setUsers(result.data);
      }
      setFetching(false);
    });
    return () => {
      active = false;
    };
  }, []);

  const handleToggleApproval = async (user: User, approve: boolean) => {
    setActionLoadingId(user.id);
    setError(null);

    const res = await approveReaderAction(user.id, approve);
    setActionLoadingId(null);

    if (!res.success) {
      setError(res.error || 'Não foi possível atualizar o status do leitor.');
      return;
    }

    setUsers((prev) =>
      prev.map((u) => (u.id === user.id ? { ...u, isApproved: approve } : u))
    );
    addToast(
      approve ? 'Leitor liberado!' : 'Liberação revogada',
      approve
        ? `${user.name} agora está liberado(a) como leitor.`
        : `A liberação de ${user.name} foi revogada.`,
      approve ? 'success' : 'info'
    );
    await refreshData();
  };

  const handleDeleteUser = async (user: User) => {
    if (
      !confirm(
        `Deseja realmente excluir a conta de ${user.name} (${user.email})? Essa ação remove o cadastro e permite que a pessoa crie uma nova conta com este e-mail.`
      )
    ) {
      return;
    }

    setActionLoadingId(user.id);
    setError(null);

    const res = await deleteReaderAction(user.id);
    setActionLoadingId(null);

    if (!res.success) {
      setError(res.error || 'Não foi possível excluir o leitor.');
      return;
    }

    setUsers((prev) => prev.filter((u) => u.id !== user.id));
    addToast(
      'Leitor excluído',
      `A conta de ${user.name} foi removida do sistema.`,
      'info'
    );
    await refreshData();
  };

  const pendingCount = users.filter((u) => !u.isApproved).length;
  const approvedCount = users.filter((u) => u.isApproved).length;

  const filteredUsers = users
    .filter((u) => {
      if (filterStatus === 'pending') return !u.isApproved;
      if (filterStatus === 'approved') return !!u.isApproved;
      return true;
    })
    .filter((u) => {
      if (!search.trim()) return true;
      const q = search.toLowerCase();
      return (
        u.email.toLowerCase().includes(q) ||
        u.name.toLowerCase().includes(q)
      );
    })
    .sort((a, b) => Number(!!a.isApproved) - Number(!!b.isApproved));

  return (
    <div className="space-y-6 text-[#1A1917]">
      {/* Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <button
          type="button"
          onClick={() => setFilterStatus('pending')}
          className={`p-5 rounded-[25px] border-[3px] text-left transition-all cursor-pointer ${
            filterStatus === 'pending'
              ? 'bg-[#F4F0E8] border-[#9B2915] shadow-coletivo-card'
              : 'bg-[#EBE3D4] border-[#D29F96] hover:bg-[#F4F0E8]'
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-[#524F4A]">
              Aguardando Liberação
            </span>
            <Clock className="w-4 h-4 text-[#9B2915]" />
          </div>
          <p className="mt-2 text-3xl font-extrabold text-[#9B2915]">{pendingCount}</p>
        </button>

        <button
          type="button"
          onClick={() => setFilterStatus('approved')}
          className={`p-5 rounded-[25px] border-[3px] text-left transition-all cursor-pointer ${
            filterStatus === 'approved'
              ? 'bg-[#F4F0E8] border-[#9B2915] shadow-coletivo-card'
              : 'bg-[#EBE3D4] border-[#D29F96] hover:bg-[#F4F0E8]'
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-[#524F4A]">
              Leitores Liberados
            </span>
            <CheckCircle2 className="w-4 h-4 text-[#166534]" />
          </div>
          <p className="mt-2 text-3xl font-extrabold text-[#1A1917]">{approvedCount}</p>
        </button>

        <button
          type="button"
          onClick={() => setFilterStatus('all')}
          className={`p-5 rounded-[25px] border-[3px] text-left transition-all cursor-pointer ${
            filterStatus === 'all'
              ? 'bg-[#F4F0E8] border-[#9B2915] shadow-coletivo-card'
              : 'bg-[#EBE3D4] border-[#D29F96] hover:bg-[#F4F0E8]'
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-[#524F4A]">
              Total de Cadastros
            </span>
            <UserCheck className="w-4 h-4 text-[#524F4A]" />
          </div>
          <p className="mt-2 text-3xl font-extrabold text-[#1A1917]">{users.length}</p>
        </button>
      </div>

      {/* Main List Panel */}
      <div className="p-6 sm:p-8 rounded-[32px] sm:rounded-[50px] bg-[#EBE3D4] shadow-coletivo-card space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-xl sm:text-2xl font-extrabold text-[#524F4A] flex items-center gap-2">
              <ShieldCheck className="w-5 h-5 text-[#9B2915]" />
              Cadastros para Liberação
            </h2>
            <p className="text-xs text-[#524F4A]">
              Usuários registrados na plataforma aparecem aqui para serem liberados como leitores.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-[#524F4A]" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Filtrar por nome ou e-mail..."
                className="pl-8 pr-3 py-1.5 rounded-[10px] border border-[#ACA69B] bg-white text-xs text-[#1A1917] placeholder:text-[#AFAFAF] focus:outline-none focus:border-[#9B2915]"
              />
            </div>

            <button
              type="button"
              onClick={loadUsers}
              disabled={fetching}
              className="p-2 rounded-[10px] bg-[#C8C1B4] hover:bg-[#ACA69B] text-[#1A1917] transition-colors cursor-pointer"
              title="Atualizar lista"
            >
              <RefreshCw className={`w-4 h-4 ${fetching ? 'animate-spin' : ''}`} />
            </button>
          </div>
        </div>

        {error && (
          <div className="p-4 rounded-[15px] bg-[#9B2915]/10 border-2 border-[#9B2915] text-xs text-[#9B2915] flex items-start gap-2.5">
            <AlertCircle className="w-5 h-5 text-[#9B2915] shrink-0" />
            <div>
              <strong className="block font-bold">Erro ao carregar ou atualizar</strong>
              <span>{error}</span>
            </div>
          </div>
        )}

        {fetching ? (
          <div className="py-12 text-center text-xs text-[#524F4A] flex items-center justify-center gap-2">
            <RefreshCw className="w-4 h-4 animate-spin text-[#9B2915]" />
            Carregando usuários cadastrados...
          </div>
        ) : filteredUsers.length === 0 ? (
          <div className="py-12 text-center text-xs text-[#524F4A] space-y-2">
            <p>Nenhum usuário encontrado neste filtro.</p>
          </div>
        ) : (
          <div className="rounded-[25px] border-2 border-[#3B3935] bg-[#ACA69B] overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse min-w-[680px]">
                <thead>
                  <tr className="bg-[#ACA69B] text-black text-sm sm:text-base font-bold">
                    <th className="py-3 px-4 border-r-2 border-black">Nome / E-mail</th>
                    <th className="py-3 px-4 border-r-2 border-black text-center">Status</th>
                    <th className="py-3 px-4 border-r-2 border-black text-center">Cadastrado em</th>
                    <th className="py-3 px-4 text-center">Ação</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredUsers.map((user, index) => {
                    const rowBg = index % 2 === 0 ? 'bg-[#F4F0E8]' : 'bg-[#ACA69B]';
                    const isLoadingThis = actionLoadingId === user.id;

                    return (
                      <tr key={user.id} className={`${rowBg} text-black text-sm font-medium`}>
                        <td className="py-3 px-4 border-r-2 border-black">
                          <strong className="block text-sm font-semibold">{user.name}</strong>
                          <span className="text-[#3B3935] font-mono text-xs">{user.email}</span>
                        </td>

                        <td className="py-3 px-4 border-r-2 border-black text-center">
                          {user.isApproved ? (
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md text-xs font-bold bg-[#C5DFCC] text-[#166534]">
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              Leitor liberado
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md text-xs font-bold bg-[#F3E1BD] text-[#7A4B00]">
                              <Clock className="w-3.5 h-3.5" />
                              Aguardando liberação
                            </span>
                          )}
                        </td>

                        <td className="py-3 px-4 border-r-2 border-black text-center text-xs font-semibold">
                          {formatDateBr(user.joinedAt)}
                        </td>

                        <td className="py-3 px-4 text-center">
                          <div className="inline-flex items-center justify-center gap-2">
                            {user.isApproved ? (
                              <button
                                type="button"
                                disabled={isLoadingThis}
                                onClick={() => handleToggleApproval(user, false)}
                                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[10px] bg-[#D9D9D9] hover:bg-[#C8C1B4] text-[#1A1917] text-xs font-bold transition-colors cursor-pointer disabled:opacity-50"
                              >
                                <XCircle className="w-3.5 h-3.5 text-[#9B2915]" />
                                {isLoadingThis ? 'Salvando...' : 'Revogar'}
                              </button>
                            ) : (
                              <button
                                type="button"
                                disabled={isLoadingThis}
                                onClick={() => handleToggleApproval(user, true)}
                                className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-[10px] bg-[#D29F96] hover:bg-[#C98B81] active:bg-[#BE7467] text-black text-xs font-bold shadow-coletivo-btn transition-colors cursor-pointer disabled:opacity-50"
                              >
                                <UserCheck className="w-3.5 h-3.5" />
                                {isLoadingThis ? 'Liberando...' : 'Liberar Leitor'}
                              </button>
                            )}
                            <button
                              type="button"
                              disabled={isLoadingThis}
                              onClick={() => handleDeleteUser(user)}
                              title="Excluir conta do leitor"
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-[10px] bg-[#9B2915]/15 hover:bg-[#9B2915] text-[#9B2915] hover:text-white text-xs font-bold transition-colors cursor-pointer disabled:opacity-50"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                              Excluir
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
