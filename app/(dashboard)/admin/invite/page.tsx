'use client';

import React from 'react';
import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import { AdminReaderInvite } from '../../../../components/admin/AdminReaderInvite';

export default function AdminInvitePage() {
  return (
    <div className="flex-1 w-full max-w-[1136px] mx-auto px-4 sm:px-8 py-8 sm:py-12 space-y-6">
      <div className="space-y-2">
        <Link
          href="/admin/readers"
          className="inline-flex items-center gap-2 text-sm font-bold text-[#F2EDE3] hover:text-[#D29F96] transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          Voltar para Leitores
        </Link>
        <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight text-[#C8C1B4] leading-tight">
          Liberação de Leitores
        </h1>
        <p className="text-sm text-[#F2EDE3]/90">
          Biblioteca Coletivo Negro Viegas D&apos;Abreu • Convites, autorizações prévias e controle de acesso
        </p>
      </div>

      <AdminReaderInvite />
    </div>
  );
}
