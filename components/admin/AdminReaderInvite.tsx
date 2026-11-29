'use client';

import React, { useState, useEffect } from 'react';
import { AllowedUser } from '../../types/auth';
import {
  inviteReaderAction,
  fetchAllowedUsersAction,
  deleteAllowedUserAction,
} from '../../app/actions/auth-actions';
import {
  UserPlus,
  Mail,
  UserCheck,
  Clock,
  Trash2,
  Copy,
  Check,
  Search,
  RefreshCw,
  AlertCircle,
  CheckCircle2,
  Info,
} from 'lucide-react';

export function AdminReaderInvite() {
  const [email, setEmail] = useState('');
  const [name, setName] = useState('');
  const [role, setRole] = useState<'reader' | 'admin'>('reader');
  const [loading, setLoading] = useState(false);
  const [fetching, setFetching] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [allowedUsers, setAllowedUsers] = useState<AllowedUser[]>([]);
  const [search, setSearch] = useState('');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const loadAllowedUsers = async () => {
    setFetching(true);
    const result = await fetchAllowedUsersAction();
    if (result.data) {
      setAllowedUsers(result.data);
    }
    setFetching(false);
  };

  useEffect(() => {
    let active = true;
    fetchAllowedUsersAction().then((result) => {
      if (!active) return;
      if (result.data) {
        setAllowedUsers(result.data);
      }
      setFetching(false);
    });
    return () => {
      active = false;
    };
  }, []);

  const handleInvite = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) return;

    setLoading(true);
    setError(null);
    setSuccessMessage(null);

    const result = await inviteReaderAction({
      email: email.trim().toLowerCase(),
      name: name.trim() || undefined,
      role,
    });

    setLoading(false);

    if (!result.success) {
      setError(result.error || 'Erro ao registrar autorização do leitor.');
      return;
    }

    setSuccessMessage(
      `Acesso autorizado com sucesso para ${email}! O leitor já pode acessar o sistema com OTP e criar sua senha.`
    );
    setEmail('');
    setName('');
    setRole('reader');
    await loadAllowedUsers();
  };

  const handleDelete = async (id: string, readerEmail: string) => {
    if (!confirm(`Deseja realmente revogar a autorização de acesso para ${readerEmail}?`)) {
      return;
    }

    const res = await deleteAllowedUserAction(id);
    if (!res.success) {
      alert(`Falha ao remover autorização: ${res.error}`);
      return;
    }

    setAllowedUsers((prev) => prev.filter((u) => u.id !== id));
  };

  const handleCopyInstructions = (targetEmail: string, id: string) => {
    const text = `Olá! Seu acesso à Biblioteca Comunitária do Coletivo Negro Viegas D'Abreu foi liberado pela coordenação. Acesse o sistema pelo link: ${window.location.origin}/login e digite seu e-mail (${targetEmail}) para receber seu código de primeiro acesso (OTP) e cadastrar sua senha.`;
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 3000);
  };

  const filteredUsers = allowedUsers.filter((u) => {
    if (!search.trim()) return true;
    const q = search.toLowerCase();
    return u.email.toLowerCase().includes(q) || (u.name && u.name.toLowerCase().includes(q));
  });

  return (
    <div className="space-y-6 text-[#1A1917]">
      {/* Top Banner / Explanation */}
      <div className="p-6 rounded-[30px] bg-[#EBE3D4] border-[3px] border-[#D29F96] shadow-coletivo-card space-y-3">
        <div className="flex items-center gap-2 text-[#9B2915] font-bold text-sm">
          <Info className="w-5 h-5" />
          <span>Como funciona a liberação de leitores (Convite + OTP + Senha)</span>
        </div>
        <p className="text-xs sm:text-sm text-[#524F4A] leading-relaxed">
          Para garantir a segurança do acervo comunitário, apenas e-mails pré-autorizados pela
          coordenação conseguem entrar na plataforma. Ao liberar um leitor abaixo:
        </p>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 pt-1 text-xs">
          <div className="p-3.5 rounded-[15px] bg-[#F4F0E8] border border-[#ACA69B]">
            <span className="font-bold text-[#9B2915] block mb-1">1. Liberação</span>
            <span className="text-[#524F4A]">O e-mail é registrado na lista de autorizados (`allowed_users`).</span>
          </div>
          <div className="p-3.5 rounded-[15px] bg-[#F4F0E8] border border-[#ACA69B]">
            <span className="font-bold text-[#9B2915] block mb-1">2. Código OTP</span>
            <span className="text-[#524F4A]">Ao digitar o e-mail na tela de login, o leitor recebe um código no e-mail.</span>
          </div>
          <div className="p-3.5 rounded-[15px] bg-[#F4F0E8] border border-[#ACA69B]">
            <span className="font-bold text-[#9B2915] block mb-1">3. Criação de Senha</span>
            <span className="text-[#524F4A]">A tela trava a navegação até o leitor cadastrar sua senha pessoal.</span>
          </div>
        </div>
      </div>

      {/* Main Invite Form */}
      <div className="p-6 sm:p-8 rounded-[30px] bg-[#EBE3D4] border-[3px] border-[#D29F96] shadow-coletivo-card space-y-5">
        <div className="flex items-center justify-between border-b border-[#ACA69B] pb-3">
          <div className="flex items-center gap-2">
            <UserPlus className="w-5 h-5 text-[#9B2915]" />
            <h2 className="text-base sm:text-lg font-extrabold text-[#524F4A] uppercase tracking-wider">
              Liberar Novo Leitor / Membro
            </h2>
          </div>
        </div>

        {successMessage && (
          <div className="p-4 rounded-[15px] bg-[#F4F0E8] border-2 border-[#9B2915]/40 text-xs text-[#1A1917] flex items-start gap-2.5">
            <CheckCircle2 className="w-5 h-5 text-[#9B2915] shrink-0" />
            <div>
              <strong className="block font-bold text-[#9B2915]">Autorização Concluída!</strong>
              <span>{successMessage}</span>
            </div>
          </div>
        )}

        {error && (
          <div className="p-4 rounded-[15px] bg-[#9B2915]/10 border-2 border-[#9B2915] text-xs text-[#9B2915] flex items-start gap-2.5">
            <AlertCircle className="w-5 h-5 text-[#9B2915] shrink-0" />
            <div>
              <strong className="block font-bold">Erro ao autorizar</strong>
              <span>{error}</span>
            </div>
          </div>
        )}

        <form onSubmit={handleInvite} className="grid grid-cols-1 sm:grid-cols-12 gap-4 items-end">
          <div className="sm:col-span-5 space-y-1">
            <label className="block text-xs font-bold text-[#524F4A]">
              Endereço de E-mail do Leitor *
            </label>
            <div className="relative">
              <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#524F4A]" />
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="leitor@exemplo.com"
                required
                className="w-full pl-10 pr-4 py-2.5 rounded-[10px] border border-[#ACA69B] bg-white text-sm text-[#1A1917] placeholder:text-[#AFAFAF] focus:outline-none focus:border-[#9B2915]"
              />
            </div>
          </div>

          <div className="sm:col-span-4 space-y-1">
            <label className="block text-xs font-bold text-[#524F4A]">
              Nome Completo do Leitor (Opcional)
            </label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Ex: Beatriz Nascimento"
              className="w-full px-4 py-2.5 rounded-[10px] border border-[#ACA69B] bg-white text-sm text-[#1A1917] placeholder:text-[#AFAFAF] focus:outline-none focus:border-[#9B2915]"
            />
          </div>

          <div className="sm:col-span-3 space-y-1">
            <label className="block text-xs font-bold text-[#524F4A]">
              Perfil / Nível
            </label>
            <select
              value={role}
              onChange={(e) => setRole(e.target.value as 'reader' | 'admin')}
              className="w-full px-3 py-2.5 rounded-[10px] border border-[#ACA69B] bg-white text-sm text-[#1A1917] focus:outline-none focus:border-[#9B2915]"
            >
              <option value="reader">Leitor Comunitário</option>
              <option value="admin">Coordenação / Admin</option>
            </select>
          </div>

          <div className="sm:col-span-12 flex justify-end">
            <button
              type="submit"
              disabled={loading || !email.trim()}
              className="px-6 py-3 rounded-[10px] bg-[#D29F96] hover:bg-[#C98B81] active:bg-[#BE7467] text-black text-sm font-bold shadow-coletivo-btn transition-colors flex items-center gap-2 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <UserPlus className="w-4 h-4" />
              {loading ? 'Autorizando Acesso...' : 'Autorizar e Liberar Acesso do Leitor'}
            </button>
          </div>
        </form>
      </div>

      {/* List of Allowed Readers */}
      <div className="p-6 sm:p-8 rounded-[32px] sm:rounded-[50px] bg-[#EBE3D4] shadow-coletivo-card space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h3 className="text-xl sm:text-2xl font-extrabold text-[#524F4A] flex items-center gap-2">
              <UserCheck className="w-5 h-5 text-[#9B2915]" />
              Leitores Pré-Autorizados
            </h3>
            <p className="text-xs text-[#524F4A]">
              Controle de quem possui autorização para solicitar OTP e acessar o acervo.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-[#524F4A]" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Filtrar por e-mail ou nome..."
                className="pl-8 pr-3 py-1.5 rounded-[10px] border border-[#ACA69B] bg-white text-xs text-[#1A1917] placeholder:text-[#AFAFAF] focus:outline-none focus:border-[#9B2915]"
              />
            </div>

            <button
              type="button"
              onClick={loadAllowedUsers}
              disabled={fetching}
              className="p-2 rounded-[10px] bg-[#C8C1B4] hover:bg-[#ACA69B] text-[#1A1917] transition-colors cursor-pointer"
              title="Atualizar lista"
            >
              <RefreshCw className={`w-4 h-4 ${fetching ? 'animate-spin' : ''}`} />
            </button>
          </div>
        </div>

        {fetching ? (
          <div className="py-12 text-center text-xs text-[#524F4A] flex items-center justify-center gap-2">
            <RefreshCw className="w-4 h-4 animate-spin text-[#9B2915]" />
            Carregando leitores autorizados...
          </div>
        ) : filteredUsers.length === 0 ? (
          <div className="py-12 text-center text-xs text-[#524F4A] space-y-2">
            <p>Nenhum leitor encontrado na lista de autorizações.</p>
            <p className="text-[11px]">
              Utilize o formulário acima para registrar o primeiro leitor autorizado.
            </p>
          </div>
        ) : (
          <div className="rounded-[25px] border-2 border-[#3B3935] bg-[#ACA69B] overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse min-w-[680px]">
                <thead>
                  <tr className="bg-[#ACA69B] text-black text-sm sm:text-base font-bold">
                    <th className="py-3 px-4 border-r-2 border-black">Leitor / E-mail</th>
                    <th className="py-3 px-4 border-r-2 border-black text-center">Perfil</th>
                    <th className="py-3 px-4 border-r-2 border-black text-center">Status de Acesso</th>
                    <th className="py-3 px-4 border-r-2 border-black text-center">Autorizado em</th>
                    <th className="py-3 px-4 text-center">Ações</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredUsers.map((user, index) => {
                    const isPending = !user.has_password || user.status === 'invited';
                    const rowBg = index % 2 === 0 ? 'bg-[#F4F0E8]' : 'bg-[#ACA69B]';

                    return (
                      <tr key={user.id} className={`${rowBg} text-black text-sm font-medium`}>
                        <td className="py-3 px-4 border-r-2 border-black">
                          <strong className="block text-sm font-semibold">
                            {user.name || 'Sem nome registrado'}
                          </strong>
                          <span className="text-[#3B3935] font-mono text-xs">{user.email}</span>
                        </td>

                        <td className="py-3 px-4 border-r-2 border-black text-center">
                          <span
                            className={`px-2.5 py-0.5 rounded-md text-xs font-bold ${
                              user.role === 'admin'
                                ? 'bg-[#9B2915] text-[#EBE3D4]'
                                : 'bg-[#D9D9D9] text-black'
                            }`}
                          >
                            {user.role === 'admin' ? 'Coordenação' : 'Leitor'}
                          </span>
                        </td>

                        <td className="py-3 px-4 border-r-2 border-black text-center">
                          {isPending ? (
                            <span className="inline-flex items-center gap-1 text-xs font-bold text-[#9B2915]">
                              <Clock className="w-3.5 h-3.5" />
                              Aguardando 1º Acesso (OTP)
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 text-xs font-bold text-[#1A1917]">
                              <Check className="w-3.5 h-3.5" />
                              Ativo (Senha Cadastrada)
                            </span>
                          )}
                        </td>

                        <td className="py-3 px-4 border-r-2 border-black text-center font-mono text-xs">
                          {user.created_at ? user.created_at.slice(0, 10) : '—'}
                        </td>

                        <td className="py-3 px-4 text-center">
                          <div className="flex items-center justify-center gap-2">
                            <button
                              type="button"
                              onClick={() => handleCopyInstructions(user.email, user.id)}
                              className="p-1.5 rounded-lg bg-[#D29F96] hover:bg-[#C98B81] text-black transition-colors cursor-pointer"
                              title="Copiar mensagem de orientação para o leitor"
                            >
                              {copiedId === user.id ? (
                                <Check className="w-3.5 h-3.5 text-[#9B2915]" />
                              ) : (
                                <Copy className="w-3.5 h-3.5" />
                              )}
                            </button>

                            <button
                              type="button"
                              onClick={() => handleDelete(user.id, user.email)}
                              className="p-1.5 rounded-lg bg-[#9B2915] hover:bg-[#842312] text-white transition-colors cursor-pointer"
                              title="Revogar autorização de acesso"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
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
